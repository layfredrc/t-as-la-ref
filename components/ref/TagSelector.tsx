'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'
import type { Tag } from '@/lib/types'

type TagSelectorProps = {
  tags: Tag[]
  selected: string | null
  onChange: (id: string) => void
  label: string
}

export function TagSelector({ tags, selected, onChange, label }: TagSelectorProps) {
  const labelId = useId()

  return (
    <div role='group' aria-labelledby={labelId} className='flex flex-col gap-3'>
      <p id={labelId} className='text-sm font-medium text-foreground'>
        {label}
      </p>
      <div className='flex flex-wrap gap-2'>
        {tags.map((tag) => (
          <button
            key={tag.id}
            type='button'
            aria-pressed={selected === tag.id}
            onClick={() => onChange(tag.id)}
            className={cn(
              'flex min-h-10 items-center gap-1.5 rounded-full border-2 px-3 text-sm text-fg transition-colors',
              selected === tag.id
                ? 'border-fg bg-accent5 font-medium'
                : 'border-fg/25 hover:border-fg hover:bg-bg2',
            )}
          >
            <span aria-hidden>{tag.emoji}</span>
            <span>{tag.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
