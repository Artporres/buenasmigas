import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarPlus, Clock3, Heart, Pencil, ShoppingBasket, Trash2,
} from 'lucide-react'
import {
  statusOf, useDeleteRecipe, useFamilyMembers, useFoodStatuses, useRecipe, useRecipeStats,
  useShoppingMutations, useToggleFavorite,
} from '@/data/hooks'
import { useBabyContext } from '@/state/BabyProvider'
import { foodName, useI18n } from '@/i18n'
import { fmtDate, toISODate } from '@/lib/format'
import { Button, Card, RecipeCover, SectionTitle, Spinner, StarRating } from '@/components/ui'
import { Page } from '@/components/Layout'
import { FoodAvatar, StatusDot } from '@/components/FoodPicker'
import { Photo } from '@/components/Photo'
import { RecipeSheet } from '@/components/RecipeSheet'
import { MealSheet } from '@/components/MealSheet'
import { useToast } from '@/components/Toast'

export function RecipeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data: recipe, isLoading } = useRecipe(id)
  const { data: members = [] } = useFamilyMembers()
  const toggleFav = useToggleFavorite()
  const del = useDeleteRecipe()
  const { add: addShopping } = useShoppingMutations()
  const { data: stats } = useRecipeStats(id)
  // A recipe belongs to nobody in particular, so its ingredients answer for
  // whoever the switcher is showing.
  const { data: statuses } = useFoodStatuses()
  const { babyId } = useBabyContext()
  const ingStatus = (foodId: string) => statusOf(statuses, babyId, foodId)
  const [editOpen, setEditOpen] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)

  if (isLoading || !recipe) return <Page title=""><Spinner /></Page>

  const ingredients = (recipe.recipe_ingredients ?? []).slice().sort((a, b) => a.position - b.position)
  const author = members.find((m) => m.id === recipe.created_by)

  return (
    <Page
      title={recipe.name}
      subtitle={`${t('rcat.' + recipe.category)}${recipe.prep_minutes ? ` · ${recipe.prep_minutes} ${t('recipe.minutes')}` : ''}`}
      right={
        <div className="flex gap-1.5">
          <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant">
            <ArrowLeft size={18} />
          </button>
          <button onClick={() => setEditOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant">
            <Pencil size={17} />
          </button>
        </div>
      }
    >
      <Card className="overflow-hidden">
        {recipe.photo_url ? (
          <Photo path={recipe.photo_url} className="h-48 w-full object-cover" />
        ) : (
          <RecipeCover category={recipe.category} className="h-32" big />
        )}
        <div className="space-y-3 p-4">
          {recipe.description && <p className="text-sm text-on-surface-variant">{recipe.description}</p>}
          {stats && stats.times > 0 && (
            <div className="flex items-center gap-3 rounded-md bg-surface-variant px-3 py-2">
              {stats.average != null ? (
                <>
                  <StarRating value={Math.round(stats.average)} size={16} label={t('meal.rating')} />
                  <span className="text-sm tabular-nums text-on-surface">
                    {stats.average.toFixed(1)}
                  </span>
                </>
              ) : (
                <span className="text-sm text-on-surface-variant">{t('meal.ratingNone')}</span>
              )}
              <span className="ml-auto text-xs tabular-nums text-on-surface-variant">
                {t('recipe.timesCooked', { n: stats.times })}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
            {recipe.prep_minutes ? (
              <span className="flex items-center gap-1"><Clock3 size={13} /> {recipe.prep_minutes} {t('recipe.minutes')}</span>
            ) : null}
            <span>{t('recipe.createdOn', { date: fmtDate(recipe.created_at, lang) })}</span>
            {author && <span>{t('common.by', { name: author.display_name })}</span>}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={recipe.is_favorite ? 'primary' : 'secondary'}
              onClick={() => void toggleFav.mutateAsync({ id: recipe.id, value: !recipe.is_favorite })}
            >
              <Heart size={15} className={recipe.is_favorite ? 'fill-current' : ''} /> {t('recipe.favorite')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setPlanOpen(true)}>
              <CalendarPlus size={15} /> {t('recipe.addToPlanner')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await addShopping.mutateAsync(
                  // The recipe's amounts stay in the recipe: the list says
                  // what to buy, and the family knows how much.
                  ingredients.map((i) => ({
                    label: foodName(i.foods, lang),
                    food_id: i.food_id,
                  })),
                )
                toast.show(t('food.addedToShopping'))
              }}
            >
              <ShoppingBasket size={15} /> {t('recipe.addToShopping')}
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                if (!confirm(t('common.confirmDelete'))) return
                await del.mutateAsync(recipe.id)
                navigate('/recipes')
              }}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </div>
      </Card>

      <section>
        <SectionTitle>{t('recipe.ingredients')}</SectionTitle>
        {ingredients.length === 0 ? (
          <Card className="px-4 py-5 text-center text-sm text-on-surface-variant">{t('common.none')}</Card>
        ) : (
          <ul className="space-y-1.5">
            {ingredients.map((i) => (
              <li key={i.id}>
                <Link to={'/foods/' + i.food_id}
                  className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant">
                  {i.foods && <FoodAvatar food={i.foods} size={34} />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-on-surface">{foodName(i.foods, lang)}</div>
                    {i.foods && (
                      <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                        <StatusDot status={ingStatus(i.food_id)} />{t('status.' + ingStatus(i.food_id))}
                      </div>
                    )}
                  </div>
                  {i.quantity && <span className="shrink-0 text-xs font-semibold text-on-surface-variant">{i.quantity}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recipe.instructions && (
        <section>
          <SectionTitle>{t('recipe.instructions')}</SectionTitle>
          <Card className="whitespace-pre-wrap p-4 text-sm leading-relaxed text-on-surface">
            {recipe.instructions}
          </Card>
        </section>
      )}

      {recipe.notes && (
        <section>
          <SectionTitle>{t('recipe.notes')}</SectionTitle>
          <Card className="whitespace-pre-wrap p-4 text-sm text-on-surface-variant">{recipe.notes}</Card>
        </section>
      )}

      <RecipeSheet open={editOpen} onClose={() => setEditOpen(false)} recipe={recipe} />
      <MealSheet
        open={planOpen}
        onClose={() => { setPlanOpen(false); toast.show(t('recipe.addedToPlanner')) }}
        defaultDate={toISODate(new Date())}
        defaultRecipeId={recipe.id}
      />
    </Page>
  )
}
