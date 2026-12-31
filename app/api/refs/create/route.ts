import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/utils/supabase/server'
import { EXPLICATION_MAX } from '@/lib/jeu/regles'
import { generateSlug } from '@/lib/utils/generateSlug'
import { MEDIA_TYPES, detectMediaType } from '@/lib/utils/detectMediaType'

// Même liste que `detectMediaType` et que la contrainte CHECK (migration 007) :
// une plateforme reconnue côté formulaire doit pouvoir être publiée.
const MediaTypeEnum = z.enum(MEDIA_TYPES)

const CreateRefSchema = z.object({
  titre: z.string().trim().min(1).max(60),
  // Le lien finit dans un `href` : `javascript:` est aussi une URL valide.
  media_url: z.url({ protocol: /^https?$/ }),
  media_type: MediaTypeEnum,
  thumbnail: z.url().optional(),
  contexte: z.string().max(500).optional(),
  score_culture: z.enum(['inconnu', 'gen-z', 'cultissime']).optional(),
  /** Première explication, écrite par celui qui ramène la ref. */
  explication: z.string().trim().min(1).max(EXPLICATION_MAX).optional(),
  // L'ajout ne demande plus de tags ; ceux d'avant restent acceptés.
  tag_ids: z.array(z.uuid()).max(3).default([]),
  derives: z.array(z.url()).max(3).optional(),
  hashtags: z.array(z.string().min(1).max(50)).max(10).optional(),
  drole_score: z.number().int().min(1).max(5).optional(),
  importance_score: z.number().int().min(1).max(5).optional(),
})

export async function POST(req: NextRequest) {
  // 1. Auth check
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 })
  }

  // 2. Validate body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
  }

  const parsed = CreateRefSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides.', details: parsed.error.issues },
      { status: 422 },
    )
  }

  const {
    titre,
    media_url,
    media_type,
    thumbnail,
    contexte,
    explication,
    score_culture,
    tag_ids,
    derives,
    hashtags,
    drole_score,
    importance_score,
  } = parsed.data

  if (detectMediaType(media_url) !== media_type) {
    return NextResponse.json({ error: 'Ce lien ne colle pas avec sa plateforme.' }, { status: 422 })
  }

  // 3. Generate unique slug
  let slug: string
  try {
    slug = await generateSlug(titre, supabase)
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la génération du slug.' }, { status: 500 })
  }

  // 4. INSERT ref
  const { data: ref, error: refError } = await supabase
    .from('refs')
    .insert({
      slug,
      titre,
      media_url,
      media_type,
      thumbnail: thumbnail ?? null,
      contexte: contexte ?? null,
      score_culture: score_culture ?? 'inconnu',
      drole_score: drole_score ?? 3,
      importance_score: importance_score ?? 3,
      auteur_id: user.id,
    })
    .select('id, slug')
    .single()

  if (refError || !ref) {
    console.error('refs insert error', refError)

    /**
     * 23514 = `check_violation`.
     *
     * Le schéma zod couvre déjà tous les CHECK de la table (titre, contexte,
     * score_culture, baromètres) sauf un : `refs_media_type_check`, qui
     * n'accepte les neuf plateformes qu'une fois la migration 007 appliquée.
     * Sans ce cas, une base en retard d'une migration ne renvoyait qu'un
     * « Erreur lors de la création de la ref. » impossible à diagnostiquer
     * depuis le navigateur.
     */
    if (refError?.code === '23514' && refError.message?.includes('media_type')) {
      console.error(
        `media_type « ${media_type} » refusé par la base : applique supabase/migrations/007_media_types.sql`,
      )
      return NextResponse.json(
        {
          error: `Les refs « ${media_type} » ne sont pas encore acceptées par la base de données. Migration 007 à appliquer.`,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({ error: 'Erreur lors de la création de la ref.' }, { status: 500 })
  }

  // 5. INSERT refs_tags
  if (tag_ids.length > 0) {
    const { error: tagsError } = await supabase
      .from('refs_tags')
      .insert(tag_ids.map((tag_id) => ({ ref_id: ref.id, tag_id })))

    if (tagsError) {
      console.error('refs_tags insert error', tagsError)
      // Non-blocking: ref is created, continue
    }
  }

  // 6. INSERT refs_derives
  if (derives && derives.length > 0) {
    const { error: derivesError } = await supabase.from('refs_derives').insert(
      derives.map((url, position) => ({
        ref_id: ref.id,
        url,
        position,
      })),
    )

    if (derivesError) {
      console.error('refs_derives insert error', derivesError)
      // Non-blocking
    }
  }

  // 7. INSERT ref_hashtags (triggers handle hashtags_index counts)
  if (hashtags && hashtags.length > 0) {
    const { error: hashtagsError } = await supabase
      .from('ref_hashtags')
      .insert(hashtags.map((label) => ({ ref_id: ref.id, label })))

    if (hashtagsError) {
      console.error('ref_hashtags insert error', hashtagsError)
      // Non-blocking
    }
  }

  // 8. La première explication. Sans elle la ref n'a pas de défi : on retire
  // la ref plutôt que de la laisser en ligne à moitié faite.
  if (explication) {
    const { error: explicationError } = await supabase.rpc('jeu_expliquer', {
      p_ref: ref.id,
      p_texte: explication,
    })

    if (explicationError) {
      console.error('jeu_expliquer error', explicationError)
      await supabase.from('refs').delete().eq('id', ref.id)
      return NextResponse.json(
        {
          error:
            explicationError.code === 'PGRST202'
              ? 'Le jeu n’est pas encore branché sur la base. Migration 008 à appliquer.'
              : 'Ton explication n’est pas passée. Réessaie.',
        },
        { status: 500 },
      )
    }
  }

  return NextResponse.json({ slug: ref.slug }, { status: 201 })
}
