import { Check, Pencil } from 'lucide-react'
import type { Meal } from '@/lib/types'
import { foodName, useI18n } from '@/i18n'
import { useFamilyMembers, useRateMeal } from '@/data/hooks'
import { Badge, Button, Card, MealIcon, StarRating, cn } from './ui'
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
  const rate = useRateMeal()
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
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t('meal.' + meal.meal_type)}
                {showDate && <span className="ml-1 normal-case text-on-surface-variant">· {showDate}</span>}
              </span>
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
                {i.foods && <StatusDot status={i.foods.status} />}
                {foodName(i.foods, lang)}
                {i.quantity && <span className="text-on-surface-variant">· {i.quantity}</span>}
              </span>
            ))}
          </div>
        )}

        {meal.observations && (
          <p className="mt-2 text-sm text-on-surface-variant">{meal.observations}</p>
        )}

        <div className={cn('mt-2.5 flex items-center justify-between gap-2',
          !author && !onComplete && 'hidden')}>
          <span className="truncate text-[11px] text-on-surface-variant">
            {author && t(done ? 'meal.completedBy' : 'meal.recordedBy', { name: author.display_name })}
          </span>
          {!done && onComplete && (
            <Button size="sm" onClick={() => onComplete(meal)}>
              <Check size={15} /> {t('meal.markCompleted')}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
