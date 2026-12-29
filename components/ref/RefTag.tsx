import { cn } from '@/lib/utils'
import type { Tag } from '@/lib/types'

/** Couleur par axe de tag. */
const COULEUR_PAR_AXE: Record<Tag['type'], string> = {
  type_ref: 'bg-accent1',
  origine: 'bg-accent5',
  vibe: 'bg-accent3',
}

/** Pastille du design system : trait d'encre, label en mono. */
export function Pill({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'w-fit shrink-0 whitespace-nowrap rounded-full border-2 border-fg px-2.5 py-1 font-supplymono text-xs text-fg',
        className,
      )}
      {...props}
    />
  )
}

/** Tag d'une ref : le même sur la page, dans le feed et dans l'aperçu. */
export function RefTag({ tag }: { tag: Tag }) {
  return (
    <Pill className={COULEUR_PAR_AXE[tag.type]}>
      {tag.emoji} {tag.label}
    </Pill>
  )
}
