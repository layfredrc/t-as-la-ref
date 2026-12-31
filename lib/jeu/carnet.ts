import { createClient } from '@/utils/supabase/client'
import type { Avis } from './jauges'
import type { Jugement, Reponse, Statut } from './types'

/**
 * Le carnet du joueur, dans son navigateur.
 *
 * Tout ce qu'il fait y est d'abord noté, puis envoyé. Sans compte, ça y reste
 * jusqu'à la connexion ; avec un compte, une coupure réseau ne perd rien.
 */
type Carnet = {
  reponses: Record<string, { statut: Statut; jugements: Jugement[] }>
  explications: Record<string, string>
}

const CLE = 'refdezinzin:carnet'
/** 8 caractères par ref : 200 refs tiennent sous 2 Ko. */
const VUES_MAX = 200

function lire(): Carnet {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) ?? '{}') as Partial<Carnet>
    return { reponses: brut.reponses ?? {}, explications: brut.explications ?? {} }
  } catch {
    return { reponses: {}, explications: {} }
  }
}

function ecrire(carnet: Carnet): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(carnet))
  } catch {
    // Stockage refusé (navigation privée) : la partie se joue, sans mémoire.
  }
}

/** Le serveur tire la partie avant que la page n'existe : il lui faut un cookie. */
function noterVue(refId: string): void {
  const debut = refId.slice(0, 8)
  const vues = (document.cookie.match(/(?:^|; )refs_vues=([^;]*)/)?.[1] ?? '')
    .split('.')
    .filter((v) => v && v !== debut)
  const suite = [...vues, debut].slice(-VUES_MAX).join('.')
  document.cookie = `refs_vues=${suite}; path=/; max-age=31536000; samesite=lax`
}

const oublierVues = () => {
  document.cookie = 'refs_vues=; path=/; max-age=0; samesite=lax'
}

export function noterReponse(refId: string, statut: Statut, jugements: Jugement[]): void {
  const carnet = lire()
  // Seule la première réponse compte, ici comme en base.
  carnet.reponses[refId] ??= { statut, jugements }
  ecrire(carnet)
  noterVue(refId)
}

export function noterExplication(refId: string, texte: string): void {
  const carnet = lire()
  carnet.explications[refId] = texte
  ecrire(carnet)
}

/** Ce qui attend encore d'être envoyé, pour réafficher l'état des refs. */
export function lireCarnet(): {
  reponses: Record<string, Reponse>
  explications: Record<string, string>
} {
  const { reponses, explications } = lire()
  return {
    explications,
    reponses: Object.fromEntries(
      Object.entries(reponses).map(([id, { statut, jugements }]) => [
        id,
        { statut, avis: enAvis(statut, jugements) },
      ]),
    ),
  }
}

export function enAvis(statut: Statut, jugements: Jugement[]): Record<string, Avis> {
  const axe = statut === 'avait' ? 'zinzin' : 'capte'
  return Object.fromEntries(jugements.map(({ id, oui }) => [id, { [axe]: oui }]))
}

export type Bilan = {
  /** Explications refusées pour de bon, par ref. */
  refusees: { refId: string; raison: string }[]
  /** Faux si quelque chose reste à envoyer. */
  complet: boolean
}

let enCours: Promise<Bilan> = Promise.resolve({ refusees: [], complet: true })

/** Envoie le carnet sur le compte connecté. Les appels se suivent, jamais en parallèle. */
export function envoyerCarnet(): Promise<Bilan> {
  enCours = enCours.then(envoyer, envoyer)
  return enCours
}

async function envoyer(): Promise<Bilan> {
  const supabase = createClient()
  const bilan: Bilan = { refusees: [], complet: true }
  const { reponses, explications } = lire()

  /** Une règle du jeu (P0001) ou une donnée illisible : réessayer ne changera rien. */
  const definitive = (code: string) => code === 'P0001' || code.startsWith('22')

  for (const [refId, texte] of Object.entries(explications)) {
    const { error } = await supabase.rpc('jeu_expliquer', { p_ref: refId, p_texte: texte })
    if (error && (!definitive(error.code) || error.message === 'non_connecte')) {
      bilan.complet = false
      continue
    }
    if (error) bilan.refusees.push({ refId, raison: error.message })
    const carnet = lire()
    // Réécrite pendant l'envoi : la nouvelle version partira au prochain.
    if (carnet.explications[refId] === texte) delete carnet.explications[refId]
    ecrire(carnet)
  }

  for (const [refId, { statut, jugements }] of Object.entries(reponses)) {
    const { error } = await supabase.rpc('jeu_repondre', {
      p_ref: refId,
      p_statut: statut,
      p_jugements: jugements,
    })
    if (error && (!definitive(error.code) || error.message === 'non_connecte')) {
      bilan.complet = false
      continue
    }
    const carnet = lire()
    delete carnet.reponses[refId]
    ecrire(carnet)
  }

  if (bilan.complet) oublierVues()
  return bilan
}
