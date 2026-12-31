import { estLienCourt } from './lien'

const SAUTS_MAX = 4

/**
 * Suit un lien court TikTok jusqu'à l'adresse de la vidéo.
 *
 * Côté serveur seulement. Chaque saut est vérifié : on ne sort jamais de
 * tiktok.com, sinon cette route irait chercher n'importe quelle adresse.
 */
export async function deplierLienTiktok(depart: string): Promise<string | null> {
  let url = new URL(depart)
  if (!estLienCourt(url)) return null

  for (let saut = 0; saut < SAUTS_MAX; saut++) {
    const reponse = await fetch(url, {
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    const suite = reponse.headers.get('location')
    if (!suite) return null

    url = new URL(suite, url)
    if (url.protocol !== 'https:' || !/(^|\.)tiktok\.com$/.test(url.hostname)) return null

    const video = url.pathname.match(/^\/@([^/]*)\/(video|photo)\/(\d+)/)
    // L'auteur manque parfois ; TikTok ne regarde que l'identifiant.
    if (video) return `https://www.tiktok.com/@${video[1] || '_'}/${video[2]}/${video[3]}`
    const mobile = url.pathname.match(/^\/v\/(\d+)/)
    if (mobile) return `https://www.tiktok.com/@_/video/${mobile[1]}`
  }
  return null
}
