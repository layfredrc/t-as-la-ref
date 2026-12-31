'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { miniature } from '@/lib/jeu/media'
import { partager } from '@/lib/jeu/partager'
import { LIBELLES, titreDePartie } from '@/lib/jeu/regles'
import type { RefJeu, Reponse } from '@/lib/jeu/types'
import { BoutonJeu } from './BoutonJeu'

type FinProps = {
  refs: RefJeu[]
  reponses: Record<string, Reponse>
  /** Score du pote qui a lancé le défi. */
  aBattre: number | null
  connecte: boolean
  lienConnexion: string
  chargement: boolean
  onAller: (index: number) => void
  onRamener: () => void
  onEncore: () => void
}

/** La carte mémoire de la partie : ce qu'on connaît, et de quoi défier un pote. */
export function Fin({
  refs,
  reponses,
  aBattre,
  connecte,
  lienConnexion,
  chargement,
  onAller,
  onRamener,
  onEncore,
}: FinProps) {
  const jouees = refs.filter((r) => !r.parToi)
  const connues = jouees.filter((r) => reponses[r.id]?.statut === 'avait').length
  const esquivees = jouees.filter((r) => !reponses[r.id]).length
  const titre = titreDePartie(connues)

  const defier = () => {
    const params = new URLSearchParams({
      defi: jouees.map((r) => r.slug).join(','),
      score: String(connues),
    })
    void partager(
      `${connues} ${connues > 1 ? 'refs' : 'ref'} sur ${jouees.length}, je suis « ${titre} ». Et toi, t’as la ref ?`,
      `${window.location.origin}/feed?${params}`,
    )
  }

  if (refs.length === 0)
    return (
      <section className='flex h-full flex-col gap-4 bg-[var(--accent5)] px-5 pb-7 pt-20'>
        <h2 className='font-rader text-[46px] font-bold uppercase italic leading-[0.92]'>
          T’as tout vidé
        </h2>
        <p>Plus une seule ref que t’as pas vue. La suite, c’est toi qui la ramènes.</p>
        <BoutonJeu
          className='mt-auto min-h-[76px] bg-[var(--accent2)] text-[26px]'
          onClick={onRamener}
        >
          Ramène la tienne
        </BoutonJeu>
      </section>
    )

  return (
    <section className='flex h-full flex-col gap-3 bg-[var(--accent5)] px-5 pb-6 pt-[72px]'>
      <h2 className='font-rader text-[40px] font-bold uppercase italic leading-[0.92]'>{titre}</h2>
      <p>
        T’avais {connues} {connues > 1 ? 'refs' : 'ref'} sur {jouees.length}.
        {aBattre !== null && ` ${duelDeScores(connues, aBattre)}`}
        {esquivees > 0 && ' Touche une vignette esquivée pour y retourner.'}
      </p>
      <ul className='grid min-h-0 grid-cols-3 gap-2.5'>
        {refs.map((r, i) => {
          const image = miniature(r)
          const reponse = reponses[r.id]
          const statut = r.parToi ? 'Ta ref' : reponse ? LIBELLES[reponse.statut] : 'Esquivée'
          return (
            <li key={r.id}>
              <button
                type='button'
                onClick={() => onAller(i)}
                aria-label={`${r.titre}, ${statut}`}
                className='flex w-full cursor-pointer flex-col gap-1 text-left text-sm font-bold leading-tight'
              >
                <span
                  className={cn(
                    'grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-lg border-2 border-black bg-[var(--accent4)] p-1 text-center font-rader text-sm uppercase italic leading-none text-white',
                    image && 'p-0',
                    statut === 'Esquivée' && 'grayscale',
                  )}
                >
                  {image ? (
                    <img
                      src={image}
                      alt=''
                      className='h-full w-full object-cover [image-rendering:pixelated]'
                    />
                  ) : (
                    <span className='line-clamp-3'>{r.titre}</span>
                  )}
                </span>
                {statut}
              </button>
            </li>
          )
        })}
      </ul>
      <div className='mt-auto flex shrink-0 flex-col gap-3'>
        {!connecte && (
          <Link href={lienConnexion} className='w-fit font-bold underline underline-offset-4'>
            Connecte-toi pour garder ta partie
          </Link>
        )}
        <div className='grid grid-cols-2 gap-3.5'>
          <BoutonJeu className='bg-white' onClick={defier}>
            Défier un pote
          </BoutonJeu>
          <BoutonJeu className='bg-white' disabled={chargement} onClick={onEncore}>
            {chargement ? 'Ça arrive' : 'Encore six'}
          </BoutonJeu>
        </div>
        <BoutonJeu className='min-h-[68px] bg-[var(--accent2)] text-[26px]' onClick={onRamener}>
          Ramène la tienne
        </BoutonJeu>
      </div>
    </section>
  )
}

function duelDeScores(moi: number, pote: number): string {
  if (moi > pote) return `Ton pote en avait ${pote}. Envoie-lui ça.`
  return moi === pote
    ? `Ton pote aussi. Vous méritez la même table au mariage.`
    : `Ton pote en avait ${pote}. On n’en parlera pas.`
}
