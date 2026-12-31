import { extractYoutubeId, type MediaType } from '@/lib/utils/detectMediaType'

type Media = { url: string; mediaType: MediaType }

export const estVertical = ({ url, mediaType }: Media): boolean =>
  mediaType === 'tiktok' || url.includes('/shorts/')

/**
 * Miniature basse résolution : agrandie sans lissage, elle fait le décor
 * pixelisé. TikTok n'en donne pas de durable (ses liens d'images expirent).
 */
export function miniature({ url, mediaType }: Media): string | null {
  const id = mediaType === 'youtube' ? extractYoutubeId(url) : null
  return id ? `https://i.ytimg.com/vi/${id}/default.jpg` : null
}
