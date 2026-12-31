import { detectMediaType, mediaTypeLabels, type MediaType } from '@/lib/utils/detectMediaType'
import { estVertical } from './media'

export type Lien = { url: string; mediaType: MediaType; vertical: boolean }

export type Lecture = { lien: Lien } | { court: string } | { erreur: string } | null

const HOTES_COURTS = ['vm.tiktok.com', 'vt.tiktok.com']

/** Les liens du bouton « Partager » de TikTok : ils cachent la vraie adresse. */
export function estLienCourt(url: URL): boolean {
  if (HOTES_COURTS.includes(url.hostname)) return url.pathname.length > 1
  return /^(www\.|m\.)?tiktok\.com$/.test(url.hostname) && url.pathname.startsWith('/t/')
}

/** Lit le lien collé : de quoi monter le lecteur, un lien à déplier, ou quoi dire. */
export function lireLien(saisie: string): Lecture {
  const brut = saisie.trim()
  if (!brut) return null
  // Les applis collent souvent une phrase autour du lien.
  const trouve = brut.match(/https?:\/\/\S+/)?.[0] ?? `https://${brut}`

  let url: URL
  try {
    url = new URL(trouve)
  } catch {
    return { erreur: 'On capte pas la ref… Colle un lien TikTok ou YouTube.' }
  }
  if (estLienCourt(url)) return { court: url.href }

  const type = detectMediaType(url.href)
  if (type === 'tiktok' || type === 'youtube') {
    // Les paramètres de TikTok ne servent qu'à pister celui qui partage.
    if (type === 'tiktok') url.search = ''
    return {
      lien: {
        url: url.href,
        mediaType: type,
        vertical: estVertical({ url: url.href, mediaType: type }),
      },
    }
  }
  if (/tiktok\.com\/.*\/photo\//.test(url.href))
    return { erreur: 'C’est un diapo, ça. Il nous faut une vraie vidéo TikTok.' }
  if (type)
    return {
      erreur: `${mediaTypeLabels[type].label}, on connaît, mais le jeu ne lit que TikTok et YouTube.`,
    }
  return { erreur: 'On capte pas la ref… Colle un lien TikTok ou YouTube.' }
}
