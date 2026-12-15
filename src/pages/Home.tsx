import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, startOfWeek } from 'date-fns'
import { Apple, ChevronRight, Plus, ShoppingBasket, UserRound } from 'lucide-react'
import { useBabies, useFoods, useMeals, useShoppingList } from '@/data/hooks'
import { useAuth } from '@/state/AuthProvider'
import { foodName, useI18n } from '@/i18n'
import { ageInMonths, fmtDate, fmtDayLabel, toISODate } from '@/lib/format'
import { MEAL_TYPES, STATUS_CLASS } from '@/lib/constants'
import type { Meal, MealType } from '@/lib/types'
import { Badge, Button, Card, MealIcon, SectionTitle, Spinner, cn } from '@/components/ui'
import { Page } from '@/components/Layout'
import { MealCard } from '@/components/MealCard'
import { MealSheet } from '@/components/MealSheet'
import { CompleteMealSheet } from '@/components/CompleteMealSheet'
import { ShoppingSheet } from '@/components/ShoppingSheet'

/** Monday-first week: a day is picked here and the meals below follow it. */
function WeekStrip({
  days, today, selected, onSelect,
}: {
  days: { iso: string; label: string; day: number; done: boolean }[]
  today: string
  selected: string
  onSelect: (iso: string) => void
}) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((d) => {
        const isSelected = d.iso === selected
        const isToday = d.iso === today
        return (
          <button
            key={d.iso}
            type="button"
            onClick={() => onSelect(d.iso)}
            aria-pressed={isSelected}
            className={cn(
              'flex flex-col items-center gap-1 rounded-md py-2',
              'transition-colors duration-150 ease-state',
              isSelected
                ? 'bg-primary text-on-primary'
                : 'bg-surface-variant text-on-surface-variant hover:bg-primary-container',
              // Today keeps a mark of its own, so it is never lost.
              !isSelected && isToday && 'text-primary ring-1 ring-primary',
            )}
          >
            <span className="text-[11px] font-medium">{d.label}</span>
            <span className="text-sm font-medium tabular-nums">{d.day}</span>
            <span
              className={cn(
                'h-1 w-1 rounded-full',
                d.done ? (isSelected ? 'bg-on-primary' : 'bg-primary') : 'bg-transparent',
              )}
            />
          </button>
        )
      })}
    </div>
  )
}

export function Home() {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { data: babies } = useBabies()
  const { data: foods = [], isLoading: foodsLoading } = useFoods()
  const { data: shopping = [] } = useShoppingList()

  const today = toISODate(new Date())
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const weekStartISO = toISODate(weekStart)
  const horizon = toISODate(addDays(new Date(), 7))
  const { data: meals = [], isLoading } = useMeals(weekStartISO, horizon)

  const [selected, setSelected] = useState(today)
  const [sheet, setSheet] = useState<null | { meal?: Meal; type?: MealType; date?: string }>(null)
  const [completing, setCompleting] = useState<Meal | null>(null)
  const [shoppingOpen, setShoppingOpen] = useState(false)

  const dayMeals = useMemo(() => meals.filter((m) => m.date === selected), [meals, selected])
  const loggedThatDay = dayMeals.filter((m) => m.status === 'completed').length

  const upcoming = useMemo(
    () => meals.filter((m) => m.date > today && m.status === 'planned').slice(0, 3),
    [meals, today],
  )

  const week = useMemo(() => {
    const doneDates = new Set(meals.filter((m) => m.status === 'completed').map((m) => m.date))
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i)
      const iso = toISODate(d)
      return {
        iso,
        label: fmtDate(iso, lang, 'EEE'),
        day: d.getDate(),
        done: doneDates.has(iso),
      }
    })
  }, [meals, weekStart, lang])

  const tried = foods.filter((f) => f.status !== 'not_introduced').length
  const fresh = foods.filter((f) => f.first_introduced_at && f.first_introduced_at >= weekStartISO).length

  /** Most recently introduced first; the status shown is the one a parent set. */
  const recent = useMemo(
    () => foods
      .filter((f) => f.first_introduced_at)
      .sort((a, b) => (b.first_introduced_at ?? '').localeCompare(a.first_introduced_at ?? ''))
      .slice(0, 3),
    [foods],
  )

  const pendingShopping = shopping.filter((i) => !i.checked).length
  // Home is about the household, not about one child: everybody who eats
  // here is named, each with their own age.
  const who = babies.map((b) => {
    const m = ageInMonths(b.birth_date)
    return m === null ? b.name : `${b.name} (${t('home.ageMonths', { n: m })})`
  }).join(' · ')
  const subtitle = [fmtDayLabel(today, lang, t), who].filter(Boolean).join(' · ')

  return (
    <Page
      title={t('home.hello', { name: profile?.display_name || '' })}
      subtitle={subtitle}
      right={
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setShoppingOpen(true)}
            aria-label={t('home.shoppingList')}
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-surface text-on-surface ring-1 ring-outline-variant transition-colors duration-150 ease-state hover:bg-primary-container"
          >
            <ShoppingBasket size={19} />
            {pendingShopping > 0 && (
              <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-medium tabular-nums text-on-primary">
                {pendingShopping}
              </span>
            )}
          </button>
          <button
            onClick={() => navigate('/profile')}
            aria-label={t('profile.title')}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant transition-colors duration-150 ease-state hover:bg-primary-container"
          >
            <UserRound size={19} />
          </button>
        </div>
      }
    >
      {/*
        Texto algo menor y menos aire a los lados para que «Registrar
        comida» quepa en una línea. La altura de 48 px no se toca: son los
        dos botones que se tocan con el pulgar y un niño en el otro brazo.
        Si una traducción no cabe, vuelve a partirse, que es lo correcto.
      */}
      <section aria-label={t('home.quickActions')} className="grid grid-cols-2 gap-2">
        <Button compact onClick={() => setSheet({ type: 'lunch' })}>
          <Plus size={17} /> {t('home.logMeal')}
        </Button>
        <Button variant="secondary" compact onClick={() => navigate('/foods?new=1')}>
          <Apple size={17} /> {t('home.newFood')}
        </Button>
      </section>

      <section aria-label={t('home.thisWeek')}>
        <Card className="flex flex-col gap-4 p-4">
          <header className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-title-sm text-on-surface">{t('home.thisWeek')}</h2>
              <p className="text-sm tabular-nums text-on-surface-variant">
                {/*
                  Sin ninguno nuevo, la frase sobraba por la mitad: se
                  partía en dos líneas, se metía debajo del enlace del
                  planificador y encima anunciaba un cero cada semana que
                  no se estrena nada, que son muchas.
                */}
                {t(fresh ? 'home.weekSummary' : 'home.weekSummaryNone', { tried, fresh })}
              </p>
            </div>
            <button
              onClick={() => navigate('/planner')}
              className="shrink-0 rounded-sm px-2 py-2 text-sm font-medium text-primary transition-colors duration-150 ease-state hover:bg-primary-container"
            >
              {t('nav.planner')}
            </button>
          </header>
          <WeekStrip days={week} today={today} selected={selected} onSelect={setSelected} />
          {selected !== today && (
            <button
              onClick={() => setSelected(today)}
              className="-mt-1 self-center rounded-full px-3 py-1 text-sm font-medium text-primary transition-colors duration-150 ease-state hover:bg-primary-container"
            >
              {t('home.backToToday')}
            </button>
          )}
        </Card>
      </section>

      <section>
        <SectionTitle
          action={
            dayMeals.length > 0 && (
              <span className="text-sm tabular-nums text-on-surface-variant">
                {t('home.loggedCount', { done: loggedThatDay, total: dayMeals.length })}
              </span>
            )
          }
        >
          {t('home.mealsOf', { day: fmtDayLabel(selected, lang, t) })}
        </SectionTitle>
        {isLoading ? (
          <Spinner />
        ) : (
          <div className="space-y-2.5">
            {MEAL_TYPES.map((type) => {
              const forType = dayMeals.filter((m) => m.meal_type === type)
              if (forType.length === 0) {
                return (
                  <button
                    key={type}
                    onClick={() => setSheet({ type, date: selected })}
                    className="flex w-full items-center gap-3 rounded-lg border border-dashed border-outline-variant bg-surface/50 px-4 py-3 text-left transition-colors duration-150 ease-state hover:bg-surface"
                  >
                    <MealIcon type={type} />
                    <span className="flex-1 text-sm font-medium text-on-surface-variant">{t('meal.' + type)}</span>
                    <Plus size={18} className="text-muted" />
                  </button>
                )
              }
              return forType.map((m) => (
                <MealCard key={m.id} meal={m} onComplete={setCompleting} onEdit={(meal) => setSheet({ meal })} />
              ))
            })}
          </div>
        )}
      </section>

      <section>
        <SectionTitle
          action={
            <button
              onClick={() => navigate('/foods')}
              className="text-sm font-medium text-primary"
            >
              {t('common.viewAll')}
            </button>
          }
        >
          {t('home.recentIntroductions')}
        </SectionTitle>
        {foodsLoading ? (
          <Spinner />
        ) : recent.length === 0 ? (
          <Card className="px-4 py-5 text-center text-sm text-on-surface-variant">
            {t('home.noIntroductions')}
          </Card>
        ) : (
          <Card className="divide-y divide-outline-variant">
            {recent.map((f) => (
              <button
                key={f.id}
                onClick={() => navigate(`/foods/${f.id}`)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-title-sm text-on-surface">{foodName(f, lang)}</p>
                  <p className="truncate text-sm text-on-surface-variant">
                    {t('home.firstTried', { date: fmtDate(f.first_introduced_at!, lang) })}
                  </p>
                </div>
                <Badge className={STATUS_CLASS[f.status]}>{t('status.' + f.status)}</Badge>
              </button>
            ))}
          </Card>
        )}
      </section>

      {selected === today && upcoming.length > 0 && (
        <section>
          <SectionTitle>{t('home.upcoming')}</SectionTitle>
          <div className="space-y-2.5">
            {upcoming.map((m) => (
              <MealCard
                key={m.id}
                meal={m}
                showDate={fmtDayLabel(m.date, lang, t)}
                onEdit={(meal) => setSheet({ meal })}
              />
            ))}
          </div>
        </section>
      )}

      <button
        onClick={() => setShoppingOpen(true)}
        className="flex w-full items-center gap-3 rounded-lg bg-secondary-container px-4 py-4 text-left transition-colors duration-150 ease-state hover:brightness-[.98]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface/70 text-on-secondary-container">
          <ShoppingBasket size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-title-sm text-on-secondary-container">{t('home.shoppingCard')}</span>
          <span className="block truncate text-sm text-on-secondary-container/80">
            {pendingShopping > 0 ? t('home.shoppingPending', { n: pendingShopping }) : t('home.shoppingEmpty')}
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-on-secondary-container" />
      </button>

      <MealSheet
        open={!!sheet}
        onClose={() => setSheet(null)}
        meal={sheet?.meal}
        defaultDate={sheet?.meal?.date ?? sheet?.date ?? today}
        defaultType={sheet?.type}
      />
      <CompleteMealSheet open={!!completing} onClose={() => setCompleting(null)} meal={completing} />
      <ShoppingSheet open={shoppingOpen} onClose={() => setShoppingOpen(false)} />
    </Page>
  )
}
