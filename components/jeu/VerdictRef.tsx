'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { CommentSection } from '@/components/ref/CommentSection'
import { mesurer, type Avis } from '@/lib/jeu/jauges'
import type { ExplicationJugee, RefJeu, Reponse, Verdict } from '@/lib/jeu/types'
import { useVerdict } from '@/queryOptions/jeu'
import { createClient } from '@/utils/supabase/client'
import { BoutonJeu } from './BoutonJeu'
import { Carte } from './Carte'
import { Feuille } from './Feuille'

type VerdictRefProps = {
  refJeu: RefJeu
  reponse: Reponse
  mienne?: string
  connecte: boolean
  lienConnexion: string
  /** Absent quand le joueur a déjà donné sa version. */
  onMieux?: () => void
  onFermer: () => void
  onSuivante: () => void
}

/**
 * L'aiguille part d'avant le vote du joueur, pour qu'il la voie bouger.
 * Avec un compte, le score reçu contient déjà son vote : on le retire. Sans
 * compte, on l'ajoute, il comptera à la connexion.
 */
function mouvements(e: ExplicationJugee, avisLocal: Avis | undefined) {
  if (!e.mon_vote) return mesurer(e, avisLocal)
  const { axe, oui } = e.mon_vote
  const avant = { oui: e[axe].oui - Number(oui), juges: e[axe].juges - 1 }
  return mesurer({ capte: e.capte, zinzin: e.zinzin, [axe]: avant }, { [axe]: oui })
}

const estOui = (e: ExplicationJugee, avis: Avis | undefined, axe: keyof Avis) =>
  e.mon_vote ? e.mon_vote.axe === axe && e.mon_vote.oui : Boolean(avis?.[axe])

function titreVerdict({ parToi }: RefJeu, { statut }: Reponse, verdict?: Verdict): string {
  if (parToi) return 'Ta ref tourne'
  if (statut === 'captee') return 'Maintenant, tu l’as'
  if (statut === 'perdue')
    return verdict?.explications.length === 0 ? 'Le mystère reste entier' : 'Irrécupérable'
  return verdict?.pourcent != null && verdict.pourcent < 50
    ? 'Vous êtes pas beaucoup'
    : 'Bienvenue au club'
}

/** Le verdict : la récompense, et ce qui remplace la fiche de la ref. */
export function VerdictRef({
  refJeu,
  reponse,
  mienne,
  connecte,
  lienConnexion,
  onMieux,
  onFermer,
  onSuivante,
}: VerdictRefProps) {
  const { data: verdict, isPending, isError, refetch } = useVerdict(refJeu.id, connecte, true)
  const [debat, setDebat] = useState(false)
  const { avis, statut } = reponse

  const explications = [...(verdict?.explications ?? [])]
    .map((e) => ({
      ...e,
      choisie: estOui(e, avis[e.id], 'zinzin'),
      eclairee: estOui(e, avis[e.id], 'capte'),
      scores: mouvements(e, avis[e.id]),
    }))
    // La sienne, puis celle qu'on vient de choisir : on voit bouger son aiguille.
    .sort(
      (a, b) =>
        Number(b.mienne) - Number(a.mienne) ||
        Number(b.choisie || b.eclairee) - Number(a.choisie || a.eclairee),
    )
  const sauveur = explications.find((e) => e.eclairee)
  const ratees = Object.values(avis).filter((a) => a.capte === false).length

  return (
    <Feuille
      grande
      chiffre={refJeu.titre}
      titre={titreVerdict(refJeu, reponse, verdict)}
      onFermer={onFermer}
      actions={
        <BoutonJeu className='col-span-2 bg-[var(--accent5)]' onClick={onSuivante}>
          Ref suivante
        </BoutonJeu>
      }
    >
      {verdict && <Club joueurs={verdict.joueurs} pourcent={verdict.pourcent} />}

      {sauveur && (
        <p>
          {connecte
            ? `@${sauveur.auteur} gagne de l’aura pour t’avoir sorti de là.`
            : `@${sauveur.auteur} t’a sorti de là.`}
        </p>
      )}
      {statut === 'perdue' && ratees > 0 && (
        <p>
          {ratees > 1 ? `${ratees} personnes ont essayé.` : 'Quelqu’un a essayé.'} On ne peut plus
          rien pour toi.
        </p>
      )}

      {!connecte && !refJeu.parToi && (
        <p className='rounded-[14px] border-2 border-black bg-[var(--accent2)] px-3.5 py-3'>
          Ton vote ne compte pas encore.{' '}
          <Link href={lienConnexion} className='font-bold underline underline-offset-4'>
            Connecte-toi
          </Link>{' '}
          et tout ce que t’as fait est repris.
        </p>
      )}

      <h3 className='pt-2 font-rader text-2xl font-bold uppercase italic leading-none'>
        Ce qu’en dit la commu
      </h3>

      {isPending && (
        <div role='status' aria-label='Chargement des explications' className='flex flex-col gap-3'>
          {[0, 1].map((i) => (
            <div
              key={i}
              className='h-24 animate-pulse rounded-[14px] border-2 border-black/20 bg-white motion-reduce:animate-none'
            />
          ))}
        </div>
      )}
      {isError && (
        <div className='flex flex-col gap-3'>
          <p role='alert'>Les explications sont parties acheter des clopes.</p>
          <BoutonJeu className='bg-white' onClick={() => void refetch()}>
            Réessayer
          </BoutonJeu>
        </div>
      )}

      {mienne && !explications.some((e) => e.mienne) && (
        <Carte
          texte={mienne}
          auteur='toi'
          note={connecte ? 'ta version' : 'en attente de ta connexion'}
          className='bg-[var(--accent2)]'
        />
      )}
      {explications.map((e) => (
        <Carte
          key={e.id}
          texte={e.texte}
          auteur={`@${e.auteur}`}
          note={
            e.mienne
              ? e.casse
                ? 'à la casse'
                : 'ta version'
              : e.choisie
                ? 'ton choix'
                : e.eclairee
                  ? 'grâce à elle'
                  : e.casse
                    ? 'à la casse'
                    : undefined
          }
          scores={e.scores}
          className={e.mienne ? 'bg-[var(--accent2)]' : undefined}
        >
          {connecte && !e.mienne && <Signaler id={e.id} />}
        </Carte>
      ))}
      {verdict && explications.length === 0 && !mienne && (
        <p>Personne ne l’a encore expliquée. La place est à prendre.</p>
      )}

      {onMieux && (
        <BoutonJeu className='shrink-0 bg-[var(--accent2)]' onClick={onMieux}>
          {explications.length > 0 ? 'Je fais mieux' : 'Je l’explique'}
        </BoutonJeu>
      )}

      <div className='flex flex-col gap-1.5 border-t-2 border-black/10 pt-4'>
        <h3 className='font-rader text-2xl font-bold uppercase italic leading-none'>
          La vraie histoire
        </h3>
        <p className='whitespace-pre-wrap'>
          {refJeu.contexte ?? 'Personne ne l’a encore racontée. On vit avec.'}
        </p>
        {verdict?.ramenee_par && !refJeu.parToi && (
          <p className='font-supplymono text-sm'>Ref ramenée par @{verdict.ramenee_par}</p>
        )}
      </div>

      {verdict &&
        (debat ? (
          <div className='border-t-2 border-black/10 pt-4'>
            <CommentSection refId={refJeu.id} commentsCount={verdict.debat} />
          </div>
        ) : (
          <button
            type='button'
            onClick={() => setDebat(true)}
            className='min-h-11 w-fit cursor-pointer text-left underline underline-offset-4'
          >
            {verdict.debat > 0 ? `Ouvrir le débat (${verdict.debat})` : 'Lancer le débat'}
          </button>
        ))}
    </Feuille>
  )
}

/** La part des joueurs qui avaient la ref, comme une jauge qui se remplit. */
function Club({ joueurs, pourcent }: { joueurs: number; pourcent: number | null }) {
  const [large, setLarge] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setLarge(pourcent ?? 0), 200)
    return () => clearTimeout(t)
  }, [pourcent])

  if (pourcent === null)
    return (
      <p className='font-supplymono text-sm font-bold'>
        {joueurs === 0
          ? 'Aucun compte n’est encore passé ici.'
          : joueurs === 1
            ? '1 joueur est passé ici.'
            : `${joueurs} joueurs sont passés ici.`}
      </p>
    )

  return (
    <div className='flex flex-col gap-1.5'>
      <div className='h-7 overflow-hidden rounded-full border-2 border-black bg-[var(--accent1)]'>
        <div
          style={{ width: `${large}%` }}
          className='h-full border-r-2 border-black bg-[var(--accent5)] transition-[width] duration-700 ease-out motion-reduce:transition-none'
        />
      </div>
      <p className='flex justify-between font-supplymono text-sm font-bold'>
        <span>{pourcent} % ont la ref</span>
        <span>{100 - pourcent} % l’ont pas</span>
      </p>
    </div>
  )
}

function Signaler({ id }: { id: string }) {
  const [fait, setFait] = useState(false)

  const signaler = async () => {
    setFait(true)
    const { error } = await createClient().rpc('jeu_signaler', { p_explication: id })
    if (error) {
      setFait(false)
      toast.error('Le signalement n’est pas parti. Réessaie.')
    } else toast.success('Signalée. On va la relire.')
  }

  return (
    <button
      type='button'
      disabled={fait}
      onClick={() => void signaler()}
      className='-mb-2 min-h-11 w-fit cursor-pointer text-sm text-[var(--fg)]/70 underline underline-offset-4 disabled:cursor-default disabled:no-underline'
    >
      {fait ? 'Signalée' : 'Signaler'}
    </button>
  )
}
