'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { RefFeed, Reponse, Statut } from '@/lib/maquette/boucle'
import { mesurer, type Avis } from '@/lib/maquette/jauges'
import { jouerBruit } from '@/lib/maquette/sons'
import { cn } from '@/lib/utils'
import { BoutonJeu } from '../BoutonJeu'
import { Carte } from '../CarteReponse'

export type Entree = 'pas' | 'prouve' | 'duel' | 'revoir'
type Etape = 'pas' | 'prouve' | 'duel' | 'verdict' | 'mieux'

type RevelationProps = {
  refJeu: RefFeed
  entree: Entree
  reponse?: Reponse
  onReponse: (reponse: Reponse) => void
  /** Le joueur a publié une explication : les autres vont la juger. */
  onEcrit: () => void
  onFermer: () => void
  onSuivante: () => void
}

const TITRES_ESSAI = ['Bouge pas, on t’explique', 'OK, autrement', 'Dernière chance']

/**
 * Ce que devient la page détail : elle ne s'ouvre qu'une fois qu'on a répondu.
 * La feuille défile par-dessus la vidéo, qui continue de tourner au-dessus.
 */
export function Revelation({
  refJeu,
  entree,
  reponse,
  onReponse,
  onEcrit,
  onFermer,
  onSuivante,
}: RevelationProps) {
  const [etape, setEtape] = useState<Etape>(entree === 'revoir' ? 'verdict' : entree)
  const [essai, setEssai] = useState(0)
  const [avis, setAvis] = useState<Record<number, Avis>>({})
  const [brouillon, setBrouillon] = useState('')
  const [mienne, setMienne] = useState<string>()

  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [onFermer])

  const { explications, pourcent, titre } = refJeu

  const conclure = (statut: Statut, avisFinal: Record<number, Avis>) => {
    onReponse({ statut, essai, avis: avisFinal, mienne })
    if (mienne) onEcrit()
    setEtape('verdict')
  }

  const juger = (capte: boolean) => {
    jouerBruit(capte ? 'valider' : 'refuser')
    const suite = { ...avis, [essai]: { capte } }
    setAvis(suite)
    if (capte) conclure('Captée', suite)
    else if (essai < explications.length - 1) setEssai(essai + 1)
    else conclure('Perdue', suite)
  }

  /** Une réponse installée contre la plus fraîche, dans un ordre qui ne trahit rien. */
  const duel = titre.length % 2 === 0 ? [0, 1] : [1, 0]

  const trancher = (choix: number | null) => {
    jouerBruit(choix === null ? 'refuser' : 'valider')
    conclure(
      'Tu l’avais',
      choix === null ? {} : Object.fromEntries(duel.map((i) => [i, { zinzin: i === choix }])),
    )
  }

  const publier = () => {
    jouerBruit('valider')
    const texte = brouillon.trim()
    if (etape === 'prouve') {
      setMienne(texte)
      setEtape('duel')
    } else if (reponse) {
      onReponse({ ...reponse, mienne: texte })
      onEcrit()
      setEtape('verdict')
    }
  }

  if (etape === 'pas')
    return (
      <Feuille
        chiffre={`${100 - pourcent} % l’avaient pas non plus`}
        titre={TITRES_ESSAI[essai]}
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu className='bg-white' onClick={() => juger(false)}>
              Rien compris
            </BoutonJeu>
            <BoutonJeu className='bg-[var(--accent5)]' onClick={() => juger(true)}>
              J’ai capté
            </BoutonJeu>
          </>
        }
      >
        <Carte texte={explications[essai].texte} />
      </Feuille>
    )

  if (etape === 'duel')
    return (
      <Feuille
        chiffre={mienne ? 'C’est noté. Au tour des autres.' : 'Une des deux gagne grâce à toi.'}
        titre='Laquelle est la plus zinzin ?'
        onFermer={onFermer}
        actions={
          <BoutonJeu className='col-span-2 bg-white' onClick={() => trancher(null)}>
            Aucune des deux
          </BoutonJeu>
        }
      >
        {duel.map((i) => (
          <BoutonJeu
            key={i}
            className='bg-white px-4 py-3 text-left text-base font-medium normal-case not-italic leading-snug'
            style={{ fontFamily: 'Satoshi, system-ui, sans-serif' }}
            onClick={() => trancher(i)}
          >
            {explications[i].texte}
          </BoutonJeu>
        ))}
      </Feuille>
    )

  if (etape === 'prouve' || etape === 'mieux') {
    const chauffe = etape === 'prouve'
    return (
      <Feuille
        chiffre={
          chauffe
            ? 'Une phrase suffit. Les réponses des autres s’ouvrent juste après.'
            : 'Elle passera en duel contre les autres.'
        }
        titre={chauffe ? 'Ah ouais ? Prouve-le' : 'Vas-y, explique'}
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu className='bg-white' onClick={() => setEtape(chauffe ? 'duel' : 'verdict')}>
              {chauffe ? 'Passer' : 'Retour'}
            </BoutonJeu>
            <BoutonJeu
              className='bg-[var(--accent5)]'
              disabled={!brouillon.trim()}
              onClick={publier}
            >
              Publier
            </BoutonJeu>
          </>
        }
      >
        <textarea
          aria-label={`Ton explication de « ${titre} »`}
          autoFocus
          maxLength={160}
          rows={3}
          value={brouillon}
          onChange={(e) => setBrouillon(e.target.value)}
          placeholder='Comme si tu parlais à ton daron'
          className='w-full resize-none rounded-[14px] border-2 border-black bg-white p-3.5 placeholder:text-[var(--fg)]/65 focus-visible:outline-3 focus-visible:outline-[var(--neon)]'
        />
      </Feuille>
    )
  }

  // ── Le verdict : la récompense, et ce qui remplace la fiche ──────────────

  const votes = reponse?.avis ?? {}
  const classement = explications
    .map((e, i) => ({ ...e, i, scores: mesurer(e, votes[i]) }))
    // Celle qu'on vient de juger d'abord, pour voir bouger son aiguille.
    .sort(
      (a, b) =>
        Number(b.auteur === '@toi') - Number(a.auteur === '@toi') ||
        poids(votes[b.i]) - poids(votes[a.i]) ||
        b.scores.zinzin.apres - a.scores.zinzin.apres,
    )
  const sauveur = reponse?.statut === 'Captée' ? explications[reponse.essai].auteur : null

  return (
    <Feuille
      grande
      chiffre={titre}
      titre={
        refJeu.parToi
          ? 'Ta ref tourne'
          : reponse?.statut === 'Perdue'
            ? 'Irrécupérable'
            : reponse?.statut === 'Captée'
              ? 'Maintenant, tu l’as'
              : pourcent < 50
                ? 'Vous êtes pas beaucoup'
                : 'Bienvenue au club'
      }
      onFermer={onFermer}
      actions={
        <BoutonJeu className='col-span-2 bg-[var(--accent5)]' onClick={onSuivante}>
          Ref suivante
        </BoutonJeu>
      }
    >
      <Club pourcent={pourcent} />
      {sauveur && <p>{sauveur} gagne 10 aura pour t’avoir sorti de là.</p>}
      {reponse?.statut === 'Perdue' && (
        <p>Trois personnes ont essayé, et elles y laissent 5 aura chacune.</p>
      )}

      <h3 className='pt-2 font-rader text-2xl font-bold uppercase italic leading-none'>
        Ce qu’en dit la commu
      </h3>
      {reponse?.mienne && (
        <Carte
          texte={reponse.mienne}
          auteur='@toi'
          note='ta version'
          className='bg-[var(--accent2)]'
        />
      )}
      {classement.map((e) => (
        <Carte
          key={e.i}
          texte={e.texte}
          auteur={e.auteur}
          note={votes[e.i]?.zinzin ? 'ton choix' : votes[e.i]?.capte ? 'grâce à elle' : undefined}
          scores={e.scores}
          className={e.auteur === '@toi' ? 'bg-[var(--accent2)]' : undefined}
        />
      ))}
      {!refJeu.parToi && !reponse?.mienne && (
        <BoutonJeu className='bg-[var(--accent2)]' onClick={() => setEtape('mieux')}>
          Je fais mieux
        </BoutonJeu>
      )}

      {!refJeu.parToi && (
        <div className='flex flex-col gap-1.5 border-t-2 border-black/10 pt-4'>
          <h3 className='font-rader text-2xl font-bold uppercase italic leading-none'>
            La vraie histoire
          </h3>
          <p>{refJeu.histoire ?? 'Personne ne l’a encore racontée. On vit avec.'}</p>
        </div>
      )}
    </Feuille>
  )
}

const poids = (avis?: Avis) => Number(Boolean(avis?.zinzin || avis?.capte))

/** La part des joueurs qui avaient la ref, comme une jauge qui se remplit. */
function Club({ pourcent }: { pourcent: number }) {
  const [large, setLarge] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setLarge(pourcent), 200)
    return () => clearTimeout(t)
  }, [pourcent])
  return (
    <div className='flex flex-col gap-1.5'>
      <div className='h-7 overflow-hidden rounded-full border-2 border-black bg-[var(--accent1)]'>
        <div
          style={{ width: `${large}%` }}
          className='h-full border-r-2 border-black bg-[var(--accent5)] transition-[width] duration-700 ease-out motion-reduce:transition-none'
        />
      </div>
      <p className='flex justify-between font-supplymono text-sm font-bold'>
        <span>{pourcent} % ont la ref</span>
        <span>{100 - pourcent} % l’ont pas</span>
      </p>
    </div>
  )
}

type FeuilleProps = {
  /** Le verdict prend l'écran et se défile, les étapes d'avant restent courtes. */
  grande?: boolean
  chiffre: string
  titre: string
  children: ReactNode
  actions: ReactNode
  onFermer: () => void
}

/**
 * Le calque ne capte rien lui-même : la vidéo au-dessus de la feuille reste
 * tapable, et la swiper passe à la ref suivante.
 */
function Feuille({ grande, chiffre, titre, children, actions, onFermer }: FeuilleProps) {
  return (
    <div className='no-scrollbar pointer-events-none absolute inset-0 z-30 flex flex-col overflow-y-auto overscroll-contain'>
      <section
        role='dialog'
        aria-label={titre}
        className={cn(
          'pointer-events-auto mt-auto flex flex-col gap-3 rounded-t-[22px] border-t-[3px] border-black bg-[var(--bg)] px-5 pt-4 duration-300 animate-in slide-in-from-bottom-16 motion-reduce:animate-none',
          grande && 'mt-[34dvh] min-h-[66dvh] shrink-0',
        )}
      >
        <div className='-mb-2 flex items-start justify-between gap-3'>
          <p className='text-[15px]'>{chiffre}</p>
          <button
            type='button'
            onClick={onFermer}
            aria-label='Fermer'
            className='-mr-2 -mt-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full'
          >
            <X className='h-6 w-6' aria-hidden />
          </button>
        </div>
        <h2
          className={cn(
            'font-rader font-bold uppercase italic leading-[0.95]',
            grande ? 'text-[40px]' : 'text-[26px]',
          )}
        >
          {titre}
        </h2>
        {children}
        <div className='sticky bottom-0 -mx-5 mt-auto grid grid-cols-2 gap-3.5 bg-[var(--bg)] px-5 pb-6 pt-3'>
          {actions}
        </div>
      </section>
    </div>
  )
}
