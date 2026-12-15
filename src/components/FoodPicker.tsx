import { useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useFoods } from '@/data/hooks'
import { foodName, useI18n } from '@/i18n'
import type { Food, FoodCategory, FoodStatus } from '@/lib/types'
import { CATEGORY_CLASS, CATEGORY_EMOJI, FOOD_CATEGORIES, STATUS_CLASS, STATUS_DOT } from '@/lib/constants'
import { pictureFor } from '@/lib/images'
import { usePhotoUrl } from '@/lib/photos'
import { Badge, Button, Chip, Input, Sheet, cn } from './ui'

/**
 * How a food stands with this child, said by shape as much as by colour.
 *
 * On a meal card the chips carry no words, so this mark is the only thing
 * on screen saying whether a food is settled or still being watched. Colour
 * alone would keep that from the one person in twelve who cannot separate
 * green from amber, so the outline says it too: an empty ring for what has
 * not been tried, half filled once it has, solid when it sat well, and a
 * triangle for what you are keeping an eye on.
 *
 * Pass `label` wherever no words sit beside it, so a screen reader has
 * something to read; leave it out next to the status text, which already
 * says it.
 */
export function StatusDot({ status, className, label }: {
  status: FoodStatus; className?: string; label?: string
}) {
  return (
    <svg
      viewBox="0 0 10 10"
      className={cn('inline-block h-2.5 w-2.5 shrink-0', STATUS_DOT[status], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {status === 'needs_review' ? (
        <path d="M5 0.6 9.4 9.2 0.6 9.2Z" fill="currentColor" />
      ) : (
        <>
          <circle
            cx="5" cy="5" r="4" strokeWidth="2" stroke="currentColor"
            fill={status === 'well_tolerated' ? 'currentColor' : 'none'}
          />
          {status === 'introduced' && <path d="M5 1a4 4 0 0 1 0 8Z" fill="currentColor" />}
        </>
      )}
    </svg>
  )
}

export function StatusBadge({ status }: { status: FoodStatus }) {
  const { t } = useI18n()
  return (
    <Badge className={STATUS_CLASS[status]}>
      <StatusDot status={status} />
      {t('status.' + status)}
    </Badge>
  )
}

/** The group's own picture in a chip, or its emoji while there is none. */
export function CategoryMark({ cat, size = 18 }: { cat: string; size?: number }) {
  const src = pictureFor('category', cat)
  if (!src) return <span>{CATEGORY_EMOJI[cat as keyof typeof CATEGORY_EMOJI]}</span>
  return (
    <img
      src={src} alt="" width={size} height={size} loading="lazy"
      className="shrink-0 rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  )
}

export function FoodAvatar({
  food, size = 36,
}: {
  food: Pick<Food, 'image_url' | 'category'> & { name_en?: string }
  size?: number
}) {
  // A photo the family took, then the picture that ships with the app for this
  // food, then one for its whole group, then the emoji.
  const src = usePhotoUrl(food.image_url)
    ?? pictureFor('food', food.name_en)
    ?? pictureFor('category', food.category)
  if (src) {
    return (
      <img
        src={src}
        alt=""
        style={{ width: size, height: size }}
        className="shrink-0 rounded-md object-cover ring-1 ring-outline-variant"
      />
    )
  }
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md ring-1 ring-outline-variant',
        CATEGORY_CLASS[food.category],
      )}
    >
      {CATEGORY_EMOJI[food.category]}
    </div>
  )
}

export interface PickedFood { food_id: string; quantity?: string | null }

export function FoodPickerSheet({
  open, onClose, selectedIds, onToggle,
}: {
  open: boolean
  onClose: () => void
  selectedIds: string[]
  onToggle: (foodId: string) => void
}) {
  const { t, lang } = useI18n()
  const { data: foods = [] } = useFoods()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<FoodCategory | 'all'>('all')

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return foods.filter((f) => {
      if (cat !== 'all' && f.category !== cat) return false
      if (!needle) return true
      return (f.name_en + ' ' + f.name_es).toLowerCase().includes(needle)
    })
  }, [foods, q, cat])

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('meal.ingredients')}
      footer={
        <Button className="w-full" onClick={onClose}>
          {t('common.done')} · {t('common.selected', { n: selectedIds.length })}
        </Button>
      }
    >
      <div className="relative mb-3">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
        <Input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('food.searchPlaceholder')}
          className="pl-9"
        />
      </div>
      <div className="no-bar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={cat === 'all'} onClick={() => setCat('all')}>{t('common.all')}</Chip>
        {FOOD_CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            <span className="inline-flex items-center gap-1.5">
              <CategoryMark cat={c} size={16} />
              {t('category.' + c)}
            </span>
          </Chip>
        ))}
      </div>
      <ul className="space-y-1.5">
        {list.map((f) => {
          const on = selectedIds.includes(f.id)
          return (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => onToggle(f.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ring-1 transition',
                  on ? 'bg-primary-container ring-primary' : 'bg-surface ring-outline-variant',
                )}
              >
                <FoodAvatar food={f} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-on-surface">
                    {foodName(f, lang)}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <StatusDot status={f.status} />
                    {t('status.' + f.status)}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full ring-1',
                    on ? 'bg-primary text-on-primary ring-primary' : 'bg-surface text-muted ring-outline-variant',
                  )}
                >
                  <Plus size={15} className={on ? 'rotate-45' : ''} />
                </span>
              </button>
            </li>
          )
        })}
        {!list.length && (
          <li className="py-8 text-center text-sm text-on-surface-variant">{t('common.empty')}</li>
        )}
      </ul>
    </Sheet>
  )
}

/** Selected ingredients with optional quantities, plus a button to open the picker. */
export function FoodSelector({
  value, onChange, withQuantity = true, label,
}: {
  value: PickedFood[]
  onChange: (v: PickedFood[]) => void
  withQuantity?: boolean
  label?: string
}) {
  const { t, lang } = useI18n()
  const { data: foods = [] } = useFoods()
  const [open, setOpen] = useState(false)
  const byId = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods])

  const notIntroduced = value.filter((v) => byId.get(v.food_id)?.status === 'not_introduced').length

  function toggle(foodId: string) {
    onChange(
      value.some((v) => v.food_id === foodId)
        ? value.filter((v) => v.food_id !== foodId)
        : [...value, { food_id: foodId, quantity: null }],
    )
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-semibold text-on-surface-variant">{label ?? t('meal.ingredients')}</span>
        <Button size="sm" variant="secondary" type="button" onClick={() => setOpen(true)}>
          <Plus size={15} /> {t('common.add')}
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="rounded-xl bg-surface-variant px-3 py-3 text-center text-sm text-on-surface-variant">
          {t('common.none')}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {value.map((item) => {
            const f = byId.get(item.food_id)
            if (!f) return null
            return (
              <li key={item.food_id} className="flex items-center gap-2 rounded-xl bg-surface px-2.5 py-2 ring-1 ring-outline-variant">
                <FoodAvatar food={f} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-on-surface">{foodName(f, lang)}</span>
                  <span className="flex items-center gap-1 text-[11px] text-on-surface-variant">
                    <StatusDot status={f.status} />{t('status.' + f.status)}
                  </span>
                </span>
                {withQuantity && (
                  <input
                    value={item.quantity ?? ''}
                    onChange={(e) =>
                      onChange(value.map((v) =>
                        v.food_id === item.food_id ? { ...v, quantity: e.target.value } : v))
                    }
                    placeholder={t('meal.quantityPlaceholder')}
                    className="w-28 rounded-lg bg-surface-variant px-2 py-1 text-xs ring-1 ring-outline-variant placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggle(item.food_id)}
                  className="rounded-full p-1 text-on-surface-variant hover:bg-surface-variant"
                  aria-label={t('common.remove')}
                >
                  <X size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {notIntroduced > 0 && (
        <p className="mt-2 rounded-xl bg-info-container px-3 py-2 text-xs text-on-info-container ring-1 ring-info-container">
          {t('planner.notIntroducedHint', { n: notIntroduced })}
        </p>
      )}

      <FoodPickerSheet
        open={open}
        onClose={() => setOpen(false)}
        selectedIds={value.map((v) => v.food_id)}
        onToggle={toggle}
      />
    </div>
  )
}
