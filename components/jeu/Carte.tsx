import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { mesurer } from '@/lib/jeu/jauges'
import { Aiguilles } from './Aiguilles'

type CarteProps = {
  texte: string
  /** Absent tant que le joueur n'a pas jugé : on compare à l'aveugle. */
  auteur?: string
  note?: string
  scores?: ReturnType<typeof mesurer>
  className?: string
  children?: ReactNode
}

/** Une explication de la commu, avec ses aiguilles une fois qu'on a jugé. */
export function Carte({ texte, auteur, note, scores, className, children }: CarteProps) {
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
      {children}
    </div>
  )
}
