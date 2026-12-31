'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer'
import {
  EXEMPLE,
  PASSAGES,
  POURCENT_DEFI,
  RIVALE,
  explicationApres,
  lireLien,
  rang,
  type RefFeed,
} from '@/lib/maquette/boucle'
import type { Explication, Jauge } from '@/lib/maquette/refs'
import type { Mouvement } from '@/lib/maquette/jauges'
import { jouerBruit } from '@/lib/maquette/sons'
import { mediaTypeLabels } from '@/lib/utils/detectMediaType'
import { cn } from '@/lib/utils'
import { BoutonJeu } from '../BoutonJeu'
import { Carte } from '../CarteReponse'

type LancerDefiProps = {
  aura: number
  onAura: (gain: number) => void
  onFermer: () => void
  onLance: (nouvelle: RefFeed) => void
}

const CHAMP =
  'w-full rounded-[14px] border-2 border-black bg-white p-3.5 placeholder:text-[var(--fg)]/65 focus-visible:outline-3 focus-visible:outline-[var(--neon)]'

/** L'ajout en un seul écran : le lien, le titre, la première explication. */
export function LancerDefi({ aura, onAura, onFermer, onLance }: LancerDefiProps) {
  const [saisie, setSaisie] = useState('')
  const [titre, setTitre] = useState('')
  const [explication, setExplication] = useState('')
  const [lance, setLance] = useState(false)

  const lu = lireLien(saisie)
  const lien = lu && 'lien' in lu ? lu.lien : null
  const plateforme = lien && mediaTypeLabels[lien.mediaType]

  if (lance && lien)
    return (
      <DefiEnDirect
        titre={titre.trim()}
        explication={explication.trim()}
        aura={aura}
        onAura={onAura}
        onFini={(explications) =>
          onLance({
            ...lien,
            id: `toi-${Date.now()}`,
            titre: titre.trim(),
            emoji: '🫵',
            pourcent: POURCENT_DEFI,
            explications,
            parToi: true,
          })
        }
      />
    )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        jouerBruit('start')
        setLance(true)
      }}
      className='no-scrollbar absolute inset-0 z-40 flex flex-col gap-5 overflow-y-auto bg-[var(--bg)] px-5 pt-5 duration-300 animate-in slide-in-from-bottom-16 motion-reduce:animate-none'
    >
      <div className='flex items-start justify-between gap-3'>
        <h2 className='font-rader text-[46px] font-bold uppercase italic leading-[0.92]'>
          Ramène la tienne
        </h2>
        <button
          type='button'
          onClick={onFermer}
          aria-label='Fermer'
          className='-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full'
        >
          <X className='h-6 w-6' aria-hidden />
        </button>
      </div>

      <label className='flex flex-col gap-1.5 font-bold'>
        Le lien de la vidéo
        <input
          autoFocus
          inputMode='url'
          autoComplete='off'
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder='Colle un lien TikTok ou YouTube'
          className={cn(CHAMP, 'font-normal')}
        />
      </label>

      {!lu && (
        <button
          type='button'
          onClick={() => {
            setSaisie(EXEMPLE.url)
            setTitre(EXEMPLE.titre)
          }}
          className='-mt-3 min-h-11 w-fit cursor-pointer text-left underline underline-offset-4'
        >
          Pas de lien sous la main ? Essaie avec «&nbsp;{EXEMPLE.titre}&nbsp;»
        </button>
      )}

      {lu && 'erreur' in lu && (
        <p role='alert' className='-mt-2 rounded-xl border-2 border-black bg-[var(--accent1)] p-3'>
          {lu.erreur}
        </p>
      )}

      {lien && plateforme && (
        <>
          <div className='flex flex-col items-center gap-2'>
            <VideoPlayer
              key={lien.url}
              url={lien.url}
              mediaType={lien.mediaType}
              playing
              muted
              controls={false}
              className={cn(
                'pointer-events-none rounded-2xl border-2 border-black shadow-none',
                lien.vertical
                  ? 'max-w-[150px] md:max-w-[150px] lg:max-w-[150px] xl:max-w-[150px] 2xl:max-w-[150px]'
                  : 'aspect-video max-w-none md:max-w-none lg:max-w-none xl:max-w-none 2xl:max-w-none',
              )}
            />
            <p className='font-supplymono text-sm font-bold'>
              {plateforme.emoji} {plateforme.label}, c’est capté
            </p>
          </div>

          <label className='flex flex-col gap-1.5 font-bold'>
            <span className='flex justify-between'>
              Son petit nom
              <span className='font-supplymono text-sm font-normal'>{titre.length}/60</span>
            </span>
            <input
              value={titre}
              maxLength={60}
              onChange={(e) => setTitre(e.target.value)}
              placeholder='Oh ptn Laurent'
              className={cn(CHAMP, 'font-normal')}
            />
          </label>

          <label className='flex flex-col gap-1.5 font-bold'>
            <span className='flex justify-between'>
              Explique-la en premier
              <span className='font-supplymono text-sm font-normal'>{explication.length}/160</span>
            </span>
            <textarea
              rows={3}
              maxLength={160}
              value={explication}
              onChange={(e) => setExplication(e.target.value)}
              placeholder='Comme si tu parlais à ton daron'
              className={cn(CHAMP, 'resize-none font-normal')}
            />
          </label>
          <p className='-mt-2 text-[15px]'>
            15 aura par personne qui capte. 5 de moins si tu la perds en route.
          </p>
        </>
      )}

      <div className='sticky bottom-0 -mx-5 mt-auto bg-[var(--bg)] px-5 pb-6 pt-3'>
        <BoutonJeu
          type='submit'
          className='min-h-16 w-full bg-[var(--accent5)] text-[24px]'
          disabled={!lien || !titre.trim() || !explication.trim()}
        >
          Lancer le défi
        </BoutonJeu>
      </div>
    </form>
  )
}

const taux = ({ oui, juges }: Jauge) => (juges === 0 ? 0 : Math.round((oui / juges) * 100))
const mouvement = (avant: Jauge, apres: Jauge): Mouvement => ({
  avant: taux(avant),
  apres: taux(apres),
  juges: apres.juges,
})

type DefiEnDirectProps = {
  titre: string
  explication: string
  aura: number
  onAura: (gain: number) => void
  onFini: (explications: Explication[]) => void
}

/** Des joueurs simulés tombent sur la ref, un par un, et l'aura suit. */
function DefiEnDirect({ titre, explication, aura, onAura, onFini }: DefiEnDirectProps) {
  const [n, setN] = useState(0)
  const [rangDepart] = useState(() => rang(aura))
  const crediter = useRef(onAura)
  useEffect(() => {
    crediter.current = onAura
  })

  useEffect(() => {
    if (n >= PASSAGES.length) return
    const t = setTimeout(
      () => {
        const { aura: gain } = PASSAGES[n]
        setN(n + 1)
        crediter.current(gain)
        jouerBruit(gain > 0 ? 'aura' : gain < 0 ? 'refuser' : 'valider')
      },
      n === 0 ? 1400 : 1000,
    )
    return () => clearTimeout(t)
  }, [n])

  const fini = n === PASSAGES.length
  const avant = explicationApres(explication, Math.max(0, n - 1))
  const apres = explicationApres(explication, n)
  const total = PASSAGES.slice(0, n).reduce((somme, p) => somme + p.aura, 0)
  const nouveauRang = rang(aura)

  return (
    <section className='no-scrollbar absolute inset-0 z-40 flex flex-col gap-4 overflow-y-auto bg-[var(--accent5)] px-5 pt-5'>
      <p className='font-bold'>{titre}</p>
      <div className='-mt-2 flex items-end justify-between gap-3'>
        <h2 className='font-rader text-[40px] font-bold uppercase italic leading-[0.92]'>
          {fini ? `${apres.capte.oui} ont capté` : 'Qui va capter ?'}
        </h2>
        <p className='shrink-0 text-right font-supplymono text-[26px] font-bold leading-none tabular-nums'>
          {total > 0 && '+'}
          {total}
          <span className='block text-sm'>aura</span>
        </p>
      </div>

      <Carte
        texte={explication}
        auteur='@toi'
        note={n > 0 ? `${n} ${n > 1 ? 'passages' : 'passage'}` : 'en attente'}
        scores={{
          capte: mouvement(avant.capte, apres.capte),
          zinzin: mouvement(avant.zinzin, apres.zinzin),
        }}
        className='bg-[var(--accent2)]'
      />

      {fini && (
        <>
          <p role='status' className='font-bold'>
            {nouveauRang !== rangDepart
              ? `Tu passes « ${nouveauRang} ». Ta mère va être fière.`
              : 'Et ça continue pendant que tu dors.'}
          </p>
          <p>Mais quelqu’un vient d’ouvrir un duel contre toi&nbsp;:</p>
          <Carte texte={RIVALE.texte} auteur={RIVALE.auteur} />
        </>
      )}

      <ul aria-live='polite' className='flex flex-col gap-2'>
        {PASSAGES.slice(0, n)
          .reverse()
          .map((p) => (
            <li
              key={p.auteur}
              className='flex items-center justify-between gap-3 rounded-xl border-2 border-black bg-white px-3 py-2 text-[15px] duration-300 animate-in slide-in-from-top-4 motion-reduce:animate-none'
            >
              <span>
                <b>{p.auteur}</b> {p.texte}
              </span>
              {p.aura !== 0 && (
                <span
                  className={cn(
                    'shrink-0 rounded px-1.5 font-supplymono text-sm font-bold',
                    p.aura > 0 ? 'bg-[var(--accent2)]' : 'bg-[var(--bg2)]',
                  )}
                >
                  {p.aura > 0 ? `+${p.aura}` : p.aura}
                </span>
              )}
            </li>
          ))}
      </ul>
      <p className='text-sm'>Joueurs simulés pour la maquette, ta ref n’est publiée nulle part.</p>

      <div className='sticky bottom-0 -mx-5 mt-auto bg-[var(--accent5)] px-5 pb-6 pt-3'>
        <BoutonJeu className='w-full bg-white' onClick={() => onFini([apres, RIVALE])}>
          Voir ma ref dans la feed
        </BoutonJeu>
      </div>
    </section>
  )
}
