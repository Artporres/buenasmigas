import { Children, createContext, isValidElement, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ButtonHTMLAttributes, ChangeEvent, InputHTMLAttributes, ReactNode,
  SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Check, ChevronDown, Star, X } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePhotoUrl } from '@/lib/photos'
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

/**
 * `compact` keeps the 48 px a thumb needs and only takes in the sides and
 * the type, for a long label that would otherwise wrap. It is a prop and
 * not a className because `cn` above merely joins: a `px-3` passed from
 * outside does not beat the `px-4` in here, the style sheet decides, and
 * the one that loses is whichever Tailwind happened to write first.
 */
export function Button({
  variant = 'primary', className, size = 'md', compact, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
   { variant?: Variant; size?: 'sm' | 'md'; compact?: boolean }) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium',
        // An icon beside a label is a flex item like any other, so a label
        // that wraps to two or three lines squeezes it sideways until it is
        // a smear. It has one size and keeps it.
        '[&>svg]:shrink-0',
        'transition-colors duration-150 ease-state',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        'focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none',
        size === 'sm' ? 'min-h-[36px] px-3 py-1.5 text-sm'
          : compact ? 'min-h-[48px] px-3 py-2.5 text-sm'
          : 'min-h-[48px] px-4 py-2.5 text-[15px]',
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

const FieldLabel = createContext<string | undefined>(undefined)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-on-surface-variant">{label}</span>
      <FieldLabel.Provider value={label}>{children}</FieldLabel.Provider>
      {hint && <span className="mt-1 block text-xs text-on-surface-variant">{hint}</span>}
    </label>
  )
}

// 16 px exactos, y no 15: por debajo de eso Safari en iOS hace zoom al
// enfocar un campo y deja la pantalla torcida. Antes lo imponía una regla
// suelta en index.css, fuera de capa, que de paso anulaba el tamaño de
// letra de TODOS los botones. La regla volvió a su capa, así que el motivo
// vive aquí, donde se ve al leer el componente.
const inputBase =
  'w-full rounded-md border-0 bg-surface-variant px-3 py-2.5 text-[16px] text-on-surface ' +
  'ring-1 ring-outline-variant placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary'

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn(inputBase, className)} />
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} rows={p.rows ?? 3} className={cn(inputBase, 'resize-y', className)} />
}

type Option = { value: string; label: string; image?: string; disabled?: boolean }

/** An option's label may be written in pieces: "{emoji} {name}" is an array. */
function labelOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(labelOf).join('')
  return ''
}

/** The <option> children a caller wrote, read as plain data. */
function readOptions(children: ReactNode): Option[] {
  const out: Option[] = []
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return
    const p = child.props as {
      value?: string | number
      children?: ReactNode
      disabled?: boolean
      'data-image'?: string | null
    }
    out.push({
      value: String(p.value ?? ''),
      label: labelOf(p.children).trim(),
      image: p['data-image'] ?? undefined,
      disabled: p.disabled,
    })
  })
  return out
}

/** Accents are a spelling detail when you are searching, not a difference. */
function plain(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/**
 * The list of choices, in our own clothes. It goes through a portal so it is
 * never trapped inside the sheet that opened it, and it swallows Escape so
 * closing the list does not also close that sheet.
 */
function OptionSheet({
  title, options, value, onPick, onClose,
}: {
  title: string
  options: Option[]
  value: string
  onPick: (v: string) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const chosen = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    chosen.current?.scrollIntoView({ block: 'center' })
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey, true)
    }
  }, [onClose])

  const searchable = options.length > 12
  const shown = query ? options.filter((o) => plain(o.label).includes(plain(query))) : options

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <div className="animate-fade absolute inset-0 bg-on-surface/35" onClick={onClose} />
      <div className="animate-sheet relative flex max-h-[80vh] w-full flex-col rounded-t-2xl bg-background shadow-float sm:max-w-sm sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
          <h3 className="font-display text-title-sm text-on-surface">{title}</h3>
          <button
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-150 ease-state hover:bg-surface-variant"
          >
            <X size={20} />
          </button>
        </div>
        {searchable && (
          <div className="border-b border-outline-variant px-4 py-2.5">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('common.search')}
            />
          </div>
        )}
        <div role="listbox" aria-label={title} className="safe-bottom flex-1 overflow-y-auto p-2">
          {shown.map((o) => {
            const on = o.value === value
            return (
              <button
                key={o.value}
                ref={on ? chosen : undefined}
                role="option"
                aria-selected={on}
                disabled={o.disabled}
                onClick={() => onPick(o.value)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-[15px]',
                  'transition-colors duration-150 ease-state disabled:opacity-50',
                  on ? 'bg-primary-container font-medium text-on-primary-container' : 'text-on-surface hover:bg-surface-variant',
                )}
              >
                <OptionImage src={o.image} className="h-9 w-9 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">{o.label}</span>
                {on && <Check size={17} className="shrink-0 text-primary" />}
              </button>
            )
          })}
          {shown.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-on-surface-variant">{t('common.noMatches')}</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/**
 * The picture next to an option. It may be one that ships with the app or a
 * photo of the family's, which lives in a private bucket and has to be
 * signed; this is the one place that difference shows up in a form.
 */
function OptionImage({ src, className }: { src?: string; className?: string }) {
  const url = usePhotoUrl(src)
  if (!src) return null
  if (!url) return <span className={cn(className, 'bg-surface-variant')} />
  return <img src={url} alt="" loading="lazy" className={className} />
}

/**
 * Looks like a field, opens like one of our sheets. The native control hands
 * iOS its grey wheel, which is the one place the app stops looking like itself.
 * The props are the old ones, so every caller stayed as it was.
 */
export function Select({ className, value, onChange, children, disabled }: SelectHTMLAttributes<HTMLSelectElement>) {
  const { t } = useI18n()
  const fieldLabel = useContext(FieldLabel)
  const [open, setOpen] = useState(false)
  const options = useMemo(() => readOptions(children), [children])
  const current = String(value ?? '')
  const shown = options.find((o) => o.value === current)

  return (
    <span className="relative block">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(inputBase, 'flex items-center justify-between gap-2 text-left disabled:opacity-50', className)}
      >
        <OptionImage src={shown?.image} className="h-6 w-6 shrink-0 rounded-md object-cover" />
        <span className="min-w-0 flex-1 truncate">{shown?.label ?? ''}</span>
        <ChevronDown size={16} aria-hidden className="shrink-0 text-on-surface-variant" />
      </button>
      {open && (
        <OptionSheet
          title={fieldLabel ?? t('common.choose')}
          options={options}
          value={current}
          onClose={() => setOpen(false)}
          onPick={(v) => {
            setOpen(false)
            onChange?.({ target: { value: v } } as ChangeEvent<HTMLSelectElement>)
          }}
        />
      )}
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
    <div className={cn('flex items-center', compact ? '-ml-1.5' : 'gap-1')} role="radiogroup" aria-label={label}>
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
            // En la tarjeta el dedo tiene 36 px, pero la fila sigue
            // midiendo 28 de alto: el margen negativo deja que el área
            // táctil se meta en el aire de arriba y abajo, donde no hay
            // nada más que tocar. Se puntúa con una mano y el niño en la
            // otra, y antes eran 28 px pegados unos a otros.
            compact ? 'h-9 w-9 -my-1' : 'h-11 w-11',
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
