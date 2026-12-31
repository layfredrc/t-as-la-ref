'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Cadre } from './Cadre'
import { LancerDefi } from './LancerDefi'

/** L'ajout ouvert directement (`/add`), hors de la feed. */
export function PageDefi() {
  const router = useRouter()
  return (
    <Cadre>
      <LancerDefi
        onFermer={() => router.push('/feed')}
        onVoir={(slug, vu) => {
          if (vu) void createClient().rpc('jeu_marquer_vu', { p_jusqua: vu })
          router.push(`/ref/${slug}`)
        }}
      />
    </Cadre>
  )
}
