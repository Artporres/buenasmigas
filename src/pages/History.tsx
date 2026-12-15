import { useMemo, useState } from 'react'
import { subMonths } from 'date-fns'
import { SlidersHorizontal } from 'lucide-react'
import { useFoods, useMeals } from '@/data/hooks'
import { useBabyContext } from '@/state/BabyProvider'
import { foodName, useI18n } from '@/i18n'
import { pictureFor } from '@/lib/images'
import { fmtDayLabel, toISODate } from '@/lib/format'
import { FOOD_CATEGORIES, MEAL_TYPES } from '@/lib/constants'
import type { FoodCategory, MealType } from '@/lib/types'
import { Button, Card, Chip, EmptyState, Field, Input, MealIcon, Select, Spinner } from '@/components/ui'
import { Page } from '@/components/Layout'
import { BabyBar } from '@/components/BabyBar'
import { MealCard } from '@/components/MealCard'

export function History() {
  const { t, lang } = useI18n()
  const { data: foods = [] } = useFoods()
  const [from, setFrom] = useState(() => toISODate(subMonths(new Date(), 3)))
  const [to, setTo] = useState(() => toISODate(new Date()))
  const [mealType, setMealType] = useState<MealType | 'all'>('all')
  const [category, setCategory] = useState<FoodCategory | 'all'>('all')
  const [foodId, setFoodId] = useState<string>('')
  const [minRating, setMinRating] = useState<number>(0)
  const [order, setOrder] = useState<'date' | 'rating'>('date')
  const [showFilters, setShowFilters] = useState(false)

  const { data: meals = [], isLoading } = useMeals(from, to, true)

  // This screen follows the switcher, like the rest of the history does. A
  // plate the table shared belongs to both of their stories; one cooked for
  // the other child does not belong to this one's.
  const { babyId } = useBabyContext()

  const list = useMemo(() => {
    return meals
      .filter((m) => {
        if (m.baby_id && m.baby_id !== babyId) return false
        if (mealType !== 'all' && m.meal_type !== mealType) return false
        const items = (m.meal_items ?? []).filter((i) => i.kind === 'actual')
        if (foodId && !items.some((i) => i.food_id === foodId)) return false
        if (category !== 'all' && !items.some((i) => i.foods?.category === category)) return false
        if (minRating > 0 && (m.rating ?? 0) < minRating) return false
        return true
      })
      .sort((a, b) => {
        if (order === 'rating' && (b.rating ?? 0) !== (a.rating ?? 0)) {
          return (b.rating ?? 0) - (a.rating ?? 0)
        }
        return (b.date + (b.completed_at ?? '')).localeCompare(a.date + (a.completed_at ?? ''))
      })
  }, [meals, babyId, mealType, foodId, category, minRating, order])

  const grouped = useMemo(() => {
    const map = new Map<string, typeof list>()
    for (const m of list) {
      const arr = map.get(m.date) ?? []
      arr.push(m)
      map.set(m.date, arr)
    }
    return [...map.entries()]
  }, [list])

  const filtersOn = mealType !== 'all' || category !== 'all' || !!foodId || minRating > 0

  return (
    <Page
      title={t('history.title')}
      below={<BabyBar />}
      subtitle={t('history.results', { n: list.length })}
      right={
        <Button
          size="sm"
          variant={showFilters || filtersOn ? 'primary' : 'secondary'}
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal size={16} />
        </Button>
      }
    >
      {showFilters && (
        <Card className="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('history.from')}>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t('history.to')}>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{t('history.mealType')}</span>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={mealType === 'all'} onClick={() => setMealType('all')}>{t('common.all')}</Chip>
              {MEAL_TYPES.map((m) => (
                <Chip key={m} active={mealType === m} onClick={() => setMealType(m)}>
                  <span className="inline-flex items-center gap-1.5">
                    <MealIcon type={m} size={13} />
                    {t('meal.' + m)}
                  </span>
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{t('meal.rating')}</span>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={minRating === 0} onClick={() => setMinRating(0)}>{t('common.all')}</Chip>
              {[3, 4, 5].map((n) => (
                <Chip key={n} active={minRating === n} onClick={() => setMinRating(n)}>
                  {n === 5 ? t('history.minRatingTop') : t('history.minRating', { n })}
                </Chip>
              ))}
              <Chip active={order === 'rating'} onClick={() => setOrder(order === 'rating' ? 'date' : 'rating')}>
                {t('meal.bestFirst')}
              </Chip>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t('history.category')}>
              <Select value={category} onChange={(e) => setCategory(e.target.value as FoodCategory | 'all')}>
                <option value="all">{t('common.all')}</option>
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c} value={c} data-image={pictureFor('category', c)}>{t('category.' + c)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('history.food')}>
              <Select value={foodId} onChange={(e) => setFoodId(e.target.value)}>
                <option value="">{t('common.all')}</option>
                {foods.map((f) => (
                  <option
                    key={f.id}
                    value={f.id}
                    data-image={f.image_url ?? pictureFor('food', f.name_en) ?? pictureFor('category', f.category)}
                  >
                    {foodName(f, lang)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {filtersOn && (
            <Button
              size="sm"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setMealType('all'); setCategory('all'); setFoodId('')
                setMinRating(0); setOrder('date')
              }}
            >
              {t('history.clearFilters')}
            </Button>
          )}
        </Card>
      )}

      {isLoading ? (
        <Spinner />
      ) : grouped.length === 0 ? (
        <EmptyState title={t('history.empty')} />
      ) : order === 'rating' ? (
        <div className="space-y-2.5">
          {list.map((m) => <MealCard key={m.id} meal={m} showDate={fmtDayLabel(m.date, lang, t)} />)}
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 font-display text-[13px] font-semibold capitalize text-on-surface-variant">
                {fmtDayLabel(date, lang, t)}
              </h2>
              <div className="space-y-2.5">
                {items.map((m) => <MealCard key={m.id} meal={m} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </Page>
  )
}
