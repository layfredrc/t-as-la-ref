'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { profil, type Mouvement } from '@/lib/maquette/jauges'

/** Les deux aiguilles d'une réponse, révélées une fois que le joueur a jugé. */
export function Aiguilles({ capte, zinzin }: { capte: Mouvement; zinzin: Mouvement }) {
  const titre = profil(capte.apres, zinzin.apres)
  return (
    <div className='flex flex-col gap-2 border-t-2 border-black/10 pt-2'>
      <div className='grid grid-cols-2 gap-3'>
        <Cadran nom='Capté' couleur='var(--accent3)' {...capte} />
        <Cadran nom='Zinzin' couleur='var(--accent5)' {...zinzin} />
      </div>
      {titre && (
        <p className='w-fit rounded-full border-2 border-black bg-[var(--bg)] px-2.5 py-0.5 font-supplymono text-sm font-bold'>
          {titre}
        </p>
      )}
    </div>
  )
}

type CadranProps = Mouvement & { nom: string; couleur: string }

/** L'aiguille part de sa position d'avant le vote : on la voit bouger sous son geste. */
function Cadran({ nom, couleur, avant, apres, juges }: CadranProps) {
  const [valeur, setValeur] = useState(avant)
  useEffect(() => {
    const t = setTimeout(() => setValeur(apres), 350)
    return () => clearTimeout(t)
  }, [apres])

  const ecart = apres - avant
  return (
    <div
      role='img'
      aria-label={`${nom} : ${apres} %, ${juges} juges`}
      className='flex items-center gap-2'
    >
      <svg viewBox='0 0 64 38' className='w-16 shrink-0' aria-hidden>
        <path d='M6 34a26 26 0 0 1 52 0' fill='none' stroke='var(--fg)' strokeWidth='11' />
        <path d='M6 34a26 26 0 0 1 52 0' fill='none' stroke='var(--bg2)' strokeWidth='7' />
        <path
          d='M6 34a26 26 0 0 1 52 0'
          fill='none'
          stroke={couleur}
          strokeWidth='7'
          pathLength='100'
          strokeDasharray={`${valeur} 200`}
          className='transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none'
        />
        <g
          style={{ transform: `rotate(${valeur * 1.8 - 90}deg)`, transformOrigin: '32px 34px' }}
          className='transition-transform duration-700 ease-out motion-reduce:transition-none'
        >
          <path d='M30 34 32 9l2 25z' fill='var(--fg)' stroke='var(--fg)' strokeLinejoin='round' />
        </g>
        <circle cx='32' cy='34' r='4' fill='var(--fg)' />
      </svg>
      <p className='font-supplymono text-sm leading-tight'>
        <span className='font-bold'>{nom}</span>
        <br />
        {apres}&nbsp;%
        {ecart !== 0 && (
          <span
            className={cn(
              'ml-1 rounded px-1 font-bold',
              ecart > 0 ? 'bg-[var(--accent2)]' : 'bg-[var(--bg2)]',
            )}
          >
            {ecart > 0 ? `+${ecart}` : ecart}
          </span>
        )}
      </p>
    </div>
  )
}
