/**
 * The frame every account screen shares: a title, a way back to the index,
 * and — on the index itself — the rows that lead to each screen.
 *
 * The back arrow always goes to the same place rather than one step back in
 * history. Coming from Home and coming from another account screen then feel
 * the same, and nobody lands somewhere they did not expect.
 */
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Page } from '@/components/Layout'

export function AccountPage({
  title, back = '/profile', children,
}: {
  title: string
  back?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <Page
      title={title}
      right={
        <button
          onClick={() => navigate(back)}
          aria-label={title}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant"
        >
          <ArrowLeft size={18} />
        </button>
      }
    >
      {children}
    </Page>
  )
}

/** One line of the index: where it goes, and a word about what is inside. */
export function NavRow({
  icon, label, hint, to,
}: {
  icon: ReactNode
  label: string
  hint?: string
  to: string
}) {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => navigate(to)}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 ease-state hover:bg-surface-variant"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-on-surface">{label}</span>
        {hint && <span className="block truncate text-xs text-on-surface-variant">{hint}</span>}
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted" />
    </button>
  )
}
