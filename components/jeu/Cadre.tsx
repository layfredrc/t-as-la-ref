import type { ReactNode } from 'react'
import { SidebarTrigger } from '@/components/ui/sidebar'

/**
 * L'écran du jeu : tout le téléphone, une colonne au centre sur grand écran.
 * Pas d'en-tête mobile ici, le menu est posé par-dessus.
 */
export function Cadre({ children }: { children: ReactNode }) {
  return (
    <main
      data-lenis-prevent
      className='relative h-dvh overflow-clip bg-[var(--fg)] text-[17px] leading-snug text-[var(--fg)] [font-family:Satoshi,system-ui,sans-serif]'
    >
      <div className='relative mx-auto h-full max-w-[430px] overflow-clip bg-[var(--accent4)]'>
        {children}
      </div>
    </main>
  )
}

export function BoutonMenu() {
  return (
    <SidebarTrigger className='h-11 w-11 rounded-full border-2 border-black bg-[var(--bg)] hover:bg-[var(--bg2)] md:hidden' />
  )
}
