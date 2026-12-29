import Link from 'next/link'

export default function AuthErrorPage() {
  return (
    <main className='flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center'>
      <h1 className='text-4xl'>Ça a pas pris</h1>
      <p className='font-supplymono text-sm text-fg/70'>
        La connexion a échoué ou le lien a expiré. Réessaie.
      </p>
      <Link href='/login' className='cta-btn cta-btn--primary'>
        Retour à la connexion
      </Link>
    </main>
  )
}
