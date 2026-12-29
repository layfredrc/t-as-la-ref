'use client'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { signInWithGoogle } from '@/app/action'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { InputOTPForm } from './InputOTPForm'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

type LoginFormContentProps = React.ComponentProps<'div'> & {
  next?: string
}

export function LoginFormContent({ className, next, ...props }: LoginFormContentProps) {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState<'EMAIL' | 'OTP_SENT'>('EMAIL')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)

  const supabase = createClient()

  const handleSendOtp = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    // Le lien magique de l'e-mail revient avec un `code` PKCE : seul
    // /auth/callback sait l'échanger contre une session. Il pointait sur
    // /auth/otp, qui l'ignorait — cliquer le lien ne connectait personne.
    const redirectTo = `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectTo,
      },
    })
    setLoading(false)
    if (error) {
      setError(
        error.status === 429
          ? 'Trop de demandes d’un coup. Attends une minute et réessaie.'
          : 'Le code n’est pas parti. Vérifie ton adresse et réessaie.',
      )
    } else {
      setStep('OTP_SENT')
      toast.info('Code envoyé, regarde tes mails.')
      setCooldown(60)
      const interval = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      {/* Deux formulaires : dans un seul, « Entrée » depuis le champ e-mail
          déclenchait le premier bouton submit, donc Google. */}
      <form action={signInWithGoogle}>
        {next && <input type='hidden' name='next' value={next} />}
        <Field>
          <Button variant='outline' type='submit'>
            <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>
              <path
                d='M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z'
                fill='currentColor'
              />
            </svg>
            Continuer avec Google
          </Button>
        </Field>
      </form>

      <form onSubmit={handleSendOtp}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor='email'>E-mail</FieldLabel>
            <Input
              id='email'
              type='email'
              name='email'
              placeholder='toi@exemple.fr'
              autoComplete='email'
              required
              value={email}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'email-error' : undefined}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FieldError id='email-error'>{error}</FieldError>
          </Field>
          <Field>
            <Button type='submit' disabled={loading || cooldown > 0}>
              {loading ? (
                'Envoi…'
              ) : cooldown > 0 ? (
                <div className='flex items-center gap-2'>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  Renvoyer dans {cooldown}s
                </div>
              ) : (
                'Recevoir un code'
              )}
            </Button>
          </Field>
        </FieldGroup>
      </form>

      {step === 'OTP_SENT' && (
        <div>
          <InputOTPForm email={email} next={next} />
        </div>
      )}
    </div>
  )
}
