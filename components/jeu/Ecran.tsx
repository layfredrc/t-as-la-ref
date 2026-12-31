'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useRef, useState, type MouseEvent } from 'react'
import { Play, Volume2, VolumeX } from 'lucide-react'
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { commanderSon, type MediaElement } from '@/lib/utils/playerSound'
import { cn } from '@/lib/utils'
import { miniature } from '@/lib/jeu/media'
import { mediaTypeLabels, type MediaType } from '@/lib/utils/detectMediaType'
import { VideoProgress } from '@/components/ref/VideoProgress'

/** Boucle 3D plein cadre. Avec « réduire les animations », seule l'affiche reste. */
export function Boucle({ video, affiche }: { video: string; affiche: string }) {
  const reduit = useReducedMotion()
  if (reduit)
    return <img src={affiche} alt='' className='absolute inset-0 h-full w-full object-cover' />
  return (
    <video
      src={video}
      poster={affiche}
      autoPlay
      muted
      loop
      playsInline
      aria-hidden
      className='absolute inset-0 h-full w-full object-cover'
    />
  )
}

type EcranProps = {
  refJeu: { url: string; mediaType: MediaType; vertical: boolean }
  muet: boolean
  onMuet: (muet: boolean) => void
  /** Affiché dans le bouton tant que le son est coupé. */
  inviteSon?: string
  /** Barre de progression au ras du bord : le lecteur n'a plus ses contrôles natifs. */
  progression?: boolean
}

/**
 * La vraie vidéo : plein écran si elle est verticale, sinon dans une télé posée
 * sur un décor pixelisé tiré de sa propre miniature. Rien à générer par ref.
 */
export function EcranVideo({ refJeu, muet, onMuet, inviteSon, progression }: EcranProps) {
  const lecteur = useRef<MediaElement | null>(null)
  const [pause, setPause] = useState(false)

  const basculerLecture = (event: MouseEvent<HTMLButtonElement>) => {
    // Un swipe finit aussi par un `click`, que Swiper neutralise : il ne met pas en pause.
    if (event.defaultPrevented) return
    const media = lecteur.current
    if (!media) return
    if (media.paused) {
      setPause(false)
      void media.play().catch(() => setPause(true))
    } else {
      media.pause()
      setPause(true)
    }
  }

  // L'ordre part du clic lui-même : c'est là que le navigateur autorise le son.
  const basculerSon = () => {
    commanderSon(lecteur.current, !muet)
    onMuet(!muet)
  }

  const decor = miniature(refJeu)
  const plateforme = mediaTypeLabels[refJeu.mediaType].label
  const { vertical } = refJeu

  const lien = (
    <a
      href={refJeu.url}
      target='_blank'
      rel='noopener noreferrer'
      className={cn(
        'py-2 text-sm text-white underline underline-offset-4',
        vertical && 'rounded-full bg-[var(--fg)]/70 px-3',
      )}
    >
      Voir sur {plateforme}
    </a>
  )
  const boutonSon = (
    <button
      type='button'
      onClick={basculerSon}
      aria-label={muet ? 'Activer le son' : 'Couper le son'}
      className={cn(
        'flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-black bg-[var(--accent2)] text-[var(--fg)]',
        muet && inviteSon && 'px-3.5 text-[15px] font-bold',
      )}
    >
      {muet && inviteSon}
      {muet ? <VolumeX className='h-5 w-5' /> : <Volume2 className='h-5 w-5' />}
    </button>
  )

  return (
    <>
      <img
        src={decor ?? '/maquette/teles.jpg'}
        alt=''
        className='absolute inset-0 h-full w-full scale-110 object-cover opacity-60 [image-rendering:pixelated]'
      />
      <div className='absolute inset-0 bg-[var(--fg)]/35' />

      <div
        className={cn(
          'absolute',
          vertical
            ? 'inset-x-0 top-0'
            : 'inset-x-3 top-[72px] rounded-2xl border-2 border-black bg-[var(--accent4)] p-2.5 shadow-[-5px_5px_0_var(--fg)]',
        )}
      >
        <div
          className={cn(
            'relative overflow-hidden',
            !vertical && 'rounded-lg border-2 border-black',
          )}
        >
          <VideoPlayer
            url={refJeu.url}
            mediaType={refJeu.mediaType}
            playing
            muted={muet}
            controls={false}
            playerRef={lecteur}
            className={cn(
              'pointer-events-none max-w-none rounded-none shadow-none md:max-w-none lg:max-w-none xl:max-w-none 2xl:max-w-none',
              !vertical && 'aspect-video',
            )}
          />
          <button
            type='button'
            onClick={basculerLecture}
            aria-label={pause ? 'Lire la vidéo' : 'Mettre la vidéo en pause'}
            className='absolute inset-0 z-10 flex cursor-pointer items-center justify-center'
          >
            {pause && <Play className='h-14 w-14 fill-white text-white' aria-hidden />}
          </button>
        </div>
        {!vertical && (
          <div className='flex items-center justify-between pt-2'>
            {lien}
            {boutonSon}
          </div>
        )}
      </div>

      {progression && <VideoProgress playerRef={lecteur} active />}

      {vertical && (
        <div className='absolute inset-x-4 top-[68px] z-10 flex items-center justify-between'>
          {lien}
          {boutonSon}
        </div>
      )}
    </>
  )
}
