import { Check, Pencil } from 'lucide-react'
import type { Meal } from '@/lib/types'
import { foodName, useI18n } from '@/i18n'
import { statusOf, useFamilyMembers, useFoodStatuses, useRateMeal } from '@/data/hooks'
import { useBabyContext } from '@/state/BabyProvider'
import { Badge, Button, Card, MealIcon, StarRating } from './ui'
import { StatusDot } from './FoodPicker'
import { Photo } from './Photo'

export function MealCard({
  meal, onComplete, onEdit, showDate,
}: {
  meal: Meal
  onComplete?: (meal: Meal) => void
  onEdit?: (meal: Meal) => void
  showDate?: string
}) {
  const { t, lang } = useI18n()
  const { data: members = [] } = useFamilyMembers()
  const { babies, babyId } = useBabyContext()
  const rate = useRateMeal()
  // Whose plate this is decides whose history the dots answer for. A meal
  // for everybody answers for whoever the switcher is showing.
  const { data: statuses } = useFoodStatuses()
  const eater = meal.baby_id ?? babyId
  const forBaby = meal.baby_id ? babies.find((b) => b.id === meal.baby_id) : null
  const done = meal.status === 'completed'
  const items = (meal.meal_items ?? []).filter((i) => i.kind === (done ? 'actual' : 'planned'))
  const author = members.find((m) => m.id === (done ? meal.completed_by : meal.created_by))

  return (
    <Card className="overflow-hidden">
      <Photo path={meal.photo_url} className="h-36 w-full object-cover" />
      <div className="p-3">
        <div className="flex items-start gap-2">
          <MealIcon type={meal.meal_type} size={18} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {/*
                Toma, día y quién la apuntó, en una sola línea. Antes el
                nombre iba en una fila para él solo al pie de cada tarjeta,
                y en una lista de un mes eso es una fila de cada cuatro
                gastada en repetir «Marcada como comida por Arturo».
              */}
              <span
                className="min-w-0 truncate text-[11px] font-medium text-on-surface-variant"
                title={author ? t(done ? 'meal.completedBy' : 'meal.recordedBy',
                                 { name: author.display_name }) : undefined}
              >
                {t('meal.' + meal.meal_type)}
                {showDate && <span className="ml-1 normal-case text-on-surface-variant">· {showDate}</span>}
                {author && <span className="ml-1 normal-case">· {author.display_name}</span>}
              </span>
              {babies.length > 1 && forBaby && (
                <Badge className="bg-surface-variant text-on-surface-variant ring-outline-variant">
                  {forBaby.name}
                </Badge>
              )}
              <Badge className={done
                ? 'bg-primary-container text-primary ring-primary-container'
                : 'bg-secondary-container text-on-secondary-container ring-secondary-container'}>
                {done ? t('meal.completed') : t('meal.planned')}
              </Badge>
            </div>
            <h3 className="truncate font-display text-title-sm text-on-surface">
              {meal.name || t('meal.' + meal.meal_type)}
            </h3>
            {done && (
              // Rating a plate is an afterthought as often as not, so it stays
              // available on the card instead of only while logging the meal.
              <StarRating
                value={meal.rating}
                size={15}
                compact
                onChange={(v) => void rate.mutateAsync({ id: meal.id, rating: v })}
                label={t('meal.rating')}
              />
            )}
          </div>
          {onEdit && (
            <button onClick={() => onEdit(meal)} className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-variant">
              <Pencil size={16} />
            </button>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {items.map((i) => (
              <span key={i.id} className="inline-flex items-center gap-1 rounded-full bg-surface-variant px-2 py-0.5 text-xs text-on-surface-variant">
                {i.foods && (
                  <StatusDot
                    status={statusOf(statuses, eater, i.food_id)}
                    label={t('status.' + statusOf(statuses, eater, i.food_id))}
                  />
                )}
                {foodName(i.foods, lang)}
                {i.quantity && <span className="text-on-surface-variant">· {i.quantity}</span>}
              </span>
            ))}
          </div>
        )}

        {meal.observations && (
          <p className="mt-2 text-sm text-on-surface-variant">{meal.observations}</p>
        )}

        {!done && onComplete && (
          <div className="mt-2.5 flex justify-end">
            <Button size="sm" onClick={() => onComplete(meal)}>
              <Check size={15} /> {t('meal.markCompleted')}
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
