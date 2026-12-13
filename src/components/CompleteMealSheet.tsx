import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useCompleteMeal, useSaveRecipe } from '@/data/hooks'
import type { Meal } from '@/lib/types'
import { PREPARATIONS, RECIPE_CATEGORIES, TEXTURES } from '@/lib/constants'
import { useI18n } from '@/i18n'
import { pictureFor } from '@/lib/images'
import { Button, Checkbox, Field, Input, Select, Sheet, StarRating, Textarea } from './ui'
import { useToast } from './Toast'
import { FoodSelector } from './FoodPicker'
import type { PickedFood } from './FoodPicker'
import { PhotoInput } from './PhotoInput'

export function CompleteMealSheet({
  open, onClose, meal,
}: {
  open: boolean
  onClose: () => void
  meal: Meal | null
}) {
  const { t } = useI18n()
  const complete = useCompleteMeal()
  const saveRecipe = useSaveRecipe()
  const toast = useToast()
  const [foods, setFoods] = useState<PickedFood[]>([])
  const [observations, setObservations] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [texture, setTexture] = useState('')
  const [preparation, setPreparation] = useState('')
  const [asRecipe, setAsRecipe] = useState(false)
  const [recipeName, setRecipeName] = useState('')
  const [recipeCategory, setRecipeCategory] = useState('other')

  useEffect(() => {
    if (!open || !meal) return
    const actual = (meal.meal_items ?? []).filter((i) => i.kind === 'actual')
    const planned = (meal.meal_items ?? []).filter((i) => i.kind === 'planned')
    const source = actual.length ? actual : planned
    setFoods(source.map((i) => ({ food_id: i.food_id, quantity: i.quantity })))
    setObservations(meal.observations ?? '')
    setRating(meal.rating ?? null)
    setNoteOpen(!!meal.observations)
    setPhoto(meal.photo_url)
    setTexture('')
    setPreparation('')
    setAsRecipe(false)
    setRecipeName('')
    setRecipeCategory(meal.meal_type)
  }, [open, meal])

  if (!meal) return null

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('meal.complete.title')}
      footer={
        <Button
          className="w-full"
          disabled={complete.isPending || saveRecipe.isPending}
          onClick={async () => {
            // Save the recipe first so the meal can be linked to it in one write.
            let linkedRecipe: string | null = null
            if (asRecipe && foods.length) {
              linkedRecipe = await saveRecipe.mutateAsync({
                name: recipeName.trim() || meal.name || t('meal.' + meal.meal_type),
                category: recipeCategory,
                photo_url: photo,
                ingredients: foods,
              })
            }
            await complete.mutateAsync({
              meal,
              foods,
              observations: observations.trim() || null,
              rating,
              recipe_id: linkedRecipe,
              photo_url: photo,
              texture: texture || null,
              preparation: preparation || null,
            })
            if (linkedRecipe) toast.show(t('recipe.savedFromMeal'))
            onClose()
          }}
        >
          {complete.isPending || saveRecipe.isPending ? t('common.saving') : t('meal.complete.confirm')}
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="rounded-xl bg-primary-container px-3 py-2 text-sm text-primary">
          {t('meal.complete.help')}
        </p>

        <FoodSelector value={foods} onChange={setFoods} label={t('meal.actualFoods')} />

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('food.texture')}>
            <Select value={texture} onChange={(e) => setTexture(e.target.value)}>
              <option value="">—</option>
              {TEXTURES.map((x) => <option key={x} value={x}>{t('texture.' + x)}</option>)}
            </Select>
          </Field>
          <Field label={t('food.preparation')}>
            <Select value={preparation} onChange={(e) => setPreparation(e.target.value)}>
              <option value="">—</option>
              {PREPARATIONS.map((x) => <option key={x} value={x}>{t('prep.' + x)}</option>)}
            </Select>
          </Field>
        </div>

        <div className="rounded-lg bg-surface p-4 ring-1 ring-outline-variant">
          <span className="block text-sm font-medium text-on-surface-variant">{t('meal.rating')}</span>
          <div className="mt-2 flex items-center justify-between gap-3">
            <StarRating value={rating} onChange={setRating} label={t('meal.rating')} />
            <span className="shrink-0 text-xs text-on-surface-variant">
              {rating ? t('meal.ratingValue', { n: rating }) : t('meal.ratingNone')}
            </span>
          </div>
          <p className="mt-1 text-xs text-on-surface-variant">{t('meal.ratingHelp')}</p>
        </div>

        {noteOpen ? (
          <Field label={t('meal.observations')} hint={t('meal.observationsHint')}>
            <Textarea value={observations} onChange={(e) => setObservations(e.target.value)} />
          </Field>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setNoteOpen(true)}>
            <Plus size={16} /> {t('meal.addNote')}
          </Button>
        )}

        <div className="space-y-2">
          <Checkbox
            checked={asRecipe}
            onChange={setAsRecipe}
            label={t('recipe.saveFromDone')}
            hint={foods.length ? t('recipe.saveFromDoneHint') : t('recipe.saveAsRecipeNeedsFoods')}
          />
          {asRecipe && foods.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('recipe.name')}>
                <Input
                  value={recipeName}
                  onChange={(e) => setRecipeName(e.target.value)}
                  placeholder={meal.name || t('meal.' + meal.meal_type)}
                />
              </Field>
              <Field label={t('recipe.category')}>
                <Select value={recipeCategory} onChange={(e) => setRecipeCategory(e.target.value)}>
                  {RECIPE_CATEGORIES.map((c) => (
                    <option key={c} value={c} data-image={pictureFor('recipe', c)}>{t('rcat.' + c)}</option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('common.photo')}</span>
          <PhotoInput value={photo} onChange={setPhoto} folder="meals" />
        </div>
      </div>
    </Sheet>
  )
}
