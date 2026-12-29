'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import './Hero.css'
import {
  GithubLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  PauseIcon,
  PlayIcon,
  XLogoIcon,
} from '@phosphor-icons/react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

gsap.registerPlugin(ScrollTrigger)

/**
 * Photos du diaporama. Recompressées (1600px max, ≈ 60 Ko chacune) : les
 * originaux pesaient jusqu'à 1,6 Mo, et l'un d'eux était un AVIF renommé en
 * .jpg que certains navigateurs n'affichaient pas.
 */
const HERO_IMAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20].map(
  (n) => `/images/home/hero-${String(n).padStart(2, '0')}.jpg`,
)

const SLIDE_MS = 500

/**
 * Tracés de public/logo.svg, dans l'ordre d'écriture : R, boucle jusqu'au « f »,
 * barre du « f ». En ligne et non via <img> : le CSS de la page n'atteint pas
 * l'intérieur d'une image, et Hero.css anime chaque trait.
 */
const LOGO_TRACES = [
  'M144.8 287.2C144.7 273.1 146.5 199.2 145.7 171.3C145.6 167.3 163.5 160.8 173.9 159.7C196.3 157.3 221.5 166.0 222.5 189.3C223.4 212.4 191.0 227.6 181.7 226.8C174.9 226.2 156.2 228.0 150.0 226.8',
  'M187.0 226.3C188.7 226.8 192.1 245.5 211.4 254.5C250.2 272.6 287.6 231.9 284.7 188.4C281.6 141.6 243.2 103.1 187.4 104.1C115.7 105.4 79.3 171.8 79.2 236.0C79.2 307.3 116.8 353.9 175.2 360.0C203.2 362.9 241.1 351.6 265.6 328.0C267.7 326.0 310.6 308.5 303.2 274.6C302.7 272.3 300.5 269.0 296.8 269.5C273.7 272.6 263.3 299.4 262.0 330.1C261.0 355.1 280.8 364.9 294.7 361.1C346.1 347.1 345.5 260.2 346.6 229.9C347.1 216.8 352.0 139.1 392.0 137.0C398.0 136.7 402.4 138.2 406.5 140.4',
  'M322.2 214.6C333.7 211.0 347.2 210.9 359.8 208.0C371.5 205.2 385.6 202.4 390.1 199.4',
]

export default function Hero() {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const holderRef = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  // Le visiteur peut figer le diaporama ; « réduire les animations » le fige
  // d'office, sans l'empêcher de le relancer à la main.
  const [paused, setPaused] = useState<boolean | null>(null)
  const isPaused = paused ?? reduced

  /**
   * Diaporama.
   *
   * L'intervalle est arrêté quand la section quitte l'écran, que l'onglet
   * passe en arrière-plan ou que le diaporama est en pause, et nettoyé au
   * démontage.
   *
   * Les images se chargent trois par trois en avance, pas toutes d'un coup :
   * 1,2 Mo partaient sinon en même temps que le premier affichage. Sur réseau
   * lent, la photo en place attend la suivante au lieu de clignoter.
   */
  useEffect(() => {
    const holder = holderRef.current
    if (!holder || isPaused) return

    let index = HERO_IMAGES.findIndex((src) => imgRef.current?.src.endsWith(src))
    if (index < 0) index = 0
    let timer: number | null = null
    let visible = false
    const loaded = new Map<number, HTMLImageElement>()

    const load = (i: number) => {
      const n = i % HERO_IMAGES.length
      let img = loaded.get(n)
      if (!img) {
        img = new Image()
        img.decoding = 'async'
        img.src = HERO_IMAGES[n]
        loaded.set(n, img)
      }
      return img
    }
    const loadAhead = () => [1, 2, 3].forEach((step) => load(index + step))
    const tick = () => {
      if (!load(index + 1).complete) return
      index = (index + 1) % HERO_IMAGES.length
      if (imgRef.current) imgRef.current.src = HERO_IMAGES[index]
      loadAhead()
    }
    const start = () => {
      if (timer !== null || !visible || document.hidden) return
      timer = window.setInterval(tick, SLIDE_MS)
    }
    const stop = () => {
      if (timer === null) return
      window.clearInterval(timer)
      timer = null
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) {
          loadAhead()
          start()
        } else {
          stop()
        }
      },
      { rootMargin: '50% 0px' },
    )
    observer.observe(holder)

    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [isPaused])

  // Entrée de l'image au scroll. Sous « réduire les animations », rien ne se
  // crée : l'image est déjà à sa place (voir Hero.css). Le contexte de
  // useGSAP tue le trigger au démontage.
  useGSAP(
    () => {
      const holder = holderRef.current
      if (!holder) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({
          // L'élément lui-même, pas le sélecteur : avec `scope`, un sélecteur
          // ne cherche que dans les descendants, et la section n'en fait pas
          // partie. Le trigger ne se créait pas, l'image restait garée hors
          // champ.
          trigger: holder,
          start: 'top bottom',
          end: 'top top',
          onUpdate: (self) => {
            const progress = self.progress
            gsap.set('.hero-img', {
              y: `${-110 + 110 * progress}%`,
              scale: 0.3 + 0.7 * progress,
              rotation: -15 + 15 * progress,
            })
            // Le bouton pause n'apparaît qu'une fois l'image arrivée :
            // avant, il flotterait seul au bas d'une section vide.
            gsap.set('.hero-img-toggle', { autoAlpha: progress > 0.9 ? 1 : 0 })
          },
        })
      })
      return () => mm.revert()
    },
    { scope: holderRef },
  )

  return (
    <div>
      <section className='hero'>
        <h1 className='hero-title' aria-label='Ref de Zinzin'>
          <span className='hero-header hero-header-1'>
            <svg
              className='hero-header-logo'
              viewBox='0 0 484 484'
              fill='none'
              stroke='currentColor'
              strokeWidth={21.3}
              strokeLinecap='round'
              strokeLinejoin='round'
              aria-hidden
            >
              {LOGO_TRACES.map((d) => (
                <path key={d} d={d} pathLength={1} />
              ))}
            </svg>
          </span>
          <span className='hero-header hero-header-2'>
            <span className='hero-header-de'>de</span>zinzin!!
          </span>
        </h1>

        <div className='hero-intro'>
          <p className='hero-lead'>
            La bibliothèque des références internet francophones, écrite par la communauté.
          </p>
        </div>

        <div className='hero-footer'>
          <div className='hero-footer-symbols flex flex-row gap-2 '>
            <a
              href='https://github.com/layfredrc'
              target='_blank'
              rel='noopener noreferrer'
              aria-label='GitHub'
            >
              <GithubLogoIcon size={32} />
            </a>
            <a
              href='https://x.com/layfredrc_'
              target='_blank'
              rel='noopener noreferrer'
              aria-label='X'
            >
              <XLogoIcon size={32} />
            </a>
            <a
              href='https://www.linkedin.com/in/frederic-lay/'
              target='_blank'
              rel='noopener noreferrer'
              aria-label='LinkedIn'
            >
              <LinkedinLogoIcon size={32} />
            </a>
            <a
              href='https://www.instagram.com/layfredrc_/'
              target='_blank'
              rel='noopener noreferrer'
              aria-label='Instagram'
            >
              <InstagramLogoIcon size={32} />
            </a>
          </div>
          <div className='hero-footer-scroll-down'>
            <a href='https://bento.me/layfredrc' target='_blank' rel='noopener noreferrer'>
              <p className='font-supplymono'>@layfredrc / 2025</p>
            </a>
          </div>
          <div className='hero-footer-tags '>
            <p className='font-supplymono'>SCROLL DOWN ↓</p>
          </div>
        </div>
      </section>

      <section className='hero-img-holder' ref={holderRef}>
        <div className='hero-img'>
          {/* eslint-disable-next-line @next/next/no-img-element -- la `src` change toutes les 500 ms, next/image n'apporte rien ici */}
          <img src={HERO_IMAGES[0]} alt='' ref={imgRef} decoding='async' loading='lazy' />
        </div>
        <button
          type='button'
          className='hero-img-toggle'
          onClick={() => setPaused(!isPaused)}
          aria-pressed={isPaused}
          aria-label={isPaused ? 'Relancer le diaporama' : 'Mettre le diaporama en pause'}
        >
          {isPaused ? <PlayIcon size={20} weight='fill' /> : <PauseIcon size={20} weight='fill' />}
        </button>
      </section>
    </div>
  )
}
