import { useEffect } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode,
  SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Check, ChevronDown, Star, X } from 'lucide-react'
import { MEAL_EMOJI } from '@/lib/constants'
import { pictureFor } from '@/lib/images'
import type { MealType } from '@/lib/types'

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-on-primary-container active:opacity-90',
  secondary: 'bg-primary-container text-on-primary-container hover:bg-outline-variant',
  ghost: 'text-on-surface-variant hover:bg-surface-variant',
  danger: 'bg-surface text-error ring-1 ring-error-container hover:bg-error-container',
}

export function Button({
  variant = 'primary', className, size = 'md', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium',
        'transition-colors duration-150 ease-state',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        'focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none',
        size === 'sm' ? 'min-h-[36px] px-3 py-1.5 text-sm' : 'min-h-[48px] px-4 py-2.5 text-[15px]',
        variants[variant],
        className,
      )}
    />
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-lg bg-surface ring-1 ring-outline-variant shadow-card', className)}>
      {children}
    </div>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-end justify-between gap-3 px-1">
      <h2 className="font-display text-title-sm text-on-surface">{children}</h2>
      {action}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-on-surface-variant">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-on-surface-variant">{hint}</span>}
    </label>
  )
}

const inputBase =
  'w-full rounded-md border-0 bg-surface-variant px-3 py-2.5 text-[15px] text-on-surface ' +
  'ring-1 ring-outline-variant placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary'

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn(inputBase, className)} />
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} rows={p.rows ?? 3} className={cn(inputBase, 'resize-y', className)} />
}

/** A select looks like plain text without an arrow, so it carries its own. */
export function Select({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block">
      <select {...p} className={cn(inputBase, 'appearance-none pr-9', className)} />
      <ChevronDown
        size={16}
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
      />
    </span>
  )
}

export function Chip({
  active, onClick, children, className,
}: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-full px-3 py-1.5 text-[13px] font-medium ring-1',
        'transition-colors duration-150 ease-state',
        active
          ? 'bg-primary text-on-primary ring-primary'
          : 'bg-surface text-on-surface-variant ring-outline-variant hover:bg-surface-variant',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Checkbox({
  checked, onChange, label, hint,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-3 rounded-md bg-surface px-3 py-3 text-left ring-1 ring-outline-variant transition-colors duration-150 ease-state hover:bg-surface-variant"
    >
      <span
        className={cn(
          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ring-1 transition-colors duration-150 ease-state',
          checked ? 'bg-primary text-on-primary ring-primary' : 'bg-surface text-transparent ring-outline-variant',
        )}
      >
        <Check size={15} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-on-surface">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-on-surface-variant">{hint}</span>}
      </span>
    </button>
  )
}

/**
 * The mark for a kind of meal: the picture that ships with the app if there is
 * one for it, otherwise the emoji we have always used. At this size a picture
 * has to read as a symbol, so either may be the better answer and the folder
 * decides.
 */
export function MealIcon({ type, size = 18 }: { type: MealType; size?: number }) {
  const src = pictureFor('meal', type)
  if (src) {
    return (
      <img
        src={src}
        alt=""
        style={{ width: size * 1.3, height: size * 1.3 }}
        className="shrink-0 rounded-sm object-cover"
      />
    )
  }
  return <span style={{ fontSize: size }} className="leading-none">{MEAL_EMOJI[type]}</span>
}

/**
 * What a recipe shows before anyone has photographed it: the picture for its
 * kind if we have one, else the bowl we have always drawn.
 */
export function RecipeCover({
  category, className, big = false,
}: {
  category: string
  className?: string
  big?: boolean
}) {
  const src = pictureFor('recipe', category) ?? pictureFor('recipe', 'other')
  if (src) return <img src={src} alt="" className={cn('w-full object-cover', className)} />
  return (
    <div className={cn(
      'flex w-full items-center justify-center bg-surface-variant',
      big ? 'text-5xl' : 'text-3xl',
      className,
    )}>
      🥣
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1', className)}>
      {children}
    </span>
  )
}

/**
 * One to five stars for how a meal turned out. This rates the plate, not the
 * baby and not how a food is tolerated — those live elsewhere on purpose.
 */
export function StarRating({
  value, onChange, size = 28, label, compact = false,
}: {
  value: number | null
  onChange?: (v: number | null) => void
  size?: number
  label?: string
  /** Inline on a card rather than on its own line in a form. */
  compact?: boolean
}) {
  const readOnly = !onChange
  const stars = [1, 2, 3, 4, 5]
  if (readOnly) {
    return (
      <span className="inline-flex items-center gap-0.5" role="img" aria-label={label}>
        {stars.map((n) => (
          <Star
            key={n}
            size={size}
            aria-hidden
            className={cn(n <= (value ?? 0) ? 'fill-secondary text-secondary' : 'text-outline-variant')}
          />
        ))}
      </span>
    )
  }
  return (
    <div className={cn('flex items-center', compact ? '-ml-1' : 'gap-1')} role="radiogroup" aria-label={label}>
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={String(n)}
          // Tapping the current score clears it, so a mis-tap is not permanent.
          onClick={() => onChange(value === n ? null : n)}
          className={cn(
            'flex items-center justify-center rounded-full transition-colors duration-150 ease-state hover:bg-surface-variant',
            compact ? 'h-7 w-7' : 'h-11 w-11',
          )}
        >
          <Star
            size={size}
            className={cn(n <= (value ?? 0) ? 'fill-secondary text-secondary' : 'text-outline-variant')}
          />
        </button>
      ))}
    </div>
  )
}

export function Sheet({
  open, onClose, title, children, footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="animate-fade absolute inset-0 bg-on-surface/35" onClick={onClose} />
      <div className="animate-sheet relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-background shadow-float sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
          <h3 className="font-display text-title text-on-surface">{title}</h3>
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-150 ease-state hover:bg-surface-variant"
            aria-label="close"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-outline-variant bg-surface px-4 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ icon, title, action }: { icon?: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-surface/60 px-6 py-10 text-center ring-1 ring-outline-variant">
      {icon && <div className="text-muted">{icon}</div>}
      <p className="text-sm text-on-surface-variant">{title}</p>
      {action}
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn('flex justify-center py-10', className)}>
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
    </div>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4">
      <div className="animate-fade rounded-full bg-on-surface px-4 py-2 text-sm font-medium text-on-primary shadow-float">
        {message}
      </div>
    </div>
  )
}
