import { NextRequest, NextResponse } from 'next/server'
import { deplierLienTiktok } from '@/lib/jeu/deplierLien'

/** GET /api/media/lien-court?url=… — déplie un lien court TikTok. */
export async function GET(req: NextRequest) {
  try {
    const url = await deplierLienTiktok(req.nextUrl.searchParams.get('url') ?? '')
    if (url) return NextResponse.json({ url })
  } catch (error) {
    // Adresse illisible, ou TikTok qui ne répond pas : même suite pour la personne.
    console.error('lien court TikTok', error)
  }
  return NextResponse.json(
    { error: 'TikTok nous a claqué la porte. Ouvre le lien et recopie l’adresse complète.' },
    { status: 422 },
  )
}
