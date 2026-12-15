import { useMemo, useState } from 'react'
import { addDays, addWeeks, format, isSameDay, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, ListPlus, Plus, ShoppingBasket, Sparkles } from 'lucide-react'
import { statusOf, useFoodStatuses, useMeals } from '@/data/hooks'
import { useBabyContext } from '@/state/BabyProvider'
import { foodName, useI18n } from '@/i18n'
import { fmtDayLabel, locales, toISODate } from '@/lib/format'
import { MEAL_TYPES } from '@/lib/constants'
import type { Meal, MealType } from '@/lib/types'
import { Button, Card, MealIcon, Spinner, cn } from '@/components/ui'
import { Page } from '@/components/Layout'
import { MealCard } from '@/components/MealCard'
import { MealSheet } from '@/components/MealSheet'
import { CompleteMealSheet } from '@/components/CompleteMealSheet'
import { ShoppingSheet } from '@/components/ShoppingSheet'
import { PlanShoppingSheet } from '@/components/PlanShoppingSheet'
import { SuggestMenuSheet } from '@/components/SuggestMenuSheet'
import { StatusDot } from '@/components/FoodPicker'

export function Planner() {
  const { t, lang } = useI18n()
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [view, setView] = useState<'week' | 'day'>('week')
  const [selected, setSelected] = useState(() => toISODate(new Date()))
  const [sheet, setSheet] = useState<null | { meal?: Meal; date: string; type?: MealType }>(null)
  const [completing, setCompleting] = useState<Meal | null>(null)
  const [shopping, setShopping] = useState(false)
  const [toShopping, setToShopping] = useState(false)
  const [suggest, setSuggest] = useState(false)

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(anchor, i)),
    [anchor],
  )
  const from = toISODate(days[0])
  const to = toISODate(days[6])
  const { data: meals = [], isLoading } = useMeals(from, to)

  const byDay = useMemo(() => {
    const map = new Map<string, Meal[]>()
    for (const m of meals) {
      const list = map.get(m.date) ?? []
      list.push(m)
      map.set(m.date, list)
    }
    return map
  }, [meals])

  /**
   * How many planned foods somebody at the table has never had. With
   * brothers or sisters a plate can be new to one of them and old to the
   * other, so a food counts if it is new to any child it is planned for.
   */
  const { babies } = useBabyContext()
  const { data: statuses } = useFoodStatuses()
  const newToSomeone = useMemo(() => {
    let n = 0
    for (const meal of byDay.get(selected) ?? []) {
      const eaters = meal.baby_id ? [meal.baby_id] : babies.map((b) => b.id)
      for (const item of meal.meal_items ?? []) {
        if (item.kind !== 'planned') continue
        if (eaters.some((b) => statusOf(statuses, b, item.food_id) === 'not_introduced')) n += 1
      }
    }
    return n
  }, [byDay, selected, babies, statuses])

  const dateLocale = lang === 'es' ? locales.es : locales.en
  const rangeLabel =
    format(days[0], 'd MMM', { locale: dateLocale }) + ' – ' +
    format(days[6], 'd MMM', { locale: dateLocale })

  return (
    <Page
      title={t('planner.title')}
      subtitle={rangeLabel}
      right={
        <button
          onClick={() => setShopping(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant"
        >
          <ShoppingBasket size={18} />
        </button>
      }
    >
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setAnchor(addWeeks(anchor, -1))}>
          <ChevronLeft size={16} />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={() => {
            setAnchor(startOfWeek(new Date(), { weekStartsOn: 1 }))
            setSelected(toISODate(new Date()))
          }}
        >
          {t('planner.thisWeek')}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setAnchor(addWeeks(anchor, 1))}>
          <ChevronRight size={16} />
        </Button>
        <div className="flex overflow-hidden rounded-xl ring-1 ring-outline-variant">
          {(['week', 'day'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn('px-3 py-1.5 text-xs font-bold transition',
                view === v ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface-variant')}
            >
              {t('planner.' + v + 'View')}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => setSuggest(true)}>
          <Sparkles size={17} /> {t('suggest.button')}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => setToShopping(true)}>
          <ListPlus size={17} /> {t('planner.toShopping')}
        </Button>
      </div>

      {isLoading ? (
        <Spinner />
      ) : view === 'week' ? (
        <div className="space-y-2">
          {days.map((d) => {
            const iso = toISODate(d)
            const dayMeals = byDay.get(iso) ?? []
            const isToday = isSameDay(d, new Date())
            return (
              <Card key={iso} className={cn('p-3', isToday && 'ring-2 ring-primary')}>
                <button
                  onClick={() => { setSelected(iso); setView('day') }}
                  className="mb-2 flex w-full items-baseline justify-between"
                >
                  <span className={cn('font-display text-sm font-semibold capitalize',
                    isToday ? 'text-primary' : 'text-on-surface')}>
                    {format(d, 'EEEE', { locale: dateLocale })}
                  </span>
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {format(d, 'd MMM', { locale: dateLocale })}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  {MEAL_TYPES.map((type) => {
                    const m = dayMeals.find((x) => x.meal_type === type)
                    return (
                      <button
                        key={type}
                        onClick={() => setSheet(m ? { meal: m, date: iso } : { date: iso, type })}
                        className={cn(
                          'flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-xs ring-1 transition',
                          m
                            ? m.status === 'completed'
                              ? 'bg-primary-container ring-primary-container'
                              : 'bg-secondary-container/60 ring-secondary-container'
                            : 'border-dashed bg-surface ring-outline-variant',
                        )}
                      >
                        <MealIcon type={type} size={15} />
                        <span className={cn('min-w-0 flex-1 truncate font-semibold',
                          m ? 'text-on-surface' : 'text-muted')}>
                          {m ? (m.name || t('meal.' + type)) : t('planner.empty')}
                        </span>
                        {!m && <Plus size={13} className="shrink-0 text-muted" />}
                      </button>
                    )
                  })}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4">
            {days.map((d) => {
              const iso = toISODate(d)
              const on = iso === selected
              return (
                <button
                  key={iso}
                  onClick={() => setSelected(iso)}
                  className={cn(
                    'flex w-14 shrink-0 flex-col items-center rounded-2xl py-2 text-xs font-bold ring-1 transition',
                    on ? 'bg-primary text-on-primary ring-primary' : 'bg-surface text-on-surface-variant ring-outline-variant',
                  )}
                >
                  <span className="uppercase opacity-70">{format(d, 'EEE', { locale: dateLocale })}</span>
                  <span className="text-lg">{format(d, 'd')}</span>
                </button>
              )
            })}
          </div>

          <p className="px-1 text-sm font-bold capitalize text-on-surface-variant">
            {fmtDayLabel(selected, lang, t)}
          </p>

          <div className="space-y-2.5">
            {MEAL_TYPES.map((type) => {
              const m = (byDay.get(selected) ?? []).find((x) => x.meal_type === type)
              if (!m) {
                return (
                  <button
                    key={type}
                    onClick={() => setSheet({ date: selected, type })}
                    className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-outline-variant bg-surface/50 px-3 py-3 text-left"
                  >
                    <MealIcon type={type} />
                    <span className="flex-1 text-sm font-semibold text-on-surface-variant">{t('meal.' + type)}</span>
                    <Plus size={18} className="text-muted" />
                  </button>
                )
              }
              return (
                <div key={type} className="space-y-1">
                  <MealCard
                    meal={m}
                    onComplete={setCompleting}
                    onEdit={(meal) => setSheet({ meal, date: meal.date })}
                  />
                  {m.status === 'completed' && (m.meal_items ?? []).some((i) => i.kind === 'planned') && (
                    <div className="px-3 text-[11px] text-on-surface-variant">
                      {t('meal.plannedFoods')}:{' '}
                      {(m.meal_items ?? [])
                        .filter((i) => i.kind === 'planned')
                        .map((i) => foodName(i.foods, lang))
                        .join(', ')}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {newToSomeone > 0 && (
            <p className="flex items-center gap-2 rounded-xl bg-info-container px-3 py-2 text-xs text-on-info-container ring-1 ring-info-container">
              <StatusDot status="not_introduced" />
              {t('planner.notIntroducedHint', { n: newToSomeone })}
            </p>
          )}
        </div>
      )}

      <MealSheet
        open={!!sheet}
        onClose={() => setSheet(null)}
        meal={sheet?.meal}
        defaultDate={sheet?.date ?? selected}
        defaultType={sheet?.type}
      />
      <CompleteMealSheet open={!!completing} onClose={() => setCompleting(null)} meal={completing} />
      <ShoppingSheet open={shopping} onClose={() => setShopping(false)} />
      <SuggestMenuSheet
        open={suggest}
        onClose={() => setSuggest(false)}
        days={days.map(toISODate)}
        selectedDay={selected}
      />

      <PlanShoppingSheet open={toShopping} onClose={() => setToShopping(false)} meals={meals} />
    </Page>
  )
}
