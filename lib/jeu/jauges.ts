/** `oui` sur `juges` personnes ont poussé l'aiguille. */
export type Jauge = { oui: number; juges: number }

/**
 * Deux aiguilles par réponse, et chaque joueur n'en bouge qu'une :
 * - « capté » par ceux qui n'avaient pas la ref (est-ce que ça explique ?) ;
 * - « zinzin » par ceux qui l'avaient (est-ce que c'est bien débile ?).
 */
export type Avis = { capte?: boolean; zinzin?: boolean }

export type Mouvement = { avant: number; apres: number; juges: number }

const taux = ({ oui, juges }: Jauge) => (juges === 0 ? 0 : Math.round((oui / juges) * 100))

function bouger(jauge: Jauge, avis: boolean | undefined): Mouvement {
  const avant = taux(jauge)
  if (avis === undefined) return { avant, apres: avant, juges: jauge.juges }
  const suite = { oui: jauge.oui + (avis ? 1 : 0), juges: jauge.juges + 1 }
  return { avant, apres: taux(suite), juges: suite.juges }
}

export const mesurer = (e: { capte: Jauge; zinzin: Jauge }, avis: Avis = {}) => ({
  capte: bouger(e.capte, avis.capte),
  zinzin: bouger(e.zinzin, avis.zinzin),
})

/** Le profil que dessinent les deux aiguilles, quand il est assez net pour en rire. */
export function profil(capte: number, zinzin: number): string | null {
  if (capte >= 60 && zinzin >= 60) return 'Chef-d’œuvre'
  if (capte < 45 && zinzin >= 60) return 'Génie incompris'
  if (capte >= 60 && zinzin < 45) return 'Prof de français'
  if (capte < 45 && zinzin < 45) return 'On t’aime quand même'
  return null
}
