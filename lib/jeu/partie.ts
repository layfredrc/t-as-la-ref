import type { SupabaseClient } from '@supabase/supabase-js'
import { MEDIAS_VIDEO, type MediaType } from '@/lib/utils/detectMediaType'
import { estVertical } from './media'
import { REFS_PAR_PARTIE } from './regles'
import type { ExplicationAveugle, RefJeu, Statut } from './types'

/** Côté serveur : tirer une partie, et écarter les vidéos mortes. */

type LigneTirage = {
  id: string
  slug: string
  titre: string
  media_url: string
  media_type: MediaType
  contexte: string | null
  par_toi: boolean
  statut: Statut | null
  deja_expliquee: boolean
  essais: ExplicationAveugle[]
  duel: ExplicationAveugle[]
}

type Demande = {
  limite: number
  /** Débuts d'identifiants déjà joués sans compte (cookie `refs_vues`). */
  vues?: string[]
  /** Ces refs-là, dans cet ordre. */
  slugs?: string[]
}

async function tirer(supabase: SupabaseClient, demande: Demande): Promise<RefJeu[]> {
  const { limite, vues = [], slugs } = demande
  const { data, error } = await supabase.rpc('jeu_tirer', {
    p_limite: limite,
    p_vues: vues,
    p_slugs: slugs ?? null,
  })

  // Migration 008 absente : la feed tourne quand même, sans les explications.
  if (error?.code === 'PGRST202') return tirerSansJeu(supabase, demande)
  if (error) throw error

  return (data as LigneTirage[]).map(
    ({ media_url: url, media_type: mediaType, par_toi, deja_expliquee, ...ligne }) => ({
      ...ligne,
      url,
      mediaType,
      vertical: estVertical({ url, mediaType }),
      parToi: par_toi,
      dejaExpliquee: deja_expliquee,
    }),
  )
}

async function tirerSansJeu(
  supabase: SupabaseClient,
  { limite, vues = [], slugs }: Demande,
): Promise<RefJeu[]> {
  let requete = supabase
    .from('refs')
    .select('id, slug, titre, media_url, media_type, contexte')
    .eq('status', 'published')
    .in('media_type', MEDIAS_VIDEO)
  if (slugs) requete = requete.in('slug', slugs)
  const { data, error } = await requete.order('created_at', { ascending: false }).limit(50)
  if (error) throw error

  const refs = data
    .filter((r) => slugs || !vues.includes(r.id.slice(0, 8)))
    .map(({ media_url: url, media_type: mediaType, ...r }) => ({
      ...r,
      url,
      mediaType,
      vertical: estVertical({ url, mediaType }),
      parToi: false,
      statut: null,
      dejaExpliquee: false,
      essais: [],
      duel: [],
    }))
  return (
    slugs
      ? refs.sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug))
      : refs.sort((a, b) => Number(b.vertical) - Number(a.vertical))
  ).slice(0, limite)
}

/**
 * YouTube répond 4xx pour une vidéo supprimée, privée ou interdite d'embed.
 * TikTok répond 200 même pour une vidéo qui n'existe pas : rien à vérifier.
 * Au moindre doute (réseau, limite de débit), on laisse passer.
 */
async function estVivante({ url, mediaType }: RefJeu): Promise<boolean> {
  if (mediaType !== 'youtube') return true
  try {
    const reponse = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
      { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(1500) },
    )
    return ![400, 401, 403, 404].includes(reponse.status)
  } catch {
    return true
  }
}

async function garderVivantes(refs: RefJeu[]): Promise<RefJeu[]> {
  const vivantes = await Promise.all(refs.map(estVivante))
  return refs.filter((_, i) => vivantes[i])
}

type OptionsPartie = {
  vues?: string[]
  /** Les refs d'un défi : la partie, c'est elles. */
  defi?: string[]
  /** Une ref précise d'abord, la suite au hasard. */
  premiere?: string
}

export async function tirerPartie(
  supabase: SupabaseClient,
  { vues, defi, premiere }: OptionsPartie = {},
): Promise<RefJeu[]> {
  if (defi?.length)
    return garderVivantes(await tirer(supabase, { limite: REFS_PAR_PARTIE, slugs: defi }))

  // Quelques refs de rab, pour remplacer les vidéos mortes.
  const [enTete, auHasard] = await Promise.all([
    premiere ? tirer(supabase, { limite: 1, slugs: [premiere] }) : [],
    tirer(supabase, { limite: REFS_PAR_PARTIE + 4, vues }).then(garderVivantes),
  ])
  const suite = auHasard.filter((r) => r.id !== enTete[0]?.id)
  return [...enTete, ...suite].slice(0, REFS_PAR_PARTIE)
}

/** Lit le cookie posé par `lib/jeu/carnet.ts`, sans lui faire confiance. */
export function lireVues(cookie: string | undefined): string[] {
  return (cookie ?? '').split('.').filter((debut) => /^[0-9a-f]{8}$/.test(debut))
}
