'use client'
/* eslint-disable @next/next/no-img-element -- miniatures YouTube de 120 px, agrandies exprès */

import { useState, type ReactNode } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Keyboard, Mousewheel } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'
import 'swiper/css'
import { cn } from '@/lib/utils'
import type { RefFeed, Reponse } from '@/lib/maquette/boucle'
import { miniature } from '@/lib/maquette/refs'
import { BoutonJeu } from '../BoutonJeu'
import { EcranVideo } from '../Ecran'

type FeedJeuProps = {
  refs: RefFeed[]
  reponses: Partial<Record<string, Reponse>>
  index: number
  /** Faux quand un autre écran couvre la feed : le son ne doit pas continuer dessous. */
  enLecture: boolean
  reponsesOuvertes: boolean
  muet: boolean
  onMuet: (muet: boolean) => void
  onIndex: (index: number) => void
  onRepondre: (possede: boolean) => void
  onRevoir: () => void
  onDefi: () => void
  onRejouer: () => void
  revelation: (suivante: () => void) => ReactNode
}

/**
 * La feed est le jeu. Les réglages de Swiper sont ceux de `components/ref/Feed.tsx`,
 * où chacun est expliqué : ne pas les changer ici sans les changer là-bas.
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
  onDefi,
  onRejouer,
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
              <EcranVideo refJeu={r} muet={muet} onMuet={onMuet} inviteSon='Mets le son' />
            ) : (
              <img
                src={miniature(r) ?? '/maquette/teles.jpg'}
                alt=''
                className='absolute inset-0 h-full w-full scale-110 object-cover opacity-60 [image-rendering:pixelated]'
              />
            )}
            {/* Le dégradé laisse passer les taps vers la vidéo, seuls les boutons répondent. */}
            <div
              inert={reponsesOuvertes}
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
        <SwiperSlide className='overflow-hidden'>
          <Fin
            refs={refs}
            reponses={reponses}
            onAller={(i) => swiper?.slideTo(i)}
            onDefi={onDefi}
            onRejouer={onRejouer}
          />
        </SwiperSlide>
      </Swiper>
      {revelation(() => swiper?.slideNext())}
    </>
  )
}

type QuestionProps = {
  refJeu: RefFeed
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
          {refJeu.parToi ? 'Ta ref' : reponse?.statut}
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

type FinProps = {
  refs: RefFeed[]
  reponses: Partial<Record<string, Reponse>>
  onAller: (index: number) => void
  onDefi: () => void
  onRejouer: () => void
}

/** Le bout de la feed : tant que le stock est petit, la suite vient du joueur. */
function Fin({ refs, reponses, onAller, onDefi, onRejouer }: FinProps) {
  const passees = refs.filter((r) => !reponses[r.id] && !r.parToi).length
  return (
    <section className='flex h-full flex-col gap-4 bg-[var(--accent5)] px-5 pb-7 pt-20'>
      <h2 className='font-rader text-[46px] font-bold uppercase italic leading-[0.92]'>
        T’as fait le tour
      </h2>
      <p>
        {passees > 0
          ? `${passees > 1 ? `T’as esquivé ${passees} refs` : 'T’as esquivé une ref'}. Touche une vignette pour y retourner.`
          : 'Zéro ref esquivée. La suite, c’est toi qui la ramènes.'}
      </p>
      <ul className='grid min-h-0 grid-cols-4 gap-2.5'>
        {refs.map((r, i) => {
          const image = miniature(r)
          const statut = r.parToi ? 'Ta ref' : (reponses[r.id]?.statut ?? 'Esquivée')
          return (
            <li key={r.id}>
              <button
                type='button'
                onClick={() => onAller(i)}
                aria-label={`${r.titre}, ${statut}`}
                className='flex w-full cursor-pointer flex-col gap-1 text-left text-sm font-bold leading-tight'
              >
                <span
                  className={cn(
                    'grid aspect-square w-full place-items-center overflow-hidden rounded-lg border-2 border-black bg-[var(--accent4)] text-[34px] leading-none',
                    statut === 'Esquivée' && 'grayscale',
                  )}
                >
                  {image ? (
                    <img
                      src={image}
                      alt=''
                      className='h-full w-full object-cover [image-rendering:pixelated]'
                    />
                  ) : (
                    r.emoji
                  )}
                </span>
                {statut}
              </button>
            </li>
          )
        })}
      </ul>
      <div className='mt-auto flex shrink-0 flex-col gap-3.5'>
        <BoutonJeu className='min-h-[76px] bg-[var(--accent2)] text-[26px]' onClick={onDefi}>
          Ramène la tienne
        </BoutonJeu>
        <BoutonJeu className='bg-white' onClick={onRejouer}>
          Rejouer
        </BoutonJeu>
        <p className='text-sm'>Maquette : pseudos, explications, votes et aura sont inventés.</p>
      </div>
    </section>
  )
}
