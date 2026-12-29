'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useRef, useState } from 'react'
import { Play, Volume2, VolumeX } from 'lucide-react'
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { commanderSon, type MediaElement } from '@/lib/utils/playerSound'
import { lienYoutube, miniature, type RefMaquette } from '@/lib/maquette/refs'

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

type EcranProps = { refJeu: RefMaquette; muet: boolean; onMuet: (muet: boolean) => void }

/**
 * La vraie vidéo, dans une télé posée sur un décor pixelisé tiré de sa propre
 * miniature : chaque ref a son ambiance sans qu'on génère quoi que ce soit.
 */
export function EcranVideo({ refJeu, muet, onMuet }: EcranProps) {
  const lecteur = useRef<MediaElement | null>(null)
  const [pause, setPause] = useState(false)

  const basculerLecture = () => {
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

  return (
    <>
      <img
        src={miniature(refJeu.youtubeId)}
        alt=''
        className='absolute inset-0 h-full w-full scale-110 object-cover opacity-60 [image-rendering:pixelated]'
      />
      <div className='absolute inset-0 bg-[var(--fg)]/35' />

      <div className='absolute inset-x-3 top-[72px] rounded-2xl border-2 border-black bg-[var(--accent4)] p-2.5 shadow-[-5px_5px_0_var(--fg)]'>
        <div className='relative overflow-hidden rounded-lg border-2 border-black'>
          <VideoPlayer
            url={lienYoutube(refJeu.youtubeId)}
            mediaType='youtube'
            playing
            muted={muet}
            controls={false}
            playerRef={lecteur}
            className='pointer-events-none aspect-video max-w-none rounded-none shadow-none md:max-w-none lg:max-w-none xl:max-w-none 2xl:max-w-none'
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
        <div className='flex items-center justify-between pt-2'>
          <a
            href={lienYoutube(refJeu.youtubeId)}
            target='_blank'
            rel='noopener noreferrer'
            className='py-2 text-sm text-white underline underline-offset-4'
          >
            Voir sur YouTube
          </a>
          <button
            type='button'
            onClick={basculerSon}
            aria-label={muet ? 'Activer le son' : 'Couper le son'}
            className='flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-[var(--accent2)] text-[var(--fg)]'
          >
            {muet ? <VolumeX className='h-5 w-5' /> : <Volume2 className='h-5 w-5' />}
          </button>
        </div>
      </div>
    </>
  )
}
