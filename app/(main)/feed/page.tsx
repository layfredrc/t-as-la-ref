import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import { Jeu } from '@/components/jeu/Jeu'
import { lireVues, tirerPartie } from '@/lib/jeu/partie'
import { REFS_PAR_PARTIE } from '@/lib/jeu/regles'

type Props = { searchParams: Promise<{ defi?: string | string[]; score?: string | string[] }> }

const seul = (valeur?: string | string[]) => (Array.isArray(valeur) ? valeur[0] : valeur)

/** La feed est le jeu : une partie de six refs, tirée ici pour partir avec le HTML. */
export default async function FeedPage({ searchParams }: Props) {
  const params = await searchParams
  const defi = seul(params.defi)?.split(',').filter(Boolean).slice(0, REFS_PAR_PARTIE)
  const score = Number.parseInt(seul(params.score) ?? '', 10)
  const aBattre = defi && score >= 0 && score <= REFS_PAR_PARTIE ? score : null

  const [supabase, boite] = await Promise.all([createClient(), cookies()])
  const [refs, session] = await Promise.all([
    tirerPartie(supabase, { vues: lireVues(boite.get('refs_vues')?.value), defi }),
    supabase.auth.getUser(),
  ])
  const chemin = defi?.length
    ? `/feed?${new URLSearchParams({ defi: defi.join(','), ...(aBattre !== null && { score: String(aBattre) }) })}`
    : '/feed'

  return <Jeu refs={refs} connecte={session.data.user !== null} chemin={chemin} aBattre={aBattre} />
}
