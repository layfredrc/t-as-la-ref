'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer'
import { lireLien, type Lien } from '@/lib/jeu/lien'
import { partager } from '@/lib/jeu/partager'
import { EXPLICATION_MAX } from '@/lib/jeu/regles'
import { jouerBruit } from '@/lib/jeu/sons'
import { mediaTypeLabels } from '@/lib/utils/detectMediaType'
import { usePassages } from '@/queryOptions/jeu'
import { cn } from '@/lib/utils'
import { BoutonJeu } from './BoutonJeu'
import { SceneDefi } from './SceneDefi'

type LancerDefiProps = {
  onFermer: () => void
  /** La ref est publiée et la scène quittée. */
  onVoir: (slug: string, vuJusqua: string | null) => void
}

const CHAMP =
  'w-full rounded-[14px] border-2 border-black bg-white p-3.5 font-normal placeholder:text-[var(--fg)]/65 focus-visible:outline-3 focus-visible:outline-[var(--neon)]'

type Lu = { lien?: Lien; erreur?: string; cherche?: boolean }

/** Lit le champ, et déplie au passage les liens courts de TikTok. */
function useLien(saisie: string): Lu {
  const lu = lireLien(saisie)
  const court = lu && 'court' in lu ? lu.court : null
  const [deplie, setDeplie] = useState<{ court: string; url?: string; erreur?: string }>()

  useEffect(() => {
    if (!court) return
    const abandon = new AbortController()
    fetch(`/api/media/lien-court?url=${encodeURIComponent(court)}`, { signal: abandon.signal })
      .then((r) => r.json())
      .then(({ url, error }: { url?: string; error?: string }) =>
        setDeplie({ court, url, erreur: error }),
      )
      .catch(() => {
        if (!abandon.signal.aborted) setDeplie({ court, erreur: 'Pas de réseau. Réessaie.' })
      })
    return () => abandon.abort()
  }, [court])

  if (!lu) return {}
  if (!('court' in lu)) return lu
  if (deplie?.court !== court) return { cherche: true }
  if (!deplie.url) return { erreur: deplie.erreur }
  const complet = lireLien(deplie.url)
  return complet && !('court' in complet) ? complet : {}
}

/** L'ajout en un seul écran : le lien, le titre, la première explication. */
export function LancerDefi({ onFermer, onVoir }: LancerDefiProps) {
  const [saisie, setSaisie] = useState('')
  const [titre, setTitre] = useState('')
  const [explication, setExplication] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [rate, setRate] = useState<string | null>(null)
  const [publiee, setPubliee] = useState<string | null>(null)

  const { lien, erreur, cherche } = useLien(saisie)
  const plateforme = lien && mediaTypeLabels[lien.mediaType]

  const publier = async () => {
    if (!lien || envoi) return
    setEnvoi(true)
    setRate(null)
    try {
      const reponse = await fetch('/api/refs/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titre: titre.trim(),
          media_url: lien.url,
          media_type: lien.mediaType,
          explication: explication.trim(),
        }),
      })
      const { slug, error }: { slug?: string; error?: string } = await reponse.json()
      if (!reponse.ok || !slug) throw new Error(error)
      jouerBruit('start')
      setPubliee(slug)
    } catch (e) {
      setRate((e instanceof Error && e.message) || 'Ta ref est restée coincée. Réessaie.')
    } finally {
      setEnvoi(false)
    }
  }

  if (publiee)
    return (
      <EnDirect
        slug={publiee}
        titre={titre.trim()}
        texte={explication.trim()}
        onFini={(vu) => onVoir(publiee, vu)}
      />
    )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void publier()
      }}
      className='no-scrollbar absolute inset-0 z-40 flex flex-col gap-5 overflow-y-auto bg-[var(--bg)] px-5 pt-5 duration-300 animate-in slide-in-from-bottom-16 motion-reduce:animate-none'
    >
      <div className='flex items-start justify-between gap-3'>
        <h1 className='font-rader text-[46px] font-bold uppercase italic leading-[0.92]'>
          Ramène la tienne
        </h1>
        <button
          type='button'
          onClick={onFermer}
          aria-label='Fermer'
          className='-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full'
        >
          <X className='h-6 w-6' aria-hidden />
        </button>
      </div>

      <label className='flex flex-col gap-1.5 font-bold'>
        Le lien de la vidéo
        <input
          autoFocus
          inputMode='url'
          autoComplete='off'
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder='Colle un lien TikTok ou YouTube'
          className={CHAMP}
        />
      </label>

      {cherche && <p role='status'>On déplie ton lien TikTok…</p>}
      {erreur && (
        <p role='alert' className='-mt-2 rounded-xl border-2 border-black bg-[var(--accent1)] p-3'>
          {erreur}
        </p>
      )}

      {lien && plateforme && (
        <>
          <div className='flex flex-col items-center gap-2'>
            <VideoPlayer
              key={lien.url}
              url={lien.url}
              mediaType={lien.mediaType}
              playing
              muted
              controls={false}
              className={cn(
                'pointer-events-none rounded-2xl border-2 border-black shadow-none',
                lien.vertical
                  ? 'max-w-[150px] md:max-w-[150px] lg:max-w-[150px] xl:max-w-[150px] 2xl:max-w-[150px]'
                  : 'aspect-video max-w-none md:max-w-none lg:max-w-none xl:max-w-none 2xl:max-w-none',
              )}
            />
            <p className='font-supplymono text-sm font-bold'>
              {plateforme.emoji} {plateforme.label}, c’est capté
            </p>
          </div>

          <label className='flex flex-col gap-1.5 font-bold'>
            <span className='flex justify-between'>
              Son petit nom
              <span className='font-supplymono text-sm font-normal'>{titre.length}/60</span>
            </span>
            <input
              value={titre}
              maxLength={60}
              onChange={(e) => setTitre(e.target.value)}
              placeholder='Oh ptn Laurent'
              className={CHAMP}
            />
          </label>

          <label className='flex flex-col gap-1.5 font-bold'>
            <span className='flex justify-between'>
              Explique-la en premier
              <span className='font-supplymono text-sm font-normal'>
                {explication.length}/{EXPLICATION_MAX}
              </span>
            </span>
            <textarea
              rows={3}
              maxLength={EXPLICATION_MAX}
              value={explication}
              onChange={(e) => setExplication(e.target.value)}
              placeholder='Comme si tu parlais à ton daron'
              className={cn(CHAMP, 'resize-none')}
            />
          </label>
          <p className='-mt-2 text-[15px]'>
            15 aura par personne qui capte. 5 de moins si tu la perds en route.
          </p>
        </>
      )}

      <div className='sticky bottom-0 -mx-5 mt-auto bg-[var(--bg)] px-5 pb-6 pt-3'>
        {rate && (
          <p role='alert' className='mb-3 font-bold'>
            {rate}
          </p>
        )}
        <BoutonJeu
          type='submit'
          className='min-h-16 w-full bg-[var(--accent5)] text-[24px]'
          disabled={!lien || !titre.trim() || !explication.trim() || envoi}
        >
          {envoi ? 'Ça part…' : 'Lancer le défi'}
        </BoutonJeu>
      </div>
    </form>
  )
}

type EnDirectProps = {
  slug: string
  titre: string
  texte: string
  onFini: (vuJusqua: string | null) => void
}

/** La ref vient de sortir : on guette les vrais passages, sur elle seulement. */
function EnDirect({ slug, titre, texte, onFini }: EnDirectProps) {
  const { data } = usePassages(true, 6000)
  const lignes = data?.lignes.filter((l) => l.slug === slug) ?? []
  const nouvelle = lignes.reduce((total, l) => total + l.aura, 0)

  return (
    <SceneDefi
      passages={data && { ...data, lignes, total: lignes.length, aura_nouvelle: nouvelle }}
      lancement={{
        titre,
        texte,
        onPartager: () =>
          void partager(`« ${titre} », t’as la ref ?`, `${window.location.origin}/ref/${slug}`),
      }}
      libelleFin='Voir ma ref dans la feed'
      // Des passages plus anciens sur d'autres refs n'ont pas été montrés ici.
      onFini={(vu) => onFini(data?.total === lignes.length ? vu : null)}
    />
  )
}
