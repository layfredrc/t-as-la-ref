import { toast } from 'sonner'

/** Ouvre la feuille de partage du téléphone, ou copie le lien. */
export async function partager(texte: string, url: string): Promise<void> {
  try {
    if (navigator.share) await navigator.share({ text: texte, url })
    else {
      await navigator.clipboard.writeText(`${texte} ${url}`)
      toast.success('Lien copié, envoie-le à un pote')
    }
  } catch (erreur) {
    // Fermer la feuille de partage n'est pas une erreur.
    if (erreur instanceof DOMException && erreur.name === 'AbortError') return
    toast.error('Le partage a raté. Copie l’adresse de la page.')
  }
}
