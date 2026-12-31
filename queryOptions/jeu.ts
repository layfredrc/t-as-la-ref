import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/utils/supabase/client'
import { envoyerCarnet } from '@/lib/jeu/carnet'
import type { Passages, Verdict } from '@/lib/jeu/types'

export const passagesKey = ['jeu', 'passages'] as const
export const verdictKey = (refId: string) => ['jeu', 'verdict', refId] as const

/** La révélation d'une ref. Le serveur la refuse tant qu'on n'a pas répondu. */
export const useVerdict = (refId: string, connecte: boolean, ouvert: boolean) =>
  useQuery({
    queryKey: verdictKey(refId),
    enabled: ouvert,
    staleTime: 0,
    queryFn: async (): Promise<Verdict> => {
      // Ma réponse d'abord : c'est elle qui ouvre les scores.
      if (connecte) await envoyerCarnet()
      const { data, error } = await createClient().rpc('jeu_verdict', { p_ref: refId })
      if (error) throw error
      return data as Verdict
    },
  })

/** Ce que mes explications ont rapporté depuis la dernière fois que j'ai regardé. */
export const usePassages = (connecte: boolean, intervalle = 60_000) =>
  useQuery({
    queryKey: passagesKey,
    enabled: connecte,
    refetchInterval: intervalle,
    queryFn: async (): Promise<Passages> => {
      const { data, error } = await createClient().rpc('jeu_passages')
      if (error) throw error
      return data as Passages
    },
  })
