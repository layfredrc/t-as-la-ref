import { detectMediaType, mediaTypeLabels } from '@/lib/utils/detectMediaType'
import type { Avis } from './jauges'
import { REFS_MAQUETTE, type Explication, type RefMaquette } from './refs'

/** Maquette de la boucle feed → révélation → défi. Tout vit en mémoire, rien en base. */
export type RefFeed = Omit<RefMaquette, 'explications' | 'remake'> & {
  explications: Explication[]
  /** Le champ `contexte` du site, quand la ref en a un. */
  histoire?: string
  parToi?: boolean
}

export type Statut = 'Tu l’avais' | 'Captée' | 'Perdue'

export type Reponse = {
  statut: Statut
  /** Dernière explication lue par quelqu'un qui n'avait pas la ref. */
  essai: number
  avis: Record<number, Avis>
  mienne?: string
}

/** Contextes déjà publiés sur le site pour ces refs. */
const HISTOIRES: Partial<Record<string, string>> = {
  laurent:
    'Laurent Baffie prank un mec random. La réaction est incroyable : il était super zehef, et ensuite il s’excuse, alors que le geste était déplacé. La scène a été parodiée partout.',
  gras: 'La profession de foi de Karadoc. Sortie à table, elle clôt tout débat diététique depuis bientôt vingt ans.',
  mischa: 'La parodie IA qui surfe sur le buzz du feat Mischa x Bamby.',
}

export const REFS_DEPART: RefFeed[] = REFS_MAQUETTE.map((r) => ({
  ...r,
  histoire: HISTOIRES[r.id],
}))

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

/** Une ref du site, pour essayer le défi sans avoir de lien sous la main. */
export const EXEMPLE = { url: 'https://www.youtube.com/watch?v=uevp2g4OV3s', titre: 'La Carioca' }

type Lien = Pick<RefFeed, 'url' | 'mediaType' | 'vertical'>

/** Lit le lien collé : soit de quoi monter le lecteur, soit ce qu'il faut dire. */
export function lireLien(saisie: string): { lien: Lien } | { erreur: string } | null {
  const brut = saisie.trim()
  if (!brut) return null
  if (/(vm|vt)\.tiktok\.com|tiktok\.com\/t\//.test(brut))
    return {
      erreur:
        'Ça, c’est le lien court de TikTok. Ouvre-le dans ton navigateur et recopie l’adresse complète.',
    }
  const url = /^https?:\/\//.test(brut) ? brut : `https://${brut}`
  const type = detectMediaType(url)
  if (type === 'tiktok' || type === 'youtube')
    return {
      lien: { url, mediaType: type, vertical: type === 'tiktok' || url.includes('/shorts/') },
    }
  if (type)
    return {
      erreur: `${mediaTypeLabels[type].label}, on connaît, mais cette maquette ne lit que TikTok et YouTube.`,
    }
  return { erreur: 'On capte pas la ref… Colle un lien TikTok ou YouTube.' }
}

/**
 * Les joueurs simulés qui passent sur un défi. L'aura suit les specs : +10 pour
 * l'explication et +5 pour la ref quand quelqu'un capte, -5 quand il reste
 * paumé, rien quand il avait déjà la ref (il ne bouge que l'aiguille zinzin).
 */
export type Passage = { auteur: string; texte: string; aura: number; avis: Avis }

const capte = (auteur: string): Passage => ({
  auteur,
  texte: 'a capté grâce à toi',
  aura: 15,
  avis: { capte: true },
})

export const PASSAGES: Passage[] = [
  capte('@riz_blanc'),
  {
    auteur: '@jt_de_20h12',
    texte: 'l’avait, et trouve ça zinzin',
    aura: 0,
    avis: { zinzin: true },
  },
  { auteur: '@papa_barbecue', texte: 'n’a rien compris', aura: -5, avis: { capte: false } },
  capte('@forfait_bloque'),
  {
    auteur: '@prof_de_meme',
    texte: 'l’avait, et reste de marbre',
    aura: 0,
    avis: { zinzin: false },
  },
  capte('@mamandekevin'),
  {
    auteur: '@dr_saindoux',
    texte: 'l’avait, et trouve ça zinzin',
    aura: 0,
    avis: { zinzin: true },
  },
  capte('@tonton_graal'),
]

/** Part des passants qui avaient déjà la ref. */
export const POURCENT_DEFI = Math.round(
  (PASSAGES.filter((p) => p.avis.zinzin !== undefined).length / PASSAGES.length) * 100,
)

/** L'explication du joueur après les `n` premiers passages. */
export function explicationApres(texte: string, n: number): Explication {
  const compter = (axe: keyof Avis) => {
    const votes = PASSAGES.slice(0, n).flatMap((p) => p.avis[axe] ?? [])
    return { oui: votes.filter(Boolean).length, juges: votes.length }
  }
  return { auteur: '@toi', texte, capte: compter('capte'), zinzin: compter('zinzin') }
}

export const RIVALE: Explication = {
  auteur: '@tata_sylvie',
  texte: 'J’ai rien compris non plus, mais je l’ai envoyée à tout le groupe famille.',
  capte: { oui: 0, juges: 2 },
  zinzin: { oui: 2, juges: 2 },
}
