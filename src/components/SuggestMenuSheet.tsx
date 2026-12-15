/**
 * «Sugiéreme un menú».
 *
 * It proposes, the family decides. Nothing reaches the planner until they
 * have read the list and pressed the button, and anything they do not want
 * is one tap away from being dropped.
 *
 * It also explains itself. How many different recipes it managed, what it
 * had to repeat and why, which slots it could not fill, and which recipe it
 * left alone because a food in it is in review. A suggestion nobody can
 * argue with is a suggestion nobody can trust.
 */
import { useMemo, useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import {
  useApplySuggestions, useFoodStatuses, useMeals, useRecipes,
} from '@/data/hooks'
import { useBabyContext } from '@/state/BabyProvider'
import { foodName, useI18n } from '@/i18n'
import { locales } from '@/lib/format'
import { MEAL_TYPES } from '@/lib/constants'
import { suggestMenu } from '@/lib/suggest'
import type { SuggestNote, Suggestion } from '@/lib/suggest'
import { Button, Card, Checkbox, Chip, MealIcon, Sheet, Spinner, cn } from './ui'
import { useToast } from './Toast'

/** Spanish writes weekdays in lower case; a label on its own does not. */
function upperFirst(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function SuggestMenuSheet({
  open, onClose, days, selectedDay,
}: {
  open: boolean
  onClose: () => void
  /** The whole week on screen, as ISO dates. */
  days: string[]
  /** The day the planner is showing, for the «just this day» option. */
  selectedDay: string
}) {
  const { t, lang } = useI18n()
  const toast = useToast()
  const { babies } = useBabyContext()
  const { data: recipes = [], isLoading: loadingRecipes } = useRecipes()
  const { data: statuses, isLoading: loadingStatuses } = useFoodStatuses()
  const apply = useApplySuggestions()

  const [scope, setScope] = useState<'day' | 'week'>('week')
  const [replace, setReplace] = useState(false)
  const [result, setResult] = useState<ReturnType<typeof suggestMenu> | null>(null)
  const [dropped, setDropped] = useState<Set<string>>(new Set())

  const range = scope === 'day' ? [selectedDay] : days
  const { data: existing = [] } = useMeals(days[0], days[days.length - 1])
  // Four weeks back is enough to know what has been on the table lately.
  const historyFrom = isoMinusDays(days[0], 28)
  const { data: history = [] } = useMeals(historyFrom, days[0])

  const loading = loadingRecipes || loadingStatuses

  function run() {
    setDropped(new Set())
    setResult(suggestMenu({
      days: range,
      mealTypes: MEAL_TYPES,
      babies: babies.map((b) => ({ id: b.id, name: b.name })),
      recipes,
      statuses: statuses ?? new Map(),
      existing,
      history,
      replace,
      today: new Date().toISOString().slice(0, 10),
    }))
  }

  const keyOf = (s: Suggestion) => `${s.date}|${s.meal_type}|${s.baby_id ?? 'all'}`
  const keptSuggestions = (result?.suggestions ?? []).filter((s) => !dropped.has(keyOf(s)))

  const byDay = useMemo(() => {
    const map = new Map<string, Suggestion[]>()
    for (const s of result?.suggestions ?? []) {
      const list = map.get(s.date) ?? []
      list.push(s)
      map.set(s.date, list)
    }
    return map
  }, [result])

  async function accept() {
    const n = await apply.mutateAsync({
      suggestions: keptSuggestions,
      // Only what is actually being replaced by something kept.
      replacing: replace
        ? (result?.replaced ?? [])
          .filter((m) => keptSuggestions.some((s) => s.date === m.date && s.meal_type === m.meal_type))
          .map((m) => m.id)
        : [],
    })
    toast.show(t('suggest.added', { n }))
    setResult(null)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={() => { setResult(null); onClose() }}
      title={t('suggest.title')}
      footer={result ? (
        <div className="flex gap-2">
          {/*
            Era «ghost»: texto suelto al lado de un botón sólido, que no
            parece que se pueda tocar. Pedir otra propuesta es media
            función de esta hoja, así que tiene cuerpo.
          */}
          <Button variant="secondary" onClick={run} disabled={apply.isPending}>
            {t('suggest.again')}
          </Button>
          <Button
            className="flex-1"
            disabled={!keptSuggestions.length || apply.isPending}
            onClick={() => void accept()}
          >
            {apply.isPending ? t('common.saving') : t('suggest.accept', { n: keptSuggestions.length })}
          </Button>
        </div>
      ) : (
        <Button className="w-full" onClick={run} disabled={loading}>
          <Sparkles size={16} /> {t('suggest.go')}
        </Button>
      )}
    >
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : !result ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-primary-container px-3 py-2 text-sm text-on-primary-container">
            {t('suggest.help')}
          </p>

          <div className="flex gap-1.5">
            <Chip active={scope === 'week'} onClick={() => setScope('week')}>
              {t('suggest.wholeWeek')}
            </Chip>
            <Chip active={scope === 'day'} onClick={() => setScope('day')}>
              {/* Con mayúscula, para que haga pareja con «Toda la semana»
                  en vez de parecer una frase a medias. */}
              {upperFirst(format(parseISO(selectedDay), 'EEEE d',
                { locale: lang === 'es' ? locales.es : locales.en }))}
            </Chip>
          </div>

          <Checkbox
            checked={replace}
            onChange={setReplace}
            label={t('suggest.replace')}
            hint={t('suggest.replaceHint')}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <Notes notes={result.notes} />

          {!result.suggestions.length ? (
            <p className="py-6 text-center text-sm text-on-surface-variant">{t('suggest.none')}</p>
          ) : (
            <div className="space-y-3">
              {/*
                Vienen todas marcadas, que es lo cómodo casi siempre. Pero
                quien solo quiera dos de dieciocho tenía que ir quitando
                dieciséis a mano.
              */}
              <div className="flex justify-end">
                <Button size="sm" variant="ghost" onClick={() => setDropped(
                  dropped.size ? new Set() : new Set(result.suggestions.map(keyOf)),
                )}>
                  {dropped.size ? t('suggest.keepAll') : t('suggest.dropAll')}
                </Button>
              </div>
              {[...byDay.entries()].map(([date, list]) => (
                <div key={date}>
                  <p className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    {format(parseISO(date), 'EEEE d MMM', {
                      locale: lang === 'es' ? locales.es : locales.en,
                    })}
                  </p>
                  <Card className="divide-y divide-outline-variant overflow-hidden">
                    {list.map((s) => {
                      const key = keyOf(s)
                      const on = !dropped.has(key)
                      const baby = s.baby_id ? babies.find((b) => b.id === s.baby_id) : null
                      return (
                        <button
                          key={key}
                          onClick={() => setDropped((prev) => {
                            const next = new Set(prev)
                            if (next.has(key)) next.delete(key)
                            else next.add(key)
                            return next
                          })}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
                        >
                          <span className={cn(
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ring-1',
                            'transition-colors duration-150 ease-state',
                            on ? 'bg-primary text-on-primary ring-primary'
                               : 'bg-surface text-transparent ring-outline-variant',
                          )}>
                            <Check size={15} strokeWidth={3} />
                          </span>
                          <MealIcon type={s.meal_type} size={16} />
                          <span className="min-w-0 flex-1">
                            <span className={cn('block truncate text-[15px]',
                              on ? 'text-on-surface' : 'text-on-surface-variant line-through')}>
                              {s.recipe.name}
                            </span>
                            <span className="block truncate text-xs text-on-surface-variant">
                              {t('meal.' + s.meal_type)}
                              {babies.length > 1 && ' · ' + (baby ? baby.name : t('meal.everyone'))}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </Card>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

function Notes({ notes }: { notes: SuggestNote[] }) {
  const { t, lang } = useI18n()
  if (!notes.length) return null
  return (
    <ul className="space-y-1 rounded-xl bg-surface-variant px-3 py-2.5 text-xs text-on-surface-variant">
      {notes.map((n, i) => (
        <li key={i}>
          {n.kind === 'variety' && t('suggest.noteVariety', { recipes: n.recipes, meals: n.meals })}
          {n.kind === 'repeated' && t('suggest.noteRepeated', { name: n.name, n: n.times })}
          {n.kind === 'kept' && t('suggest.noteKept', { n: n.n })}
          {n.kind === 'noIngredients' && t('suggest.noteNoIngredients', { n: n.n })}
          {n.kind === 'noRecipes' && t('suggest.noteNoRecipes')}
          {n.kind === 'nothingFor' && (n.baby
            ? t('suggest.noteNothingForBaby', { meal: t('meal.' + n.meal_type), name: n.baby, n: n.n })
            : t('suggest.noteNothingFor', { meal: t('meal.' + n.meal_type), n: n.n }))}
          {n.kind === 'inReview' && (n.baby
            ? t('suggest.noteInReviewBaby', {
              recipe: n.recipe, food: foodName(n.food, lang), name: n.baby,
            })
            : t('suggest.noteInReview', { recipe: n.recipe, food: foodName(n.food, lang) }))}
        </li>
      ))}
    </ul>
  )
}

function isoMinusDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
