'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { REFS_DEPART, rang, type RefFeed, type Reponse } from '@/lib/maquette/boucle'
import { jouerBruit } from '@/lib/maquette/sons'
import { FeedJeu } from './FeedJeu'
import { LancerDefi } from './LancerDefi'
import { Revelation, type Entree } from './Revelation'

/** « Prouve-le » tombe au premier « J'ai la ref », puis un sur trois. */
const PROUVER_UN_SUR = 3

type Verdict = { titre: string; aura: number }

export function MaquetteBoucle() {
  const [refs, setRefs] = useState<RefFeed[]>(REFS_DEPART)
  const [reponses, setReponses] = useState<Partial<Record<string, Reponse>>>({})
  const [index, setIndex] = useState(0)
  const [aura, setAura] = useState(0)
  const [muet, setMuet] = useState(true)
  const [entree, setEntree] = useState<Entree | null>(null)
  const [defi, setDefi] = useState(false)
  const [annonces, setAnnonces] = useState(0)
  /** Recommencer ou ajouter une ref remonte la feed, sur la première vidéo. */
  const [tour, setTour] = useState(0)
  /** Titre de la ref que le joueur vient d'expliquer, en attente d'être jugée. */
  const [aJuger, setAJuger] = useState<string | null>(null)
  const [verdict, setVerdict] = useState<Verdict | null>(null)

  const refJeu: RefFeed | undefined = refs[index]
  const libre = !entree && !defi

  // Les autres jugent ton explication une fois que tu es reparti dans la feed.
  useEffect(() => {
    if (!aJuger || !libre) return
    const t = setTimeout(() => {
      const ecrites = Object.values(reponses).filter((r) => r?.mienne).length
      const gain = ecrites % 2 === 1 ? 30 : -15
      setAura((a) => a + gain)
      setVerdict({ titre: aJuger, aura: gain })
      setAJuger(null)
      jouerBruit(gain > 0 ? 'aura' : 'refuser')
    }, 1200)
    return () => clearTimeout(t)
  }, [aJuger, libre, reponses])

  useEffect(() => {
    if (!verdict) return
    const t = setTimeout(() => setVerdict(null), 4500)
    return () => clearTimeout(t)
  }, [verdict])

  const repondre = (possede: boolean) => {
    jouerBruit(possede ? 'valider' : 'refuser')
    if (!possede) return setEntree('pas')
    setEntree(annonces % PROUVER_UN_SUR === 0 ? 'prouve' : 'duel')
    setAnnonces((n) => n + 1)
  }

  const ouvrirDefi = () => {
    setEntree(null)
    setVerdict(null)
    setDefi(true)
  }

  const recommencer = (liste: RefFeed[]) => {
    setRefs(liste)
    setIndex(0)
    setEntree(null)
    setDefi(false)
    setTour((t) => t + 1)
  }

  return (
    <main
      data-lenis-prevent
      className='fixed inset-0 overflow-clip bg-[var(--fg)] text-[17px] leading-snug text-[var(--fg)] [font-family:Satoshi,system-ui,sans-serif]'
    >
      <div className='relative mx-auto h-dvh max-w-[430px] overflow-clip bg-[var(--accent4)]'>
        <FeedJeu
          key={tour}
          refs={refs}
          reponses={reponses}
          index={index}
          enLecture={!defi}
          reponsesOuvertes={!libre}
          muet={muet}
          onMuet={setMuet}
          onIndex={(i) => {
            setIndex(i)
            // Swiper la vidéo pendant la révélation, c'est passer à la suite.
            setEntree(null)
          }}
          onRepondre={repondre}
          onRevoir={() => setEntree('revoir')}
          onDefi={ouvrirDefi}
          onRejouer={() => {
            setReponses({})
            recommencer(refs)
          }}
          revelation={(suivante) =>
            entree &&
            refJeu && (
              <Revelation
                key={refJeu.id}
                refJeu={refJeu}
                entree={entree}
                reponse={reponses[refJeu.id]}
                onReponse={(r) => setReponses((tout) => ({ ...tout, [refJeu.id]: r }))}
                onEcrit={() => setAJuger(refJeu.titre)}
                onFermer={() => setEntree(null)}
                onSuivante={() => {
                  jouerBruit('valider')
                  setEntree(null)
                  suivante()
                }}
              />
            )
          }
        />

        <div className='absolute inset-x-4 top-4 z-20 flex items-center justify-between font-supplymono text-sm font-bold'>
          <span className='rounded-full border-2 border-black bg-[var(--bg)] px-3 py-1.5'>
            {refJeu ? `${index + 1} sur ${refs.length}` : 'Fin'}
          </span>
          <div className='flex items-center gap-2'>
            <span className='rounded-full border-2 border-black bg-[var(--accent5)] px-3 py-1.5'>
              {rang(aura)}, {aura} aura
            </span>
            <button
              type='button'
              onClick={ouvrirDefi}
              aria-label='Ramener une ref'
              className='flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-[var(--accent2)]'
            >
              <Plus className='h-6 w-6' aria-hidden />
            </button>
          </div>
        </div>

        {verdict && libre && (
          <p
            role='status'
            className={cn(
              'absolute inset-x-4 top-[72px] z-20 rounded-xl border-2 border-black px-3.5 py-3 shadow-[-4px_4px_0_var(--fg)]',
              verdict.aura > 0 ? 'bg-[var(--accent2)]' : 'bg-[var(--bg2)]',
            )}
          >
            {verdict.aura > 0
              ? `+${verdict.aura} aura. 3 personnes ont capté «\u00a0${verdict.titre}\u00a0» grâce à toi.`
              : `${verdict.aura} aura. 3 personnes sont reparties de «\u00a0${verdict.titre}\u00a0» plus perdues qu’en arrivant.`}
          </p>
        )}

        {defi && (
          <LancerDefi
            aura={aura}
            onAura={(gain) => setAura((a) => a + gain)}
            onFermer={() => setDefi(false)}
            onLance={(nouvelle) => recommencer([nouvelle, ...refs])}
          />
        )}
      </div>
    </main>
  )
}
