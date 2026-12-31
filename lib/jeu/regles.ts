import type { Statut } from './types'

export const REFS_PAR_PARTIE = 6
/** « Prouve-le » tombe au premier « J'ai la ref », puis un sur trois. */
export const PROUVER_UN_SUR = 3
/** Même limite que la contrainte de `jeu_explications` (migration 008). */
export const EXPLICATION_MAX = 160

const RANGS = [
  { nom: 'Boss de fin', seuil: 5000 },
  { nom: 'Perso principal', seuil: 1500 },
  { nom: 'Second rôle', seuil: 300 },
  { nom: 'Figurant', seuil: 50 },
]

export function rang(aura: number): string {
  if (aura < 0) return 'En dette'
  return RANGS.find((r) => aura >= r.seuil)?.nom ?? 'PNJ'
}

/** Le titre de partie dit ce que tu connais, le rang ce que tu apportes. */
export function titreDePartie(connues: number): string {
  if (connues >= 4) return 'Zinzin certifié'
  return connues >= 2 ? 'Zinzin à mi-temps' : 'Touriste de l’internet'
}

export const LIBELLES: Record<Statut, string> = {
  avait: 'Tu l’avais',
  captee: 'Captée',
  perdue: 'Perdue',
}

export const signe = (n: number): string => (n > 0 ? `+${n}` : String(n))
