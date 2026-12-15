import { useEffect, useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { useShoppingList, useShoppingMutations } from '@/data/hooks'
import { foodName, useI18n } from '@/i18n'
import type { Food, Meal } from '@/lib/types'
import { Button, Sheet, cn } from './ui'
import { FoodAvatar } from './FoodPicker'
import { useToast } from './Toast'

interface Candidate {
  food_id: string
  food: Food
  label: string
  meals: number
}

/**
 * Everything planned for the week that is not already waiting in the list.
 * Only `planned` meals and their `planned` items count: once a meal is done,
 * the shopping for it has happened.
 *
 * No amounts. The list says what to buy, not how much: how much depends on
 * how many children, how old they are and what is already in the fridge, and
 * a family knows all three better than this app does.
 */
export function collectPlannedFoods(meals: Meal[], lang: 'en' | 'es'): Candidate[] {
  const byFood = new Map<string, Candidate>()
  for (const meal of meals) {
    if (meal.status !== 'planned') continue
    for (const item of meal.meal_items ?? []) {
      if (item.kind !== 'planned' || !item.foods) continue
      const found = byFood.get(item.food_id)
      const entry = found ?? {
        food_id: item.food_id,
        food: item.foods,
        label: foodName(item.foods, lang),
        meals: 0,
      }
      entry.meals += 1
      byFood.set(item.food_id, entry)
    }
  }
  return [...byFood.values()].sort((a, b) => a.label.localeCompare(b.label))
}

export function PlanShoppingSheet({
  open, onClose, meals,
}: {
  open: boolean
  onClose: () => void
  meals: Meal[]
}) {
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data: list = [] } = useShoppingList()
  const { add } = useShoppingMutations()
  const [skipped, setSkipped] = useState<Set<string>>(new Set())

  /** Already waiting to be bought; a ticked item means it was bought, so it may come back. */
  const pendingFoodIds = useMemo(
    () => new Set(list.filter((i) => !i.checked && i.food_id).map((i) => i.food_id as string)),
    [list],
  )

  const all = useMemo(() => collectPlannedFoods(meals, lang), [meals, lang])
  const candidates = useMemo(
    () => all.filter((c) => !pendingFoodIds.has(c.food_id)),
    [all, pendingFoodIds],
  )
  const alreadyIn = all.length - candidates.length

  useEffect(() => { if (open) setSkipped(new Set()) }, [open])

  const chosen = candidates.filter((c) => !skipped.has(c.food_id))

  function toggle(id: string) {
    setSkipped((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('planShopping.title')}
      footer={
        <Button
          className="w-full"
          disabled={chosen.length === 0 || add.isPending}
          onClick={async () => {
            await add.mutateAsync(chosen.map((c) => ({
              label: c.label,
              food_id: c.food_id,
            })))
            toast.show(t('planShopping.added', { n: chosen.length }))
            onClose()
          }}
        >
          {add.isPending ? t('common.saving') : t('planShopping.add', { n: chosen.length })}
        </Button>
      }
    >
      <div className="space-y-3">
        <p className="rounded-xl bg-primary-container px-3 py-2 text-sm text-on-primary-container">
          {t('planShopping.help')}
        </p>

        {alreadyIn > 0 && (
          <p className="text-sm text-on-surface-variant">
            {t('planShopping.alreadyIn', { n: alreadyIn })}
          </p>
        )}

        {candidates.length === 0 ? (
          <p className="py-8 text-center text-sm text-on-surface-variant">
            {t('planShopping.none')}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {candidates.map((c) => {
              const on = !skipped.has(c.food_id)
              return (
                <li key={c.food_id}>
                  <button
                    onClick={() => toggle(c.food_id)}
                    className="flex w-full items-center gap-3 rounded-md bg-surface px-3 py-2.5 text-left ring-1 ring-outline-variant"
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ring-1 transition-colors duration-150 ease-state',
                        on ? 'bg-primary text-on-primary ring-primary' : 'bg-surface text-transparent ring-outline-variant',
                      )}
                    >
                      <Check size={15} strokeWidth={3} />
                    </span>
                    <FoodAvatar food={c.food} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] text-on-surface">{c.label}</span>
                      <span className="block truncate text-xs text-on-surface-variant">
                        {t('planShopping.inMeals', { n: c.meals })}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Sheet>
  )
}
