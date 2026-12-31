'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useState, type ReactNode } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Keyboard, Mousewheel } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'
import 'swiper/css'
import { LIBELLES } from '@/lib/jeu/regles'
import { miniature } from '@/lib/jeu/media'
import type { RefJeu, Reponse } from '@/lib/jeu/types'
import { BoutonJeu } from './BoutonJeu'
import { EcranVideo } from './Ecran'

type FeedJeuProps = {
  refs: RefJeu[]
  reponses: Record<string, Reponse>
  index: number
  /** Faux quand un autre écran couvre la feed : le son ne doit pas continuer dessous. */
  enLecture: boolean
  reponsesOuvertes: boolean
  muet: boolean
  onMuet: (muet: boolean) => void
  onIndex: (index: number) => void
  onRepondre: (possede: boolean) => void
  onRevoir: () => void
  /** Dernier écran de la partie ; `aller` ramène à une ref. */
  fin: (aller: (index: number) => void) => ReactNode
  /** Posée par-dessus la feed ; `suivante` fait défiler. */
  revelation: (suivante: () => void) => ReactNode
}

/**
 * La feed est le jeu. Chaque réglage de Swiper ci-dessous corrige un geste qui
 * se perdait sur un vrai téléphone (voir « Feed mobile » dans CLAUDE.md) :
 * - `touch-action: none` en style inline, pour gagner sur la feuille de Swiper ;
 * - `focusableElements` sans `button`, sinon un tap tue les swipes suivants ;
 * - `longSwipes*` et `threshold`, parce que ceux par défaut sont d'un carrousel ;
 * - `watchOverflow` coupé, sinon une mesure trop tôt verrouille tout.
 */
export function FeedJeu({
  refs,
  reponses,
  index,
  enLecture,
  reponsesOuvertes,
  muet,
  onMuet,
  onIndex,
  onRepondre,
  onRevoir,
  fin,
  revelation,
}: FeedJeuProps) {
  const [swiper, setSwiper] = useState<SwiperType | null>(null)

  return (
    <>
      <Swiper
        direction='vertical'
        slidesPerView={1}
        mousewheel
        keyboard={{ enabled: true }}
        touchStartPreventDefault={false}
        style={{ touchAction: 'none' }}
        focusableElements='input, select, option, textarea, video, label'
        watchOverflow={false}
        longSwipesRatio={0.15}
        longSwipesMs={200}
        threshold={5}
        modules={[Mousewheel, Keyboard]}
        speed={260}
        className='h-full'
        onSwiper={setSwiper}
        onSlideChange={(s) => onIndex(s.activeIndex)}
      >
        {refs.map((r, i) => (
          <SwiperSlide key={r.id} className='relative overflow-hidden'>
            {i === index && enLecture ? (
              <EcranVideo
                refJeu={r}
                muet={muet}
                onMuet={onMuet}
                inviteSon='Mets le son'
                progression
              />
            ) : (
              <img
                src={miniature(r) ?? '/maquette/teles.jpg'}
                alt=''
                className='absolute inset-0 h-full w-full scale-110 object-cover opacity-60 [image-rendering:pixelated]'
              />
            )}
            {/* Le dégradé laisse passer les taps vers la vidéo, seuls les boutons répondent. */}
            <div
              inert={reponsesOuvertes || i !== index}
              className='pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 bg-gradient-to-t from-[var(--fg)] from-45% to-transparent px-5 pb-7 pt-24 text-white [&_button]:pointer-events-auto'
            >
              <Question
                refJeu={r}
                reponse={reponses[r.id]}
                premiere={i === 0}
                onRepondre={onRepondre}
                onRevoir={onRevoir}
              />
            </div>
          </SwiperSlide>
        ))}
        <SwiperSlide className='overflow-hidden'>{fin((i) => swiper?.slideTo(i))}</SwiperSlide>
      </Swiper>
      {revelation(() => swiper?.slideNext())}
    </>
  )
}

type QuestionProps = {
  refJeu: RefJeu
  reponse?: Reponse
  premiere: boolean
  onRepondre: (possede: boolean) => void
  onRevoir: () => void
}

function Question({ refJeu, reponse, premiere, onRepondre, onRevoir }: QuestionProps) {
  const titre = (
    <h2 className='line-clamp-3 break-words font-rader text-[42px] font-bold uppercase italic leading-[0.95] [text-shadow:-3px_3px_0_var(--fg)]'>
      {refJeu.titre}
    </h2>
  )

  if (reponse || refJeu.parToi)
    return (
      <>
        <span className='w-fit rounded-full border-2 border-black bg-[var(--accent2)] px-3 py-1 font-supplymono text-sm font-bold text-[var(--fg)]'>
          {refJeu.parToi ? 'Ta ref' : reponse && LIBELLES[reponse.statut]}
        </span>
        {titre}
        <BoutonJeu className='bg-white' onClick={onRevoir}>
          {refJeu.parToi ? 'Voir qui capte' : 'Revoir les réponses'}
        </BoutonJeu>
      </>
    )

  return (
    <>
      {titre}
      <p className='-mb-1 font-bold'>
        T’as la ref&nbsp;?
        {premiere && <span className='font-normal'> Réponds, ou swipe pour passer.</span>}
      </p>
      <div className='grid grid-cols-2 gap-3.5'>
        <BoutonJeu
          className='min-h-[76px] bg-[var(--accent1)] text-[23px]'
          onClick={() => onRepondre(false)}
        >
          J’ai pas
          <br />
          la ref
        </BoutonJeu>
        <BoutonJeu
          className='min-h-[76px] bg-[var(--accent5)] text-[23px]'
          onClick={() => onRepondre(true)}
        >
          J’ai
          <br />
          la ref
        </BoutonJeu>
      </div>
    </>
  )
}
