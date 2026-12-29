/** Contenu de la maquette. Les pseudos, explications, votes et pourcentages sont inventés. */

export type Explication = { auteur: string; votes: number; texte: string }

export type RefMaquette = {
  id: string
  titre: string
  youtubeId: string
  /** Part des joueurs qui ont la ref. */
  pourcent: number
  /** Remake PS2 : seule la ref la plus jouée de la semaine en gagne un. */
  remake?: { video: string; affiche: string }
  explications: [Explication, Explication, Explication]
}

export const REFS_MAQUETTE: RefMaquette[] = [
  {
    id: 'gros',
    titre: 'On en a gros !',
    youtubeId: '5EH-YmALef4',
    pourcent: 71,
    explications: [
      {
        auteur: '@tonton_graal',
        votes: 212,
        texte:
          "Dans Kaamelott, deux chevaliers viennent se plaindre à leur roi. Une seule phrase, zéro argument. Depuis, c'est comme ça qu'on négocie en France.",
      },
      {
        auteur: '@prof_de_meme',
        votes: 187,
        texte:
          "Unité de mesure du ras-le-bol. En dessous, t'en as marre. Au-dessus, tu bloques un rond-point.",
      },
      { auteur: '@kevindu92', votes: 41, texte: 'En gros, ils en ont gros.' },
    ],
  },
  {
    id: 'allo',
    titre: 'Nan mais allô quoi',
    youtubeId: 'qLtrh4NNJ8M',
    pourcent: 83,
    explications: [
      {
        auteur: '@archive_tnt',
        votes: 305,
        texte:
          "2013, télé-réalité. Une candidate apprend qu'une fille peut ne pas avoir de shampoing. Elle ne s'en est jamais remise, nous non plus.",
      },
      {
        auteur: '@forfait_bloque',
        votes: 264,
        texte:
          'Appel passé sans téléphone, sans réseau et sans personne au bout. Un exploit technique jamais reproduit.',
      },
      {
        auteur: '@mamandekevin',
        votes: 98,
        texte: "C'est moi quand mon fils rentre des courses sans le pain.",
      },
    ],
  },
  {
    id: 'gras',
    titre: "Le gras, c'est la vie",
    youtubeId: 'U0TiDcSpnJI',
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
    id: 'carioca',
    titre: 'La Carioca',
    youtubeId: 'uevp2g4OV3s',
    pourcent: 46,
    explications: [
      {
        auteur: '@cinephile_du_bled',
        votes: 176,
        texte:
          "Dans La Cité de la peur, deux types censés gérer une affaire de meurtres lâchent tout pour danser. Personne n'a rien demandé, tout le monde connaît les pas.",
      },
      {
        auteur: '@dj_vin_dhonneur',
        votes: 159,
        texte:
          "Preuve scientifique que deux adultes en costume peuvent sauver n'importe quel mariage.",
      },
      {
        auteur: '@tata_sylvie',
        votes: 73,
        texte: "C'est quand ton oncle se lève et que tu sais que c'est trop tard.",
      },
    ],
  },
  {
    id: 'poteaux',
    titre: "L'épreuve des poteaux",
    youtubeId: 'oPYPuvTA2LQ',
    pourcent: 64,
    explications: [
      {
        auteur: '@riz_blanc',
        votes: 231,
        texte:
          'Koh-Lanta. Après des semaines à manger trois grains de riz, tu joues ta place en finale en restant debout sur un poteau. Le premier qui réfléchit tombe.',
      },
      {
        auteur: '@rh_en_pls',
        votes: 208,
        texte: "Un entretien d'embauche, mais en maillot de bain.",
      },
      {
        auteur: '@rerB_survivor',
        votes: 144,
        texte: 'Moi dans le RER à 8 h 12, sans barre pour me tenir.',
      },
    ],
  },
]

/** Miniature basse résolution : agrandie sans lissage, elle fait le décor pixelisé de chaque ref. */
export const miniature = (youtubeId: string) => `https://i.ytimg.com/vi/${youtubeId}/default.jpg`
export const lienYoutube = (youtubeId: string) => `https://www.youtube.com/watch?v=${youtubeId}`
