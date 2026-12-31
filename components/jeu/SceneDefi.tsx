'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import type { Jauge, Mouvement } from '@/lib/jeu/jauges'
import { rang, signe } from '@/lib/jeu/regles'
import { jouerBruit } from '@/lib/jeu/sons'
import type { Passage, Passages } from '@/lib/jeu/types'
import { BoutonJeu } from './BoutonJeu'
import { Carte } from './Carte'

type SceneDefiProps = {
  /** Les vrais passages. De nouvelles lignes peuvent arriver pendant la scène. */
  passages: Passages | undefined
  /** À la publication : la ref qu'on vient de lancer, et son explication. */
  lancement?: { titre: string; texte: string; onPartager: () => void }
  libelleFin: string
  /** `vuJusqua` : date de la dernière ligne montrée. */
  onFini: (vuJusqua: string | null) => void
}

const taux = ({ oui, juges }: Jauge) => (juges <= 0 ? 0 : Math.round((oui / juges) * 100))

/** Une aiguille juste avant puis juste après la ligne `n`, en remontant depuis le score actuel. */
function aiguille(lignes: Passage[], n: number, axe: 'capte' | 'zinzin'): Mouvement {
  const courante = lignes[n].explication
  if (!courante) return { avant: 0, apres: 0, juges: 0 }
  const jusqua = (debut: number): Jauge =>
    lignes.slice(debut).reduce((score, { explication: e }) => {
      if (e?.id !== courante.id || e.axe !== axe) return score
      return { oui: score.oui - Number(e.oui), juges: score.juges - 1 }
    }, derniereMesure(lignes, courante.id)[axe])
  const apres = jusqua(n + 1)
  return { avant: taux(jusqua(n)), apres: taux(apres), juges: apres.juges }
}

/** Chaque ligne porte le score au moment de la lecture : le même pour toutes. */
const derniereMesure = (lignes: Passage[], id: string) =>
  lignes.findLast((l) => l.explication?.id === id)!.explication!

function raconter({ explication: e, statut, titre }: Passage, avecTitre: boolean): string {
  const ref = avecTitre ? ` « ${titre} »` : ''
  if (e?.axe === 'capte')
    return e.oui
      ? `a capté${ref} grâce à toi`
      : `n’a rien compris à ton explication${ref && ` de${ref}`}`
  if (e) return e.oui ? 'l’avait, et te trouve zinzin' : 'l’avait, et reste de marbre'
  if (statut === 'captee') return `a découvert${ref || ' ta ref'} grâce à toi`
  return statut === 'avait'
    ? `avait déjà${ref || ' ta ref'}`
    : `est passé à côté de${ref || ' ta ref'}`
}

/**
 * Les gens tombent sur ton explication un par un, et l'aura suit.
 *
 * Deux moments, la même scène : juste après avoir publié (les lignes arrivent
 * en direct) et au retour (on rejoue ce qui s'est passé en ton absence).
 * Aucune ligne n'est inventée : elles viennent toutes de `jeu_passages`.
 */
export function SceneDefi({ passages, lancement, libelleFin, onFini }: SceneDefiProps) {
  const [n, setN] = useState(0)
  const lignes = passages?.lignes ?? []
  const total = lignes.length

  useEffect(() => {
    if (n >= total) return
    const t = setTimeout(
      () => {
        const { aura } = lignes[n]
        setN(n + 1)
        jouerBruit(aura > 0 ? 'aura' : aura < 0 ? 'refuser' : 'valider')
      },
      n === 0 ? 900 : 1000,
    )
    return () => clearTimeout(t)
    // `lignes` change d'identité à chaque relevé sans que la suite change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, total])

  const montrees = lignes.slice(0, n)
  const courante = montrees.at(-1)
  // Au-delà de trente passages, les plus anciens sont comptés d'office.
  const horsScene = (passages?.aura_nouvelle ?? 0) - somme(lignes)
  const gagnee = horsScene + somme(montrees)
  const depart = (passages?.aura ?? 0) - (passages?.aura_nouvelle ?? 0)
  const fini = total > 0 && n >= total
  const captes = montrees.filter((l) => l.explication?.axe === 'capte' && l.explication.oui).length
  const avant = passages ? passages.total - total : 0

  const titre = lancement
    ? captes > 0
      ? `${captes} ${captes > 1 ? 'ont' : 'a'} capté`
      : 'Qui va capter ?'
    : 'Pendant que t’étais pas là'
  const texte = courante?.explication?.texte ?? lancement?.texte
  const changement = rang(depart) !== rang(depart + gagnee) ? rang(depart + gagnee) : null

  return (
    <section
      role='dialog'
      aria-label={titre}
      className='no-scrollbar absolute inset-0 z-40 flex flex-col gap-4 overflow-y-auto bg-[var(--accent5)] px-5 pt-5'
    >
      <p className='font-bold'>{courante?.titre ?? lancement?.titre ?? 'Ça a bougé'}</p>
      <div className='-mt-2 flex items-end justify-between gap-3'>
        <h2 className='font-rader text-[40px] font-bold uppercase italic leading-[0.92]'>
          {titre}
        </h2>
        <p className='shrink-0 text-right font-supplymono text-[26px] font-bold leading-none tabular-nums'>
          {signe(gagnee)}
          <span className='block text-sm'>aura</span>
        </p>
      </div>

      {texte && (
        <Carte
          texte={texte}
          auteur='toi'
          note={courante?.explication ? undefined : 'en attente'}
          scores={
            courante?.explication
              ? {
                  capte: aiguille(lignes, n - 1, 'capte'),
                  zinzin: aiguille(lignes, n - 1, 'zinzin'),
                }
              : undefined
          }
          className='bg-[var(--accent2)]'
        />
      )}

      {lancement && (
        <>
          {total === 0 && (
            <p>
              Ta ref est en ligne. Pour l’instant c’est le calme plat&nbsp;: envoie-la à tes potes
              et regarde-les capter ici, en direct.
            </p>
          )}
          <BoutonJeu
            className='min-h-16 shrink-0 text-[24px] bg-white'
            onClick={lancement.onPartager}
          >
            Défie tes potes
          </BoutonJeu>
        </>
      )}

      {fini && (
        <p role='status' className='font-bold'>
          {changement
            ? changement === 'En dette'
              ? 'Te voilà en dette d’aura. La banque a appelé.'
              : `Te voilà « ${changement} ».`
            : gagnee < 0
              ? 'Des gens sont repartis plus perdus qu’en arrivant.'
              : gagnee > 0
                ? 'Et ça continue pendant que tu dors.'
                : 'Zéro aura, mais on parle de toi.'}
        </p>
      )}

      <ul aria-live='polite' className='flex flex-col gap-2'>
        {[...montrees].reverse().map((l) => (
          <li
            key={l.cle}
            className='flex items-center justify-between gap-3 rounded-xl border-2 border-black bg-white px-3 py-2 text-[15px] duration-300 animate-in slide-in-from-top-4 motion-reduce:animate-none'
          >
            <span className='min-w-0 break-words'>
              <b>@{l.pseudo}</b> {raconter(l, !lancement)}
            </span>
            {l.aura !== 0 && (
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 font-supplymono text-sm font-bold',
                  l.aura > 0 ? 'bg-[var(--accent2)]' : 'bg-[var(--bg2)]',
                )}
              >
                {signe(l.aura)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {avant > 0 && (
        <p className='text-sm'>
          Et {avant} {avant > 1 ? 'autres passages' : 'autre passage'} avant ça.
        </p>
      )}

      <div className='sticky bottom-0 -mx-5 mt-auto bg-[var(--accent5)] px-5 pb-6 pt-3'>
        <BoutonJeu
          className={cn('w-full', lancement ? 'bg-[var(--bg2)]' : 'bg-white')}
          // Partir avant la fin, c'est avoir vu : on ne rejoue pas la scène en boucle.
          onClick={() => onFini(lignes.at(-1)?.quand ?? null)}
        >
          {libelleFin}
        </BoutonJeu>
      </div>
    </section>
  )
}

const somme = (lignes: Passage[]) => lignes.reduce((total, l) => total + l.aura, 0)
