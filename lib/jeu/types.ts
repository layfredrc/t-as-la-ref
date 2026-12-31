import type { MediaType } from '@/lib/utils/detectMediaType'
import type { Avis, Jauge } from './jauges'

/** Ce que renvoient et attendent les fonctions `jeu_*` de la migration 008. */

export type Statut = 'avait' | 'captee' | 'perdue'

/** Une explication à juger : ni auteur ni score, on compare à l'aveugle. */
export type ExplicationAveugle = { id: string; texte: string }

export type RefJeu = {
  id: string
  slug: string
  titre: string
  url: string
  mediaType: MediaType
  /** TikTok et Shorts occupent tout l'écran, le reste passe dans la télé. */
  vertical: boolean
  /** « La vraie histoire ». */
  contexte: string | null
  parToi: boolean
  /** Réponse déjà enregistrée sur le compte. */
  statut: Statut | null
  dejaExpliquee: boolean
  essais: ExplicationAveugle[]
  duel: ExplicationAveugle[]
}

export type Jugement = { id: string; oui: boolean }

export type Reponse = {
  statut: Statut
  /** Avis du joueur par explication, pour voir bouger l'aiguille. */
  avis: Record<string, Avis>
}

export type Vote = { axe: 'capte' | 'zinzin'; oui: boolean }

export type ExplicationJugee = ExplicationAveugle & {
  auteur: string
  mienne: boolean
  casse: boolean
  capte: Jauge
  zinzin: Jauge
  mon_vote: Vote | null
}

export type Verdict = {
  joueurs: number
  /** Absent sous dix réponses : le chiffre ne voudrait rien dire. */
  pourcent: number | null
  ramenee_par: string | null
  debat: number
  explications: ExplicationJugee[]
}

/** Quelqu'un est passé sur une de tes explications, ou sur une ref que tu as ramenée. */
export type Passage = {
  cle: string
  pseudo: string
  quand: string
  statut: Statut
  titre: string
  slug: string
  aura: number
  explication: (ExplicationAveugle & Vote & { capte: Jauge; zinzin: Jauge }) | null
}

export type Passages = {
  aura: number
  aura_nouvelle: number
  total: number
  lignes: Passage[]
}
