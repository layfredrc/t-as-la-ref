import type { Metadata } from 'next'
import { MaquetteBoucle } from '@/components/maquette/boucle/MaquetteBoucle'

export const metadata: Metadata = {
  title: 'La boucle (maquette) | Ref de Zinzin',
  robots: { index: false, follow: false },
}

/** Maquette : la feed est le jeu, la page détail la révélation, l'ajout un défi. */
export default function BouclePage() {
  return <MaquetteBoucle />
}
