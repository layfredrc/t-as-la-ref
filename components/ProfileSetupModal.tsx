import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { toast } from 'sonner'
import { Field, FieldLabel } from './ui/field'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { userProfileKey } from '@/queryOptions/getUserProfile'

const EXTENSION_PAR_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

export default function ProfileSetupModal({ onComplete }: { onComplete: () => void }) {
  const [username, setUsername] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('/default-avatar.png')

  const supabase = createClient()

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Seuls les fichiers image sont autorisés.')
      return
    }

    // Nom de fichier neutre, extension déduite du type MIME : le nom d'origine
    // (espaces, accents, ou pas d'extension du tout) n'entre pas dans le chemin.
    const extension = EXTENSION_PAR_TYPE[file.type] ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`
    const { data, error } = await supabase.storage
      .from('user_profile_picture')
      .upload(fileName, file)

    if (error || !data?.path) {
      toast.error("L'envoi de la photo a échoué. Réessaie.")
      return
    }

    const { data: publicUrl } = supabase.storage
      .from('user_profile_picture')
      .getPublicUrl(data.path)
    setAvatarUrl(publicUrl.publicUrl)
  }

  const isValidUsername = (value: string) => /^[a-zA-Z0-9_]{2,20}$/.test(value)

  const queryClient = useQueryClient()

  const updateUserMutation = useMutation({
    mutationFn: async () => {
      if (!isValidUsername(username)) {
        throw new Error(
          "Nom d'utilisateur invalide. Lettres, chiffres et _ uniquement, 2-20 caractères.",
        )
      }

      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('username', username)
        .maybeSingle()

      if (existingUser) {
        throw new Error('Ce nom d’utilisateur est déjà pris.')
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Utilisateur introuvable.')

      const { error } = await supabase
        .from('users')
        .update({
          username,
          ...(avatarUrl !== '/default-avatar.png' && { profile_picture: avatarUrl }),
        })
        .eq('id', user.id)

      if (error) {
        throw new Error('Erreur de mise à jour du profil.')
      }

      return true
    },
    onSuccess: async () => {
      toast.info('Profil complété !')
      await queryClient.invalidateQueries({ queryKey: userProfileKey })
      onComplete()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleSubmit = async () => {
    updateUserMutation.mutate()
  }

  return (
    <Dialog open>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Complète ton profil</DialogTitle>
        </DialogHeader>

        {/* Ligne avatar + bouton */}
        <div className='flex items-center gap-4 mb-6'>
          <Avatar className='h-24 w-24 rounded-full'>
            <AvatarImage src={avatarUrl} alt={username} className='object-cover object-center' />
            <AvatarFallback className='rounded-lg'>REF</AvatarFallback>
          </Avatar>
          <div>
            <label className='cursor-pointer rounded-md text-sm font-medium text-primary underline underline-offset-4 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-ring'>
              Modifier la photo
              <Input
                type='file'
                id='picture'
                accept='image/*'
                className='sr-only'
                onChange={handleUpload}
              />
            </label>
          </div>
        </div>

        {/* Input username */}
        <Field className='flex flex-col gap-3'>
          <FieldLabel htmlFor='username'>Nom d&apos;utilisateur</FieldLabel>
          <Input
            id='username'
            placeholder="Nom d'utilisateur"
            value={username}
            autoComplete='username'
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={username.length > 0 && !isValidUsername(username)}
            aria-describedby='username-hint'
          />
          <p
            id='username-hint'
            className={cn(
              'text-sm',
              username.length > 0 && !isValidUsername(username)
                ? 'text-destructive'
                : 'text-muted-foreground',
            )}
          >
            Lettres, chiffres et _ uniquement, entre 2 et 20 caractères.
          </p>
          <Button onClick={handleSubmit} disabled={!username || updateUserMutation.isPending}>
            {updateUserMutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </Field>
      </DialogContent>
    </Dialog>
  )
}
