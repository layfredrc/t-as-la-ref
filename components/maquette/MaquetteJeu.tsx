'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { REFS_MAQUETTE as REFS, miniature, type RefMaquette } from '@/lib/maquette/refs'
import { lienPartage } from '@/lib/maquette/lienPartage'
import { mesurer, type Avis } from '@/lib/maquette/jauges'
import { jouerBruit } from '@/lib/maquette/sons'
import { Aiguilles } from './Aiguilles'
import { BoutonJeu } from './BoutonJeu'
import { Boucle, EcranVideo } from './Ecran'

type Phase = 'start' | 'question' | 'pas' | 'bilan' | 'duel' | 'ecrire' | 'classement' | 'fin'
type Statut = 'Tu l’avais' | 'Captée' | 'Perdue'

type Partie = {
  phase: Phase
  /** « Prouve-le » : on écrit avant de voir les réponses des autres. */
  chauffe: boolean
  index: number
  essai: number
  /** Ce que le joueur a pensé de chaque réponse de la ref en cours. */
  avis: Record<number, Avis>
  brouillon: string
  statuts: Record<string, Statut>
  miennes: Record<string, string>
  aura: number
  /** Nombre de « J’ai la ref » : on demande de prouver au premier, puis un sur trois. */
  annonces: number
  chauffes: number
  ecritesAChaud: number
}

const DEBUT: Partie = {
  phase: 'start',
  chauffe: false,
  index: 0,
  essai: 0,
  avis: {},
  brouillon: '',
  statuts: {},
  miennes: {},
  aura: 0,
  annonces: 0,
  chauffes: 0,
  ecritesAChaud: 0,
}

const TITRES_ESSAI = ['Bouge pas, on t’explique', 'OK, autrement', 'Dernière chance']
const PROUVER_UN_SUR = 3

/** 10 aura par personne qui capte, 5 de moins par personne laissée paumée. */
type Verdict = { titre: string; aura: number; personnes: number }

/** Simule les autres joueurs : une explication sur deux passe mal. */
const verdict = (titre: string, rang: number): Verdict =>
  rang % 2 === 1 ? { titre, aura: 30, personnes: 3 } : { titre, aura: -15, personnes: 3 }

const TELES = { video: '/maquette/teles.mp4', affiche: '/maquette/teles.jpg' }

export function MaquetteJeu() {
  const [partie, setPartie] = useState<Partie>(DEBUT)
  const [muet, setMuet] = useState(false)
  const [voirOriginal, setVoirOriginal] = useState(false)
  /** Ce que les autres ont pensé de ta dernière explication. */
  const [annonce, setAnnonce] = useState<Verdict | null>(null)
  const [enAttente, setEnAttente] = useState<Verdict | null>(null)

  const { phase, index, essai, avis, statuts, miennes } = partie
  const refJeu = REFS[index]
  const derniere = index === REFS.length - 1
  const enJeu = phase !== 'start' && phase !== 'fin'
  const mienne = miennes[refJeu.id]
  const remake = refJeu.remake && !voirOriginal ? refJeu.remake : null

  // Les autres jugent ton explication une ref plus tard.
  useEffect(() => {
    if (!enAttente) return
    const t = setTimeout(() => {
      setPartie((p) => ({ ...p, aura: p.aura + enAttente.aura }))
      setAnnonce(enAttente)
      setEnAttente(null)
      jouerBruit(enAttente.aura > 0 ? 'aura' : 'refuser')
    }, 1200)
    return () => clearTimeout(t)
  }, [enAttente])

  useEffect(() => {
    if (!annonce) return
    const t = setTimeout(() => setAnnonce(null), 4500)
    return () => clearTimeout(t)
  }, [annonce])

  const aller = (suite: Partial<Partie>) => setPartie((p) => ({ ...p, ...suite }))
  const noter = (statut: Statut) => ({ statuts: { ...statuts, [refJeu.id]: statut } })

  const suivante = () => {
    jouerBruit('valider')
    // Un verdict pas encore tombé ne doit pas se perdre si on enchaîne vite.
    const aura = partie.aura + (enAttente?.aura ?? 0)
    const jugement = mienne ? verdict(refJeu.titre, Object.keys(miennes).length) : null
    setAnnonce(null)
    setEnAttente(null)
    if (derniere) {
      aller({ phase: 'fin', aura: aura + (jugement?.aura ?? 0) })
      return
    }
    aller({ phase: 'question', index: index + 1, essai: 0, avis: {}, brouillon: '', aura })
    setVoirOriginal(false)
    setEnAttente(jugement)
  }

  const annoncerRef = () => {
    jouerBruit('valider')
    const chauffe = partie.annonces % PROUVER_UN_SUR === 0
    aller({
      phase: chauffe ? 'ecrire' : 'duel',
      chauffe,
      annonces: partie.annonces + 1,
      chauffes: partie.chauffes + (chauffe ? 1 : 0),
      ...noter('Tu l’avais'),
    })
  }

  const publier = () => {
    jouerBruit('valider')
    aller({
      phase: partie.chauffe ? 'duel' : 'classement',
      miennes: { ...miennes, [refJeu.id]: partie.brouillon.trim() },
      ecritesAChaud: partie.ecritesAChaud + (partie.chauffe ? 1 : 0),
    })
  }

  /** Une réponse installée contre la plus fraîche, sans dire laquelle est laquelle. */
  const duel = index % 2 === 0 ? [0, 1] : [1, 0]

  const trancher = (choix: number) => {
    jouerBruit('valider')
    aller({
      phase: 'classement',
      avis: Object.fromEntries(duel.map((i) => [i, { zinzin: i === choix }])),
    })
  }

  const juger = (capte: boolean) => {
    jouerBruit(capte ? 'valider' : 'refuser')
    const suite = { avis: { ...avis, [essai]: { capte } } }
    if (capte) aller({ phase: 'bilan', ...suite, ...noter('Captée') })
    else if (essai < refJeu.explications.length - 1) aller({ essai: essai + 1, ...suite })
    else aller({ phase: 'bilan', ...suite, ...noter('Perdue') })
  }

  const rejouer = () => {
    setAnnonce(null)
    setEnAttente(null)
    setVoirOriginal(false)
    setPartie({ ...DEBUT, phase: 'question' })
  }

  const reponses = refJeu.explications.map((e, i) => ({ ...e, i, scores: mesurer(e, avis[i]) }))
  /** Le choix du joueur d'abord, pour qu'il voie bouger son aiguille, puis les plus zinzins. */
  const classement = [...reponses].sort(
    (a, b) =>
      Number(avis[b.i]?.zinzin ?? false) - Number(avis[a.i]?.zinzin ?? false) ||
      b.scores.zinzin.apres - a.scores.zinzin.apres,
  )
  /** Les réponses déjà jugées par quelqu'un qui n'avait pas la ref, la dernière d'abord. */
  const essayees = reponses.slice(0, essai + 1).reverse()

  return (
    <main className='fixed inset-0 overflow-clip bg-[var(--fg)] text-[17px] leading-snug text-[var(--fg)] [font-family:Satoshi,system-ui,sans-serif]'>
      {/* `clip` et pas `hidden` : le focus du champ de texte ferait défiler le cadre. */}
      <div className='relative mx-auto h-dvh max-w-[430px] overflow-clip bg-[var(--accent4)]'>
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

        {annonce && (
          <p
            role='status'
            className={cn(
              'absolute inset-x-4 top-16 z-30 rounded-xl border-2 border-black px-3.5 py-3 shadow-[-4px_4px_0_var(--fg)]',
              annonce.aura > 0 ? 'bg-[var(--accent2)]' : 'bg-[var(--bg2)]',
            )}
          >
            {annonce.aura > 0
              ? `+${annonce.aura} aura. ${annonce.personnes} personnes ont capté «\u00a0${annonce.titre}\u00a0» grâce à toi.`
              : `${annonce.aura} aura. ${annonce.personnes} personnes sont reparties de «\u00a0${annonce.titre}\u00a0» plus perdues qu’en arrivant.`}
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
                onClick={annoncerRef}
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
                <BoutonJeu className='bg-white' onClick={() => juger(false)}>
                  Rien compris
                </BoutonJeu>
                <BoutonJeu className='bg-[var(--accent5)]' onClick={() => juger(true)}>
                  J’ai capté
                </BoutonJeu>
              </>
            }
          >
            <Carte texte={refJeu.explications[essai].texte} />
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
                ? 'Trois personnes ont essayé, et elles y laissent 5 aura chacune. On ne peut plus rien pour toi.'
                : `${refJeu.explications[essai].auteur} gagne 10 aura pour t’avoir sorti de là.`}
            </p>
            {essayees.map((e) => (
              <Carte key={e.i} texte={e.texte} auteur={e.auteur} scores={e.scores} />
            ))}
          </Panneau>
        )}

        {phase === 'duel' && (
          <Panneau
            chiffre={mienne ? 'C’est noté. Au tour des autres.' : `${refJeu.pourcent} % ont la ref`}
            titre='Laquelle est la plus zinzin ?'
            actions={
              <BoutonJeu
                className='col-span-2 bg-white'
                onClick={() => {
                  jouerBruit('refuser')
                  aller({ phase: 'classement' })
                }}
              >
                Aucune des deux
              </BoutonJeu>
            }
          >
            {duel.map((i) => (
              <BoutonJeu
                key={i}
                className='shrink-0 bg-white px-4 py-3 text-left text-base font-medium normal-case not-italic leading-snug'
                style={{ fontFamily: 'Satoshi, system-ui, sans-serif' }}
                onClick={() => trancher(i)}
              >
                {refJeu.explications[i].texte}
              </BoutonJeu>
            ))}
          </Panneau>
        )}

        {phase === 'ecrire' && (
          <Panneau
            chiffre={
              partie.chauffe
                ? 'Une phrase suffit. Les réponses des autres s’ouvrent juste après.'
                : `${refJeu.pourcent} % ont la ref`
            }
            titre={partie.chauffe ? 'Ah ouais ? Prouve-le' : 'Vas-y, explique'}
            actions={
              <>
                <BoutonJeu
                  className='bg-white'
                  onClick={() => aller({ phase: partie.chauffe ? 'duel' : 'classement' })}
                >
                  {partie.chauffe ? 'Passer' : 'Retour'}
                </BoutonJeu>
                <BoutonJeu
                  className='bg-[var(--accent5)]'
                  disabled={!partie.brouillon.trim()}
                  onClick={publier}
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
              rows={3}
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
            titre='Le verdict'
            actions={
              <>
                <BoutonJeu
                  className='bg-[var(--accent2)]'
                  disabled={Boolean(mienne)}
                  onClick={() => aller({ phase: 'ecrire', chauffe: false })}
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
                note='personne ne t’a jugé, encore'
                className='bg-[var(--accent2)]'
              />
            )}
            {classement.map((e) => (
              <Carte
                key={e.i}
                texte={e.texte}
                auteur={e.auteur}
                note={avis[e.i]?.zinzin ? 'ton choix' : undefined}
                scores={e.scores}
              />
            ))}
          </Panneau>
        )}

        {phase === 'fin' && (
          <CarteMemoire
            statuts={statuts}
            aura={partie.aura}
            expliquees={Object.keys(miennes).length}
            chauffes={partie.chauffes}
            ecritesAChaud={partie.ecritesAChaud}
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
    <section className='absolute inset-x-0 bottom-0 z-10 flex max-h-[max(min(470px,calc(100dvh-150px)),calc(100dvh-360px))] flex-col gap-3 rounded-t-[22px] border-t-[3px] border-black bg-[var(--bg)] px-5 pb-6 pt-4 duration-300 animate-in slide-in-from-bottom-16 motion-reduce:animate-none'>
      <p className='text-[15px]'>{chiffre}</p>
      <h2 className='font-rader text-[26px] font-bold uppercase italic leading-none'>{titre}</h2>
      <div className='no-scrollbar -ml-1 flex min-h-0 flex-col gap-3 overflow-y-auto pb-1.5 pl-1'>
        {children}
      </div>
      <div className='grid shrink-0 grid-cols-2 gap-3.5'>{actions}</div>
    </section>
  )
}

type CarteProps = {
  texte: string
  /** Absent tant que le joueur n'a pas jugé : on compare à l'aveugle. */
  auteur?: string
  note?: string
  scores?: ReturnType<typeof mesurer>
  className?: string
}

function Carte({ texte, auteur, note, scores, className }: CarteProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-1.5 rounded-[14px] border-2 border-black bg-white px-3.5 py-3',
        className,
      )}
    >
      <p className='break-words'>{texte}</p>
      {auteur && (
        <p className='flex justify-between gap-2.5 font-supplymono text-sm font-bold'>
          <span>{auteur}</span>
          {note && <span className='text-right'>{note}</span>}
        </p>
      )}
      {scores && <Aiguilles {...scores} />}
    </div>
  )
}

type CarteMemoireProps = {
  statuts: Record<string, Statut>
  aura: number
  expliquees: number
  chauffes: number
  ecritesAChaud: number
  onRejouer: () => void
}

function CarteMemoire({
  statuts,
  aura,
  expliquees,
  chauffes,
  ecritesAChaud,
  onRejouer,
}: CarteMemoireProps) {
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
            ? `T’as expliqué ${expliquees} ${expliquees > 1 ? 'refs' : 'ref'}, et des gens t’ont lu.`
            : 'Zéro aura, parce que t’as rien expliqué. L’aura, ça se mérite.'}
          {chauffes > 0 &&
            ` On t’a dit « prouve-le » ${chauffes} fois, t’as répondu ${ecritesAChaud} fois.`}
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
