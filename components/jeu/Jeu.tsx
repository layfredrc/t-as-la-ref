'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import OnboardingGuard from '@/components/OnboardingGuard'
import { enAvis, envoyerCarnet, lireCarnet, noterExplication, noterReponse } from '@/lib/jeu/carnet'
import { rang, signe } from '@/lib/jeu/regles'
import { jouerBruit } from '@/lib/jeu/sons'
import type { Jugement, RefJeu, Reponse, Statut } from '@/lib/jeu/types'
import { passagesKey, usePassages, verdictKey } from '@/queryOptions/jeu'
import { createClient } from '@/utils/supabase/client'
import { BoutonMenu, Cadre } from './Cadre'
import { FeedJeu } from './FeedJeu'
import { Fin } from './Fin'
import { LancerDefi } from './LancerDefi'
import { Revelation, sansEtape, type Entree } from './Revelation'
import { SceneDefi } from './SceneDefi'

type JeuProps = {
  refs: RefJeu[]
  connecte: boolean
  /** Adresse de la page : on y revient après la connexion. */
  chemin: string
  /** Score du pote, quand on arrive par un défi. */
  aBattre?: number | null
  /** Arrivée sur une ref précise : déjà jouée, elle s'ouvre sur sa révélation. */
  refDirecte?: boolean
}

const dejaRepondues = (refs: RefJeu[]): Record<string, Reponse> =>
  Object.fromEntries(
    refs.flatMap((r) => (r.statut ? [[r.id, { statut: r.statut, avis: {} }]] : [])),
  )

const RAISONS: Record<string, string> = {
  deja_jugee: 'Ton explication a déjà été jugée, on garde l’ancienne.',
  ref_introuvable: 'Cette ref a disparu, ton explication avec.',
}

/** Une partie : la feed, la révélation par-dessus, l'ajout et le retour de l'aura. */
export function Jeu({
  refs: refsDepart,
  connecte,
  chemin,
  aBattre = null,
  refDirecte = false,
}: JeuProps) {
  const router = useRouter()
  const cache = useQueryClient()

  const [refs, setRefs] = useState(refsDepart)
  const [reponses, setReponses] = useState(() => dejaRepondues(refsDepart))
  const [miennes, setMiennes] = useState<Record<string, string>>({})
  const [index, setIndex] = useState(0)
  const [muet, setMuet] = useState(true)
  const [entree, setEntree] = useState<Entree | null>(
    refDirecte && (refsDepart[0]?.statut || refsDepart[0]?.parToi) ? 'revoir' : null,
  )
  const [annonces, setAnnonces] = useState(0)
  const [defi, setDefi] = useState(false)
  /** Une nouvelle partie remonte la feed sur sa première vidéo. */
  const [tour, setTour] = useState(0)
  const [chargement, setChargement] = useState(false)

  const { data: passages } = usePassages(connecte)
  // La scène du retour s'ouvre seule, sauf si on est venu pour une ref ou un défi.
  const [scene, setScene] = useState<'auto' | 'ouverte' | 'fermee'>(
    refDirecte || aBattre !== null ? 'fermee' : 'auto',
  )
  const nouveautes = passages?.total ?? 0
  const sceneOuverte =
    !defi && !entree && nouveautes > 0 && (scene === 'ouverte' || (scene === 'auto' && index === 0))

  const refJeu: RefJeu | undefined = refs[index]
  const libre = !entree && !defi && !sceneOuverte
  const lienConnexion = `/login?next=${encodeURIComponent(chemin)}`
  // L'aura pas encore racontée ne s'affiche pas : la scène perdrait son effet.
  const aura = (passages?.aura ?? 0) - (passages?.aura_nouvelle ?? 0)

  const envoyer = useCallback(async () => {
    if (!connecte) return
    const { refusees } = await envoyerCarnet()
    for (const { raison } of refusees)
      toast.error(RAISONS[raison] ?? 'Ton explication n’est pas passée.')
  }, [connecte])

  // Ce qui a été joué sans compte, ou resté coincé hors réseau. Le carnet vit
  // dans le navigateur : il ne peut se lire qu'une fois la page montée.
  useEffect(() => {
    const carnet = lireCarnet()
    setReponses((deja) => ({ ...carnet.reponses, ...deja }))
    setMiennes((deja) => ({ ...carnet.explications, ...deja }))
    void envoyer()
  }, [envoyer])

  const enregistrer = (statut: Statut, jugements: Jugement[]) => {
    if (!refJeu) return
    noterReponse(refJeu.id, statut, jugements)
    setReponses((tout) => ({ ...tout, [refJeu.id]: { statut, avis: enAvis(statut, jugements) } }))
    // Pour un compte, l'envoi part avec la lecture du verdict (`useVerdict`).
  }

  const expliquer = async (texte: string) => {
    if (!refJeu) return
    noterExplication(refJeu.id, texte)
    setMiennes((tout) => ({ ...tout, [refJeu.id]: texte }))
    await envoyer()
    void cache.invalidateQueries({ queryKey: verdictKey(refJeu.id) })
  }

  const repondre = (possede: boolean) => {
    if (!refJeu) return
    jouerBruit(possede ? 'valider' : 'refuser')
    if (possede) setAnnonces((n) => n + 1)
    if (sansEtape(refJeu, possede, refJeu.dejaExpliquee || refJeu.id in miennes)) {
      enregistrer(possede ? 'avait' : 'perdue', [])
      setEntree('revoir')
    } else setEntree(possede ? 'avait' : 'pas')
  }

  const ramener = () => {
    if (!connecte) return router.push('/login?next=/add')
    setEntree(null)
    setDefi(true)
  }

  const marquerVu = async (jusqua: string | null) => {
    if (!jusqua) return
    await createClient().rpc('jeu_marquer_vu', { p_jusqua: jusqua })
    await cache.invalidateQueries({ queryKey: passagesKey })
  }

  const encore = async () => {
    setChargement(true)
    try {
      await envoyer()
      const reponse = await fetch('/api/jeu/partie')
      const { refs: suite, error }: { refs?: RefJeu[]; error?: string } = await reponse.json()
      if (!suite) throw new Error(error)
      setRefs(suite)
      setIndex(0)
      setTour((t) => t + 1)
      // La page ne correspond plus au défi ni à la ref de l'adresse.
      window.history.replaceState(null, '', '/feed')
    } catch (e) {
      toast.error((e instanceof Error && e.message) || 'Les refs sont coincées. Réessaie.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <Cadre>
      <OnboardingGuard />
      <FeedJeu
        key={tour}
        refs={refs}
        reponses={reponses}
        index={index}
        enLecture={!defi && !sceneOuverte}
        reponsesOuvertes={!libre}
        muet={muet}
        onMuet={setMuet}
        onIndex={(i) => {
          setIndex(i)
          // Swiper la vidéo pendant la révélation, c'est passer à la suite.
          setEntree(null)
        }}
        onRepondre={repondre}
        onRevoir={() => setEntree('revoir')}
        fin={(aller) => (
          <Fin
            refs={refs}
            reponses={reponses}
            aBattre={tour === 0 ? aBattre : null}
            connecte={connecte}
            lienConnexion={lienConnexion}
            chargement={chargement}
            onAller={aller}
            onRamener={ramener}
            onEncore={() => void encore()}
          />
        )}
        revelation={(suivante) =>
          entree &&
          refJeu && (
            <Revelation
              key={refJeu.id}
              refJeu={refJeu}
              entree={entree}
              annonce={annonces - 1}
              reponse={reponses[refJeu.id]}
              mienne={miennes[refJeu.id]}
              connecte={connecte}
              lienConnexion={lienConnexion}
              onReponse={enregistrer}
              onExpliquer={(texte) => void expliquer(texte)}
              onFermer={() => setEntree(null)}
              onSuivante={() => {
                jouerBruit('valider')
                setEntree(null)
                suivante()
              }}
            />
          )
        }
      />

      <div className='absolute inset-x-4 top-3 z-20 flex items-center justify-between gap-2 font-supplymono text-sm font-bold'>
        <div className='flex items-center gap-2'>
          <BoutonMenu />
          <span className='rounded-full border-2 border-black bg-[var(--bg)] px-3 py-1.5'>
            {refJeu ? `${index + 1}/${refs.length}` : 'Fin'}
          </span>
        </div>
        <div className='flex items-center gap-2'>
          {connecte ? (
            passages && (
              <span className='rounded-full border-2 border-black bg-[var(--accent5)] px-3 py-1.5'>
                {rang(aura)}, {aura} aura
              </span>
            )
          ) : (
            <Link
              href={lienConnexion}
              className='rounded-full border-2 border-black bg-[var(--accent5)] px-3 py-1.5'
            >
              Connexion
            </Link>
          )}
          <button
            type='button'
            onClick={ramener}
            aria-label='Ramener une ref'
            className='flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-[var(--accent2)]'
          >
            <Plus className='h-6 w-6' aria-hidden />
          </button>
        </div>
      </div>

      {libre && nouveautes > 0 && (
        <button
          type='button'
          onClick={() => setScene('ouverte')}
          className='absolute inset-x-4 top-[120px] z-20 min-h-12 cursor-pointer rounded-xl border-2 border-black bg-[var(--accent2)] px-3.5 py-2.5 text-left shadow-[-4px_4px_0_var(--fg)]'
        >
          <b>{signe(passages?.aura_nouvelle ?? 0)} aura.</b>{' '}
          {nouveautes > 1 ? `${nouveautes} personnes sont passées` : 'Quelqu’un est passé'} chez
          toi, regarde.
        </button>
      )}

      {sceneOuverte && (
        <SceneDefi
          passages={passages}
          libelleFin='Retour au jeu'
          onFini={(vu) => {
            setScene('fermee')
            void marquerVu(vu)
          }}
        />
      )}

      {defi && (
        <LancerDefi
          onFermer={() => setDefi(false)}
          onVoir={(slug, vu) => {
            void marquerVu(vu)
            router.push(`/ref/${slug}`)
          }}
        />
      )}
    </Cadre>
  )
}
