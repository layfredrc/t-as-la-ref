import type { MediaType } from './utils/detectMediaType'

export type { MediaType }

export type MediaSourceType =
  | 'video'
  | 'tweet'
  | 'audio'
  | 'expression'
  | 'location'
  | 'image'
  | 'outfit'

export type UserProfile = {
  username: string
  profile_picture: string
  email: string
}

export interface Tag {
  id: string
  label: string
  type: 'type_ref' | 'origine' | 'vibe'
  emoji: string
  slug: string
}

export interface TagsByType {
  type_ref: Tag[]
  origine: Tag[]
  vibe: Tag[]
}

export interface RefAuthor {
  id: string
  username: string
  profile_picture: string | null
}

export interface LikeState {
  liked: boolean
  likes_count: number
}

/** Vote d'un utilisateur sur les deux baromètres d'une ref. */
export interface BarometerVote {
  drole: number
  importance: number
}

/** Réponse de POST /api/refs/[id]/vote — vote posé + moyennes à jour. */
export interface BarometerVoteState {
  vote: BarometerVote
  drole_score: number
  importance_score: number
  votes_count: number
}

export interface Ref {
  id: string
  slug: string
  titre: string
  media_url: string
  media_type: MediaType
  thumbnail: string | null
  contexte: string | null
  score_culture: 'inconnu' | 'gen-z' | 'cultissime'
  status: 'pending' | 'published' | 'rejected'
  auteur_id: string | null
  created_at: string
  likes_count: number
  comments_count: number
  /** Moyenne communautaire — voir migration 006. */
  drole_score: number
  importance_score: number
  /** Absent des lectures qui ne le sélectionnent pas (feed). */
  votes_count?: number
  tags?: Tag[]
  author?: RefAuthor | null
}

export interface RefComment {
  id: string
  ref_id: string
  auteur_id: string | null
  content: string
  parent_id: string | null
  created_at: string
  author: RefAuthor | null
  /** true si le commentaire appartient à l'utilisateur courant (calculé côté serveur) */
  is_mine: boolean
}

/** Commentaire racine avec ses réponses directes, tel qu'affiché dans le thread. */
export interface CommentThread extends RefComment {
  replies: RefComment[]
}
