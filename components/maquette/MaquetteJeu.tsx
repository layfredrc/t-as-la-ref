'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { REFS_MAQUETTE as REFS, miniature, type RefMaquette } from '@/lib/maquette/refs'
import { lienPartage } from '@/lib/maquette/lienPartage'
import { jouerBruit } from '@/lib/maquette/sons'
import { BoutonJeu } from './BoutonJeu'
import { Boucle, EcranVideo } from './Ecran'

type Phase = 'start' | 'question' | 'pas' | 'bilan' | 'duel' | 'ecrire' | 'classement' | 'fin'
type Statut = 'Tu l’avais' | 'Captée' | 'Perdue'

type Partie = {
  phase: Phase
  /** Écran à retrouver si on renonce à écrire. */
  retour: Phase
  index: number
  essai: number
  choix: number | null
  brouillon: string
  statuts: Record<string, Statut>
  miennes: Record<string, string>
  aura: number
}

const DEBUT: Partie = {
  phase: 'start',
  retour: 'duel',
  index: 0,
  essai: 0,
  choix: null,
  brouillon: '',
  statuts: {},
  miennes: {},
  aura: 0,
}

const TITRES_ESSAI = ['Bouge pas, on t’explique', 'OK, autrement', 'Dernière chance']
const AURA_GAGNEE = 30
const TELES = { video: '/maquette/teles.mp4', affiche: '/maquette/teles.jpg' }

export function MaquetteJeu() {
  const [partie, setPartie] = useState<Partie>(DEBUT)
  const [muet, setMuet] = useState(false)
  const [voirOriginal, setVoirOriginal] = useState(false)
  /** Titre de la ref dont l'explication vient de rapporter de l'aura. */
  const [gain, setGain] = useState<string | null>(null)
  const [enAttente, setEnAttente] = useState<string | null>(null)

  const { phase, index, essai, choix, statuts, miennes } = partie
  const refJeu = REFS[index]
  const derniere = index === REFS.length - 1
  const enJeu = phase !== 'start' && phase !== 'fin'
  const mienne = miennes[refJeu.id]
  const remake = refJeu.remake && !voirOriginal ? refJeu.remake : null

  // Simule les autres joueurs : ils votent pour ton explication une ref plus tard.
  useEffect(() => {
    if (!enAttente) return
    const t = setTimeout(() => {
      setPartie((p) => ({ ...p, aura: p.aura + AURA_GAGNEE }))
      setGain(enAttente)
      setEnAttente(null)
      jouerBruit('aura')
    }, 1200)
    return () => clearTimeout(t)
  }, [enAttente])

  useEffect(() => {
    if (!gain) return
    const t = setTimeout(() => setGain(null), 4500)
    return () => clearTimeout(t)
  }, [gain])

  const aller = (suite: Partial<Partie>) => setPartie((p) => ({ ...p, ...suite }))
  const noter = (statut: Statut) => ({ statuts: { ...statuts, [refJeu.id]: statut } })

  const suivante = () => {
    jouerBruit('valider')
    // Un gain pas encore tombé ne doit pas se perdre si on enchaîne vite.
    const reste = enAttente ? AURA_GAGNEE : 0
    const aura = partie.aura + reste
    setGain(null)
    setEnAttente(null)
    if (derniere) {
      aller({ phase: 'fin', aura: aura + (mienne ? AURA_GAGNEE : 0) })
      return
    }
    aller({ phase: 'question', index: index + 1, essai: 0, choix: null, brouillon: '', aura })
    setVoirOriginal(false)
    if (mienne) setEnAttente(refJeu.titre)
  }

  const rejouer = () => {
    setGain(null)
    setEnAttente(null)
    setVoirOriginal(false)
    setPartie({ ...DEBUT, phase: 'question' })
  }

  const classement = refJeu.explications
    .map((e, i) => ({ ...e, votes: e.votes + (choix === i ? 1 : 0), choisie: choix === i }))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, mienne ? 2 : 3)

  return (
    <main className='fixed inset-0 overflow-hidden bg-[var(--fg)] text-[17px] leading-snug text-[var(--fg)] [font-family:Satoshi,system-ui,sans-serif]'>
      <div className='relative mx-auto h-dvh max-w-[430px] overflow-hidden bg-[var(--accent4)]'>
        {!enJeu && <Boucle {...TELES} />}
        {enJeu && remake && <Boucle {...remake} />}
        {enJeu && !remake && (
          <EcranVideo key={refJeu.id} refJeu={refJeu} muet={muet} onMuet={setMuet} />
        )}

        {enJeu && (
          <div className='absolute inset-x-4 top-4 z-20 flex justify-between font-supplymono text-sm font-bold'>
            <span className='rounded-full border-2 border-black bg-[var(--bg)] px-3 py-1.5'>
              Ref {index + 1} sur {REFS.length}
            </span>
            <span className='rounded-full border-2 border-black bg-[var(--accent5)] px-3 py-1.5'>
              {partie.aura} aura
            </span>
          </div>
        )}

        {enJeu && refJeu.remake && phase === 'question' && (
          <div
            className={cn(
              'absolute inset-x-4 z-20 flex items-center justify-between gap-3 rounded-xl border-2 border-black bg-[var(--accent2)] py-1.5 pl-3.5 pr-2 text-[15px]',
              remake ? 'top-[72px]' : 'top-[356px]',
            )}
          >
            <span>Ref de la semaine : elle a gagné son remake.</span>
            <button
              type='button'
              onClick={() => setVoirOriginal((v) => !v)}
              className='min-h-11 shrink-0 cursor-pointer px-2 font-bold underline underline-offset-4'
            >
              {remake ? 'L’original' : 'Le remake'}
            </button>
          </div>
        )}

        {gain && (
          <p
            role='status'
            className='absolute inset-x-4 top-16 z-30 rounded-xl border-2 border-black bg-[var(--accent2)] px-3.5 py-3 shadow-[-4px_4px_0_var(--fg)]'
          >
            +{AURA_GAGNEE} aura. 3 personnes ont capté « {gain} » grâce à toi.
          </p>
        )}

        {phase === 'start' && (
          <div className='absolute inset-x-0 bottom-0 flex flex-col gap-4 bg-gradient-to-t from-[var(--fg)] from-55% to-transparent px-5 pb-6 pt-28 text-white'>
            <h1 className='font-rader text-7xl font-bold uppercase italic leading-[0.9] [text-shadow:-4px_4px_0_var(--neon)]'>
              T’as la
              <br />
              ref&nbsp;?
            </h1>
            <p>
              {REFS.length} refs. Si tu l’as, prouve-le. Si tu l’as pas, la commu t’explique, avec
              beaucoup trop de sérieux.
            </p>
            <BoutonJeu
              className='min-h-16 bg-[var(--accent5)] text-[26px]'
              onClick={() => {
                jouerBruit('start')
                aller({ phase: 'question' })
              }}
            >
              Appuie sur Start
            </BoutonJeu>
            <p className='text-sm text-white/80'>
              Prototype Ref de Zinzin, avec le son. Pseudos, explications, votes et aura sont
              inventés.
            </p>
          </div>
        )}

        {phase === 'question' && (
          <div className='absolute inset-x-0 bottom-0 z-10 flex flex-col gap-5 bg-gradient-to-t from-[var(--fg)] from-45% to-transparent px-5 pb-7 pt-24 text-white'>
            <h2 className='font-rader text-[46px] font-bold uppercase italic leading-[0.95] [text-shadow:-3px_3px_0_var(--fg)]'>
              {refJeu.titre}
            </h2>
            <div className='grid grid-cols-2 gap-3.5'>
              <BoutonJeu
                className='min-h-[92px] bg-[var(--accent1)] text-[25px] leading-none'
                onClick={() => {
                  jouerBruit('refuser')
                  aller({ phase: 'pas', essai: 0 })
                }}
              >
                J’ai pas
                <br />
                la ref
              </BoutonJeu>
              <BoutonJeu
                className='min-h-[92px] bg-[var(--accent5)] text-[25px] leading-none'
                onClick={() => {
                  jouerBruit('valider')
                  aller({ phase: 'duel', ...noter('Tu l’avais') })
                }}
              >
                J’ai
                <br />
                la ref
              </BoutonJeu>
            </div>
          </div>
        )}

        {phase === 'pas' && (
          <Panneau
            chiffre={`${100 - refJeu.pourcent} % l’avaient pas non plus`}
            titre={TITRES_ESSAI[essai]}
            actions={
              <>
                <BoutonJeu
                  className='bg-white'
                  onClick={() => {
                    jouerBruit('refuser')
                    if (essai < refJeu.explications.length - 1) aller({ essai: essai + 1 })
                    else aller({ phase: 'bilan', ...noter('Perdue') })
                  }}
                >
                  Rien compris
                </BoutonJeu>
                <BoutonJeu
                  className='bg-[var(--accent5)]'
                  onClick={() => {
                    jouerBruit('valider')
                    aller({ phase: 'bilan', ...noter('Captée') })
                  }}
                >
                  J’ai capté
                </BoutonJeu>
              </>
            }
          >
            <Carte
              texte={refJeu.explications[essai].texte}
              auteur={refJeu.explications[essai].auteur}
            />
          </Panneau>
        )}

        {phase === 'bilan' && (
          <Panneau
            chiffre={`${100 - refJeu.pourcent} % l’avaient pas non plus`}
            titre={statuts[refJeu.id] === 'Perdue' ? 'Irrécupérable' : 'Maintenant, tu l’as'}
            actions={
              <BoutonJeu className='col-span-2 bg-[var(--accent5)]' onClick={suivante}>
                {derniere ? 'Voir ma carte' : 'Ref suivante'}
              </BoutonJeu>
            }
          >
            <p>
              {statuts[refJeu.id] === 'Perdue'
                ? 'Trois personnes ont essayé. On ne peut plus rien pour toi.'
                : `${refJeu.explications[essai].auteur} gagne 10 aura pour t’avoir sorti de là. La ref est sur ta carte mémoire.`}
            </p>
          </Panneau>
        )}

        {phase === 'duel' && (
          <Panneau
            chiffre={`${refJeu.pourcent} % ont la ref`}
            titre='Prouve-le. Laquelle explique le mieux ?'
            actions={
              <BoutonJeu
                className='col-span-2 bg-[var(--accent2)]'
                onClick={() => aller({ phase: 'ecrire', retour: 'duel' })}
              >
                Nulles. Je fais mieux
              </BoutonJeu>
            }
          >
            {refJeu.explications.slice(0, 2).map((e, i) => (
              <BoutonJeu
                key={e.auteur}
                className='shrink-0 bg-white px-4 py-3 text-left text-base font-medium normal-case not-italic leading-snug'
                style={{ fontFamily: 'Satoshi, system-ui, sans-serif' }}
                onClick={() => {
                  jouerBruit('valider')
                  aller({ phase: 'classement', choix: i })
                }}
              >
                {e.texte}
              </BoutonJeu>
            ))}
          </Panneau>
        )}

        {phase === 'ecrire' && (
          <Panneau
            chiffre={`${refJeu.pourcent} % ont la ref`}
            titre='Vas-y, explique'
            actions={
              <>
                <BoutonJeu className='bg-white' onClick={() => aller({ phase: partie.retour })}>
                  Retour
                </BoutonJeu>
                <BoutonJeu
                  className='bg-[var(--accent5)]'
                  disabled={!partie.brouillon.trim()}
                  onClick={() => {
                    jouerBruit('valider')
                    aller({
                      phase: 'classement',
                      miennes: { ...miennes, [refJeu.id]: partie.brouillon.trim() },
                    })
                  }}
                >
                  Publier
                </BoutonJeu>
              </>
            }
          >
            <textarea
              aria-label={`Ton explication de « ${refJeu.titre} »`}
              autoFocus
              maxLength={160}
              rows={4}
              value={partie.brouillon}
              onChange={(e) => aller({ brouillon: e.target.value })}
              placeholder='Comme si tu parlais à ton daron'
              className='w-full shrink-0 resize-none rounded-[14px] border-2 border-black bg-white p-3.5 placeholder:text-[var(--fg)]/65 focus-visible:outline-3 focus-visible:outline-[var(--neon)]'
            />
          </Panneau>
        )}

        {phase === 'classement' && (
          <Panneau
            chiffre={`${refJeu.pourcent} % ont la ref`}
            titre='Le classement'
            actions={
              <>
                <BoutonJeu
                  className='bg-[var(--accent2)]'
                  disabled={Boolean(mienne)}
                  onClick={() => aller({ phase: 'ecrire', retour: 'classement' })}
                >
                  Je fais mieux
                </BoutonJeu>
                <BoutonJeu className='bg-[var(--accent5)]' onClick={suivante}>
                  {derniere ? 'Voir ma carte' : 'Ref suivante'}
                </BoutonJeu>
              </>
            }
          >
            {mienne && (
              <Carte
                texte={mienne}
                auteur='@toi'
                votes='à l’instant'
                className='bg-[var(--accent2)]'
              />
            )}
            {classement.map((e) => (
              <Carte
                key={e.auteur}
                texte={e.texte}
                auteur={e.auteur}
                votes={`${e.votes} votes${e.choisie ? ', dont toi' : ''}`}
                className={e.choisie ? 'bg-[var(--accent5)]' : undefined}
              />
            ))}
          </Panneau>
        )}

        {phase === 'fin' && (
          <CarteMemoire
            statuts={statuts}
            aura={partie.aura}
            expliquees={Object.keys(miennes).length}
            onRejouer={rejouer}
          />
        )}
      </div>
    </main>
  )
}

type PanneauProps = { chiffre: string; titre: string; children: ReactNode; actions: ReactNode }

/** Le contenu défile, les boutons restent en bas, et la vidéo reste visible au-dessus. */
function Panneau({ chiffre, titre, children, actions }: PanneauProps) {
  return (
    <section className='absolute inset-x-0 bottom-0 z-10 flex max-h-[max(360px,calc(100dvh-360px))] flex-col gap-3 rounded-t-[22px] border-t-[3px] border-black bg-[var(--bg)] px-5 pb-6 pt-4 duration-300 animate-in slide-in-from-bottom-16 motion-reduce:animate-none'>
      <p className='text-[15px]'>{chiffre}</p>
      <h2 className='font-rader text-[26px] font-bold uppercase italic leading-none'>{titre}</h2>
      <div className='no-scrollbar -ml-1 flex min-h-0 flex-col gap-3 overflow-y-auto pb-1.5 pl-1'>
        {children}
      </div>
      <div className='grid shrink-0 grid-cols-2 gap-3.5'>{actions}</div>
    </section>
  )
}

type CarteProps = { texte: string; auteur: string; votes?: string; className?: string }

function Carte({ texte, auteur, votes, className }: CarteProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-1.5 rounded-[14px] border-2 border-black bg-white px-3.5 py-3',
        className,
      )}
    >
      <p className='break-words'>{texte}</p>
      <p className='flex justify-between gap-2.5 font-supplymono text-sm font-bold'>
        <span>{auteur}</span>
        {votes && <span className='shrink-0'>{votes}</span>}
      </p>
    </div>
  )
}

type CarteMemoireProps = {
  statuts: Record<string, Statut>
  aura: number
  expliquees: number
  onRejouer: () => void
}

function CarteMemoire({ statuts, aura, expliquees, onRejouer }: CarteMemoireProps) {
  const connues = Object.values(statuts).filter((s) => s === 'Tu l’avais').length
  const rang =
    connues >= 4 ? 'Zinzin certifié' : connues >= 2 ? 'Zinzin à mi-temps' : 'Touriste de l’internet'

  const defier = async () => {
    const texte = `${connues} ${connues > 1 ? 'refs' : 'ref'} sur ${REFS.length}, je suis « ${rang} ». Et toi, t’as la ref ?`
    const url = lienPartage(window.location)
    try {
      if (navigator.share) await navigator.share({ text: texte, url })
      else {
        await navigator.clipboard.writeText(`${texte} ${url}`)
        toast.success('Lien copié, envoie-le à un pote')
      }
    } catch (erreur) {
      // Fermer la feuille de partage n'est pas une erreur.
      if (erreur instanceof DOMException && erreur.name === 'AbortError') return
      toast.error('Le partage a raté. Copie l’adresse de la page.')
    }
  }

  return (
    <section className='no-scrollbar absolute inset-0 flex flex-col gap-4 overflow-y-auto bg-[var(--accent5)]/85 px-5 pb-6 pt-7'>
      <h2 className='font-rader text-[46px] font-bold uppercase italic leading-[0.92]'>
        Ta carte mémoire
      </h2>
      <div className='flex flex-col gap-4 rounded-[18px] rounded-bl-[54px] bg-[var(--fg)] p-4 text-[var(--bg)]'>
        <ul className='grid grid-cols-3 gap-3'>
          {REFS.map((r) => (
            <li key={r.id} className='flex flex-col gap-1 text-sm leading-tight'>
              <Vignette refJeu={r} perdue={statuts[r.id] === 'Perdue'} />
              <span>{r.titre}</span>
              <span className='text-[var(--accent5)]'>{statuts[r.id]}</span>
            </li>
          ))}
        </ul>
        <p className='text-right font-supplymono text-[22px] font-bold leading-none'>{aura} aura</p>
      </div>
      <div>
        <h3 className='pb-1.5 font-rader text-[32px] font-bold uppercase italic leading-none'>
          {rang}
        </h3>
        <p>
          Tu avais {connues} {connues > 1 ? 'refs' : 'ref'} sur {REFS.length}.{' '}
          {expliquees > 0
            ? `T’as expliqué ${expliquees} ${expliquees > 1 ? 'refs' : 'ref'}, et des gens t’ont cru.`
            : 'Zéro aura, parce que t’as rien expliqué. L’aura, ça se mérite.'}
        </p>
      </div>
      <div className='mt-auto grid shrink-0 grid-cols-2 gap-3.5'>
        <BoutonJeu className='bg-white' onClick={onRejouer}>
          Rejouer
        </BoutonJeu>
        <BoutonJeu className='bg-[var(--accent2)]' onClick={defier}>
          Défier un pote
        </BoutonJeu>
      </div>
      <p className='text-sm'>Pseudos, explications, votes et aura sont inventés.</p>
    </section>
  )
}

function Vignette({ refJeu, perdue }: { refJeu: RefMaquette; perdue: boolean }) {
  const image = refJeu.remake?.affiche ?? miniature(refJeu)
  const cadre = cn(
    'aspect-square w-full rounded-lg border-2',
    refJeu.remake ? 'border-[var(--gold)]' : 'border-transparent',
    perdue && 'brightness-50 grayscale',
  )
  if (image)
    return (
      <img src={image} alt='' className={cn(cadre, 'object-cover [image-rendering:pixelated]')} />
    )
  return (
    <span
      aria-hidden
      className={cn(cadre, 'grid place-items-center bg-[var(--accent4)] text-[44px] leading-none')}
    >
      {refJeu.emoji}
    </span>
  )
}
