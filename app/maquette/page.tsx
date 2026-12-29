import type { Metadata } from 'next'
import { MaquetteJeu } from '@/components/maquette/MaquetteJeu'

export const metadata: Metadata = {
  title: "T'as la ref ? (maquette)",
  description: 'Maquette jouable, contenu inventé.',
  robots: { index: false, follow: false },
}

/** Maquette jouable, sans base de données : tout son contenu vit dans `lib/maquette/refs.ts`. */
export default function MaquettePage() {
  return <MaquetteJeu />
}
