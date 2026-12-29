import { extractYoutubeId, type MediaType } from '@/lib/utils/detectMediaType'

/**
 * Contenu de la maquette. Les refs et leurs vidéos sont celles publiées sur le
 * site ; les pseudos, explications, votes et pourcentages sont inventés.
 */

export type Explication = { auteur: string; votes: number; texte: string }

export type RefMaquette = {
  id: string
  titre: string
  url: string
  mediaType: Extract<MediaType, 'youtube' | 'tiktok'>
  /** TikTok et Shorts occupent tout l'écran, le reste passe dans la télé. */
  vertical: boolean
  /** Vignette de la carte mémoire quand la plateforme ne donne pas de miniature stable. */
  emoji: string
  /** Part des joueurs qui ont la ref. */
  pourcent: number
  /** Remake PS2 : seule la ref la plus jouée de la semaine en gagne un. */
  remake?: { video: string; affiche: string }
  explications: [Explication, Explication, Explication]
}

export const REFS_MAQUETTE: RefMaquette[] = [
  {
    id: 'laurent',
    titre: 'Oh ptn Laurent',
    url: 'https://www.tiktok.com/@ohptnlaurentdaily/video/7458032552368983318',
    mediaType: 'tiktok',
    vertical: true,
    emoji: '😱',
    pourcent: 81,
    explications: [
      {
        auteur: '@archive_tnt',
        votes: 342,
        texte:
          "Laurent Baffie piège un inconnu. Le mec est super zehef, il se retourne, il reconnaît Laurent, et c'est LUI qui s'excuse.",
      },
      {
        auteur: '@rh_en_pls',
        votes: 288,
        texte: "Moi, prêt à tout casser au bureau, quand je vois que c'est le patron.",
      },
      {
        auteur: '@tata_sylvie',
        votes: 97,
        texte: "La preuve qu'en France, passer à la télé donne tous les droits.",
      },
    ],
  },
  {
    id: 'pognon',
    titre: 'Le pognon, le cash, le khalisss',
    url: 'https://www.tiktok.com/@infostvfr/video/7427809006674119969',
    mediaType: 'tiktok',
    vertical: true,
    emoji: '💸',
    pourcent: 58,
    explications: [
      {
        auteur: '@prof_de_meme',
        votes: 204,
        texte: "Un cours de vocabulaire complet, mais avec un seul mot au programme : l'argent.",
      },
      {
        auteur: '@decouvert_autorise',
        votes: 196,
        texte: "Moi le jour de la paye. Le lendemain, j'ai déjà oublié les trois mots.",
      },
      {
        auteur: '@papa_barbecue',
        votes: 88,
        texte: "Ce que mon fils entend quand je dis « tu veux qu'on aille au distributeur ? »",
      },
    ],
  },
  {
    id: 'mamanayo',
    titre: 'Mamanayooo',
    url: 'https://www.tiktok.com/@ia.lol10/video/7522421465187224854',
    mediaType: 'tiktok',
    vertical: true,
    emoji: '🥹',
    pourcent: 34,
    explications: [
      {
        auteur: '@cerveau_en_pause',
        votes: 173,
        texte:
          "C'est de l'IA, ça dure 8 secondes et ça veut rien dire. T'as déjà regardé quatre fois.",
      },
      {
        auteur: '@forfait_bloque',
        votes: 169,
        texte: "Le cri officiel de quand t'as plus aucun problème dans la vie.",
      },
      {
        auteur: '@mamandekevin',
        votes: 61,
        texte: "Mon fils me le crie depuis sa chambre. J'ai arrêté de monter voir.",
      },
    ],
  },
  {
    id: 'gras',
    titre: "Le gras, c'est la vie",
    url: 'https://www.youtube.com/watch?v=U0TiDcSpnJI',
    mediaType: 'youtube',
    vertical: false,
    emoji: '🍖',
    pourcent: 77,
    remake: { video: '/maquette/gras.mp4', affiche: '/maquette/gras.jpg' },
    explications: [
      {
        auteur: '@chevalier_rillettes',
        votes: 298,
        texte:
          "Dans Kaamelott, Karadoc défend le gras comme d'autres défendent un royaume. C'est le seul personnage de la série qui a un vrai projet.",
      },
      {
        auteur: '@dr_saindoux',
        votes: 251,
        texte:
          'Seule phrase qui a jamais réconcilié un cardiologue et un charcutier. Enfin, surtout le charcutier.',
      },
      {
        auteur: '@papa_barbecue',
        votes: 120,
        texte: 'Ma réponse à chaque question posée devant un barbecue.',
      },
    ],
  },
  {
    id: 'lubellule',
    titre: '8 morts, 6 blessés... ma lubellule',
    url: 'https://www.youtube.com/shorts/XCBQZ3xdDu0',
    mediaType: 'youtube',
    vertical: true,
    emoji: '🤣',
    pourcent: 27,
    explications: [
      {
        auteur: '@jt_de_20h12',
        votes: 219,
        texte: 'Ça commence comme le journal de 20 h et ça finit avec un insecte.',
      },
      {
        auteur: '@riz_blanc',
        votes: 211,
        texte:
          "Se dit quand quelqu'un raconte un truc super grave et que toi, t'as décroché dès la première phrase.",
      },
      {
        auteur: '@kevindu92',
        votes: 54,
        texte: 'On dit libellule. Mais plus personne ne dira jamais libellule.',
      },
    ],
  },
  {
    id: 'mischa',
    titre: 'Mischa x Bamby',
    url: 'https://www.tiktok.com/@papadasnasser/video/7681784349439560993',
    mediaType: 'tiktok',
    vertical: true,
    emoji: '🎤',
    pourcent: 42,
    explications: [
      {
        auteur: '@dj_vin_dhonneur',
        votes: 187,
        texte: 'La parodie IA qui surfe sur le buzz du feat Mischa x Bamby.',
      },
      {
        auteur: '@rerB_survivor',
        votes: 181,
        texte: "Un feat tellement attendu que même l'ordinateur a voulu poser un couplet.",
      },
      {
        auteur: '@tonton_graal',
        votes: 66,
        texte:
          "J'ai cru que c'était le vrai. Je l'ai fait écouter à mes collègues. Je télétravaille.",
      },
    ],
  },
]

/**
 * Miniature basse résolution : agrandie sans lissage, elle fait le décor
 * pixelisé. TikTok n'en donne pas de durable (ses liens d'images expirent).
 */
export function miniature({ url, mediaType }: RefMaquette): string | null {
  const id = mediaType === 'youtube' ? extractYoutubeId(url) : null
  return id ? `https://i.ytimg.com/vi/${id}/default.jpg` : null
}
