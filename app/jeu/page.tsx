import type { Metadata } from 'next'
import { MaquetteJeu } from '@/components/maquette/MaquetteJeu'
import { REFS_MAQUETTE } from '@/lib/maquette/refs'

const title = "T'as la ref ?"
const description = `${REFS_MAQUETTE.length} refs. Si tu l'as, prouve-le. Si tu l'as pas, on t'explique.`

/** L'image d'aperçu est le fichier `opengraph-image.jpg` voisin. */
export const metadata: Metadata = {
  title: `${title} | Ref de Zinzin`,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, url: '/jeu', siteName: 'Ref de Zinzin', locale: 'fr_FR' },
  twitter: { card: 'summary_large_image' },
}

/** Prototype jouable, sans base de données : ses refs vivent dans `lib/maquette/refs.ts`. */
export default function JeuPage() {
  return <MaquetteJeu />
}
