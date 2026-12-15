/**
 * Which child this screen is showing.
 *
 * It lives inside the sticky header rather than in the page, so it is still
 * there halfway down a list of foods. That is the whole point of it: reading
 * «egg · well tolerated» without seeing whose history it is would be worse
 * than not showing it at all.
 *
 * With one child there is nothing to choose, and nothing is drawn.
 */
import { useBabyContext } from '@/state/BabyProvider'
import { cn } from './ui'

export function BabyBar() {
  const { babies, babyId, setBabyId } = useBabyContext()
  if (babies.length < 2) return null

  return (
    <div className="-mx-5 mt-2.5 flex gap-1.5 overflow-x-auto px-5 pb-0.5">
      {babies.map((b) => {
        const active = b.id === babyId
        return (
          <button
            key={b.id}
            onClick={() => setBabyId(b.id)}
            aria-pressed={active}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3',
              'text-sm font-medium transition-colors duration-150 ease-state',
              active
                ? 'bg-primary text-on-primary'
                : 'bg-surface text-on-surface-variant ring-1 ring-outline-variant',
            )}
          >
            <span className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
              active ? 'bg-surface text-primary' : 'bg-surface-variant text-on-surface-variant',
            )}>
              {(b.name || '?').charAt(0).toUpperCase()}
            </span>
            {b.name}
          </button>
        )
      })}
    </div>
  )
}
