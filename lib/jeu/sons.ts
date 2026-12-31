/** Petits bruits de menu synthétisés : aucun fichier audio, rien d'emprunté à une console. */
export type Bruit = 'start' | 'valider' | 'refuser' | 'aura'

const NOTES: Record<Bruit, number[]> = {
  start: [196, 294, 392, 587],
  valider: [440, 660],
  refuser: [220, 165],
  aura: [523, 659, 784, 1047],
}

let contexte: AudioContext | null = null

export function jouerBruit(bruit: Bruit): void {
  try {
    contexte ??= new AudioContext()
    const ctx = contexte
    void ctx.resume()
    NOTES[bruit].forEach((frequence, i) => {
      const debut = ctx.currentTime + i * 0.07
      const oscillateur = ctx.createOscillator()
      const volume = ctx.createGain()
      oscillateur.type = 'triangle'
      oscillateur.frequency.value = frequence
      volume.gain.setValueAtTime(0.12, debut)
      volume.gain.exponentialRampToValueAtTime(0.001, debut + 0.22)
      oscillateur.connect(volume).connect(ctx.destination)
      oscillateur.start(debut)
      oscillateur.stop(debut + 0.24)
    })
  } catch {
    // Pas d'audio disponible : le jeu se joue très bien sans.
  }
}
