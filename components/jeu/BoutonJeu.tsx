import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Bouton « manette » : il s'enfonce dans son ombre. */
export function BoutonJeu({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={cn(
        'min-h-14 cursor-pointer rounded-xl border-2 border-black px-3.5 py-2.5 font-rader text-xl font-bold uppercase italic leading-none text-[var(--fg)] shadow-[-4px_4px_0_var(--fg)] transition-[transform,box-shadow] duration-100 active:-translate-x-[3px] active:translate-y-[3px] active:shadow-[-1px_1px_0_var(--fg)] disabled:cursor-default disabled:opacity-45 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[var(--neon)] motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  )
}
