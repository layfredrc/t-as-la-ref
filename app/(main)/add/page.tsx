import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { PageDefi } from '@/components/jeu/PageDefi'

export default async function AjouterPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    // Retour ici une fois connecté, pas sur le feed.
    redirect('/login?next=/add')
  }

  return <PageDefi />
}
