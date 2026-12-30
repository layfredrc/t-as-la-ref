/**
 * Adresse à envoyer à un pote.
 *
 * La preview Vercel est protégée : on y entre avec `?_vercel_share=<clé>`, que
 * Vercel peut retirer de l'adresse à l'arrivée. Le lien diffusé porte donc
 * aussi la clé dans `partage`, qui reste. Sans ça, le bouton enverrait une
 * adresse qui demande un compte Vercel.
 */
export function lienPartage({ origin, search }: Pick<Location, 'origin' | 'search'>): string {
  const params = new URLSearchParams(search)
  const cle = params.get('partage') ?? params.get('_vercel_share')
  if (!cle) return `${origin}/jeu`
  return `${origin}/jeu?${new URLSearchParams({ _vercel_share: cle, partage: cle })}`
}
