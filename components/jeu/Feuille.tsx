'use client'

import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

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
export function Feuille({ grande, chiffre, titre, children, actions, onFermer }: FeuilleProps) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [onFermer])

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
