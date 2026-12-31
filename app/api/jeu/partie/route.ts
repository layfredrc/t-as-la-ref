import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { lireVues, tirerPartie } from '@/lib/jeu/partie'

/** GET /api/jeu/partie — six refs jamais jouées, pour enchaîner sans recharger. */
export async function GET(req: NextRequest) {
  try {
    const refs = await tirerPartie(await createClient(), {
      vues: lireVues(req.cookies.get('refs_vues')?.value),
    })
    return NextResponse.json({ refs }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('jeu_tirer', error)
    return NextResponse.json({ error: 'Les refs sont coincées. Réessaie.' }, { status: 500 })
  }
}
