'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PROUVER_UN_SUR, EXPLICATION_MAX } from '@/lib/jeu/regles'
import { jouerBruit } from '@/lib/jeu/sons'
import type { Jugement, RefJeu, Reponse, Statut } from '@/lib/jeu/types'
import { BoutonJeu } from './BoutonJeu'
import { Carte } from './Carte'
import { Feuille } from './Feuille'
import { VerdictRef } from './VerdictRef'

export type Entree = 'pas' | 'avait' | 'revoir'
type Etape = 'essai' | 'histoire' | 'prouve' | 'duel' | 'seule' | 'mieux' | 'verdict'

type RevelationProps = {
  refJeu: RefJeu
  entree: Entree
  /** Rang de ce « J'ai la ref » dans la partie : il décide de « Prouve-le ». */
  annonce: number
  reponse?: Reponse
  /** Explication du joueur, pas encore visible côté serveur. */
  mienne?: string
  connecte: boolean
  lienConnexion: string
  onReponse: (statut: Statut, jugements: Jugement[]) => void
  onExpliquer: (texte: string) => void
  onFermer: () => void
  onSuivante: () => void
}

const TITRES_ESSAI = ['Bouge pas, on t’explique', 'OK, autrement', 'Dernière chance']

/** Par où commencer : tout dépend de ce que la commu a déjà écrit. */
function premiereEtape(refJeu: RefJeu, entree: Entree, annonce: number, ecrite: boolean): Etape {
  const { essais, duel, contexte } = refJeu
  if (entree === 'revoir') return 'verdict'
  if (entree === 'pas') {
    if (essais.length > 0) return 'essai'
    return contexte ? 'histoire' : 'verdict'
  }
  if (!ecrite && (duel.length === 0 || annonce % PROUVER_UN_SUR === 0)) return 'prouve'
  return apresProuve(refJeu)
}

/** Rien à juger ni à lire : la réponse s'enregistre toute seule, direction le verdict. */
export const sansEtape = (refJeu: RefJeu, possede: boolean, ecrite: boolean): boolean =>
  possede ? ecrite && refJeu.duel.length === 0 : refJeu.essais.length === 0 && !refJeu.contexte

const apresProuve = ({ duel }: RefJeu): Etape =>
  duel.length > 1 ? 'duel' : duel.length === 1 ? 'seule' : 'verdict'

/**
 * Ce que devient la page détail : elle ne s'ouvre qu'une fois qu'on a répondu.
 * La feuille défile par-dessus la vidéo, qui continue de tourner au-dessus.
 */
export function Revelation({
  refJeu,
  entree,
  annonce,
  reponse,
  mienne,
  connecte,
  lienConnexion,
  onReponse,
  onExpliquer,
  onFermer,
  onSuivante,
}: RevelationProps) {
  const ecrite = refJeu.dejaExpliquee || Boolean(mienne)
  const [etape, setEtape] = useState<Etape>(() => premiereEtape(refJeu, entree, annonce, ecrite))
  const [jugements, setJugements] = useState<Jugement[]>([])
  const [brouillon, setBrouillon] = useState('')

  const { essais, duel, titre, contexte } = refJeu

  const conclure = (statut: Statut, finaux: Jugement[]) => {
    onReponse(statut, finaux)
    setEtape('verdict')
  }

  const juger = (oui: boolean) => {
    jouerBruit(oui ? 'valider' : 'refuser')
    const suite = [...jugements, { id: essais[jugements.length].id, oui }]
    setJugements(suite)
    if (oui) conclure('captee', suite)
    else if (suite.length === essais.length) conclure('perdue', suite)
  }

  const trancher = (choix: string | null) => {
    jouerBruit(choix === null ? 'refuser' : 'valider')
    // « Aucune des deux » ne dit rien de l'une ou de l'autre : pas d'aiguille.
    conclure('avait', choix === null ? [] : duel.map(({ id }) => ({ id, oui: id === choix })))
  }

  const apresEcriture = () => {
    const suite = apresProuve(refJeu)
    if (suite === 'verdict') conclure('avait', [])
    else setEtape(suite)
  }

  const publier = () => {
    jouerBruit('valider')
    onExpliquer(brouillon.trim())
    if (etape === 'prouve') apresEcriture()
    else setEtape('verdict')
  }

  // Le dernier essai vient d'être jugé : le verdict s'ouvre au rendu suivant.
  if (etape === 'essai' && jugements.length < essais.length)
    return (
      <Feuille
        chiffre={
          essais.length > 1
            ? `Explication ${jugements.length + 1} sur ${essais.length}`
            : 'Quelqu’un a une explication pour toi.'
        }
        titre={TITRES_ESSAI[jugements.length]}
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu className='bg-white' onClick={() => juger(false)}>
              Rien compris
            </BoutonJeu>
            <BoutonJeu className='bg-[var(--accent5)]' onClick={() => juger(true)}>
              J’ai capté
            </BoutonJeu>
          </>
        }
      >
        <Carte texte={essais[jugements.length].texte} />
      </Feuille>
    )

  if (etape === 'histoire')
    return (
      <Feuille
        chiffre='Personne ne l’a encore expliquée avec ses mots.'
        titre='La vraie histoire'
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu className='bg-white' onClick={() => conclure('perdue', [])}>
              Rien compris
            </BoutonJeu>
            <BoutonJeu className='bg-[var(--accent5)]' onClick={() => conclure('captee', [])}>
              J’ai capté
            </BoutonJeu>
          </>
        }
      >
        <p className='max-h-[40dvh] overflow-y-auto'>{contexte}</p>
      </Feuille>
    )

  if (etape === 'duel')
    return (
      <Feuille
        chiffre={mienne ? 'C’est noté. Au tour des autres.' : 'Une des deux gagne grâce à toi.'}
        titre='Laquelle est la plus zinzin ?'
        onFermer={onFermer}
        actions={
          <BoutonJeu className='col-span-2 bg-white' onClick={() => trancher(null)}>
            Aucune des deux
          </BoutonJeu>
        }
      >
        {duel.map(({ id, texte }) => (
          <BoutonJeu
            key={id}
            className='break-words bg-white px-4 py-3 text-left text-base font-medium normal-case not-italic leading-snug'
            style={{ fontFamily: 'Satoshi, system-ui, sans-serif' }}
            onClick={() => trancher(id)}
          >
            {texte}
          </BoutonJeu>
        ))}
      </Feuille>
    )

  if (etape === 'seule')
    return (
      <Feuille
        chiffre='Une seule personne a osé l’expliquer.'
        titre='Elle est zinzin, celle-là ?'
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu
              className='bg-white'
              onClick={() => {
                jouerBruit('refuser')
                conclure('avait', [{ id: duel[0].id, oui: false }])
              }}
            >
              Bof
            </BoutonJeu>
            <BoutonJeu className='bg-[var(--accent5)]' onClick={() => trancher(duel[0].id)}>
              Zinzin
            </BoutonJeu>
          </>
        }
      >
        <Carte texte={duel[0].texte} />
      </Feuille>
    )

  if (etape === 'prouve' || etape === 'mieux') {
    const chauffe = etape === 'prouve'
    const personne = duel.length === 0 && essais.length === 0
    return (
      <Feuille
        chiffre={
          !chauffe
            ? 'Elle passera en duel contre les autres.'
            : personne
              ? 'Cette ref attend encore sa première explication.'
              : 'Une phrase suffit. Les réponses des autres s’ouvrent juste après.'
        }
        titre={
          !chauffe
            ? 'Vas-y, fais mieux'
            : personne
              ? 'Personne n’a osé. Vas-y, explique.'
              : 'Ah ouais ? Prouve-le'
        }
        onFermer={onFermer}
        actions={
          <>
            <BoutonJeu
              className='bg-white'
              onClick={chauffe ? apresEcriture : () => setEtape('verdict')}
            >
              {chauffe ? 'Passer' : 'Retour'}
            </BoutonJeu>
            <BoutonJeu
              className='bg-[var(--accent5)]'
              disabled={!brouillon.trim()}
              onClick={publier}
            >
              Publier
            </BoutonJeu>
          </>
        }
      >
        <textarea
          aria-label={`Ton explication de « ${titre} »`}
          autoFocus
          maxLength={EXPLICATION_MAX}
          rows={3}
          value={brouillon}
          onChange={(e) => setBrouillon(e.target.value)}
          placeholder='Comme si tu parlais à ton daron'
          className='w-full resize-none rounded-[14px] border-2 border-black bg-white p-3.5 placeholder:text-[var(--fg)]/65 focus-visible:outline-3 focus-visible:outline-[var(--neon)]'
        />
        <p className='-mt-2 text-right font-supplymono text-sm'>
          {brouillon.length}/{EXPLICATION_MAX}
        </p>
        {!connecte && (
          <p className='-mt-2 text-[15px]'>
            Elle partira quand tu te{' '}
            <Link href={lienConnexion} className='underline underline-offset-4'>
              connecteras
            </Link>
            . En attendant, on te la garde.
          </p>
        )}
      </Feuille>
    )
  }

  return (
    <VerdictRef
      refJeu={refJeu}
      // Sans réponse, c'est sa propre ref : il l'a, forcément.
      reponse={reponse ?? { statut: 'avait', avis: {} }}
      mienne={mienne}
      connecte={connecte}
      lienConnexion={lienConnexion}
      onMieux={ecrite ? undefined : () => setEtape('mieux')}
      onFermer={onFermer}
      onSuivante={onSuivante}
    />
  )
}
