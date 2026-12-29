import Image from 'next/image'
import { LoginFormContent } from '@/components/login-form-content'
import { safeNextPath } from '@/lib/utils/safeNextPath'

type Props = {
  searchParams: Promise<{ next?: string }>
}

export default async function LoginPage({ searchParams }: Props) {
  // Assaini ici, à l'entrée : tout ce qui suit (OAuth, OTP) le reçoit propre.
  const next = safeNextPath((await searchParams).next)

  return (
    <main className='bg-background min-h-screen flex items-center justify-center px-4'>
      <div className='w-full max-w-sm flex flex-col gap-6'>
        <div className='flex flex-col items-center gap-3 text-center'>
          <div
            className='
            flex items-center justify-center
            w-[112px] h-[60px]
            bg-white border-2 border-fg
            rounded-lg
            shadow-badge-sm
          '
          >
            <Image
              src='/logo.svg'
              alt='Ref de Zinzin'
              width={69}
              height={69}
              className='rounded-xl'
              priority
            />
          </div>
          <h1 className='sr-only'>Connexion</h1>
          <p className='text-fg/70 text-sm font-supplymono text-balance'>
            Connecte-toi avec Google, ou reçois un code par e-mail.
          </p>
        </div>
        <LoginFormContent next={next} />
      </div>
    </main>
  )
}
