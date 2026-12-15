import { useEffect, useRef, useState } from 'react'
import { Copy, MoveRight, RotateCcw, Trash2 } from 'lucide-react'
import { useDeleteMeal, useMoveOrCopyMeal, useRecipes, useReopenMeal, useSaveMeal, useSaveRecipe } from '@/data/hooks'
import type { Meal, MealType } from '@/lib/types'
import { MEAL_TYPES, RECIPE_CATEGORIES } from '@/lib/constants'
import { useI18n } from '@/i18n'
import { useBabyContext } from '@/state/BabyProvider'
import { pictureFor } from '@/lib/images'
import { Button, Checkbox, Chip, Field, Input, MealIcon, RecipeCover, Select, Sheet, Textarea } from './ui'
import { FoodSelector } from './FoodPicker'
import type { PickedFood } from './FoodPicker'
import { PhotoInput } from './PhotoInput'
import { useToast } from './Toast'

export function MealSheet({
  open, onClose, meal, defaultDate, defaultType, defaultRecipeId,
}: {
  open: boolean
  onClose: () => void
  meal?: Meal | null
  defaultDate: string
  defaultType?: MealType
  defaultRecipeId?: string | null
}) {
  const { t } = useI18n()
  const toast = useToast()
  const { data: recipes = [] } = useRecipes()
  const saveMeal = useSaveMeal()
  const saveRecipe = useSaveRecipe()
  const deleteMeal = useDeleteMeal()
  const reopen = useReopenMeal()
  const moveCopy = useMoveOrCopyMeal()

  const [name, setName] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [type, setType] = useState<MealType>(defaultType ?? 'lunch')
  const [recipeId, setRecipeId] = useState<string | null>(defaultRecipeId ?? null)
  const [foods, setFoods] = useState<PickedFood[]>([])
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [asRecipe, setAsRecipe] = useState(false)
  const [recipeName, setRecipeName] = useState('')
  const [recipeCategory, setRecipeCategory] = useState('other')
  const [transfer, setTransfer] = useState<null | 'copy' | 'move'>(null)
  const [transferDate, setTransferDate] = useState(defaultDate)
  const [transferType, setTransferType] = useState<MealType>(defaultType ?? 'lunch')
  // null is everybody. With one child the question does not arise.
  const { babies } = useBabyContext()
  const [forBaby, setForBaby] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTransfer(null)
    setAsRecipe(false)
    setRecipeName('')
    if (meal) {
      setName(meal.name)
      setDate(meal.date)
      setType(meal.meal_type)
      setRecipeId(meal.recipe_id)
      setNotes(meal.notes ?? '')
      setPhoto(meal.photo_url)
      setFoods(
        (meal.meal_items ?? [])
          .filter((i) => i.kind === 'planned')
          .map((i) => ({ food_id: i.food_id, quantity: i.quantity })),
      )
      setTransferDate(meal.date)
      setTransferType(meal.meal_type)
      setRecipeCategory(meal.meal_type)
      setForBaby(meal.baby_id)
    } else {
      setDate(defaultDate)
      setType(defaultType ?? 'lunch')
      setNotes('')
      setPhoto(null)
      setTransferDate(defaultDate)
      setTransferType(defaultType ?? 'lunch')
      setForBaby(null)
      setRecipeCategory(defaultType ?? 'lunch')
      // The recipe we were opened with is taken on its word. Looking it up in
      // the list first meant that opening this from a recipe before that list
      // had arrived left the form thinking no recipe was chosen: it offered to
      // save the meal as a new recipe, and the ingredients came up empty. The
      // name and the ingredients are filled by the effect below, whenever the
      // recipe does arrive.
      setRecipeId(defaultRecipeId ?? null)
      setName('')
      setFoods([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, meal?.id, defaultDate, defaultType, defaultRecipeId])

  const chosen = recipeId ? recipes.find((r) => r.id === recipeId) ?? null : null

  // Fills a new meal from the recipe it was opened with, once that recipe is
  // there to read. Only on a blank form: anything already typed is theirs.
  const filled = useRef<string | null>(null)
  useEffect(() => {
    if (!open || meal || !defaultRecipeId) return
    if (filled.current === defaultRecipeId) return
    const r = recipes.find((x) => x.id === defaultRecipeId)
    if (!r) return
    filled.current = defaultRecipeId
    setName(r.name)
    setFoods((r.recipe_ingredients ?? []).map((i) => ({ food_id: i.food_id, quantity: i.quantity })))
  }, [open, meal, defaultRecipeId, recipes])

  useEffect(() => {
    if (!open) filled.current = null
  }, [open])

  function applyRecipe(id: string) {
    setRecipeId(id || null)
    const r = recipes.find((x) => x.id === id)
    if (!r) return
    // The name follows the recipe unless they had written their own. Swapping
    // the recipe of a meal used to leave the old recipe's name behind, under a
    // hint promising the name came from the recipe.
    if (!name.trim() || name.trim() === chosen?.name) setName(r.name)
    setFoods((r.recipe_ingredients ?? []).map((i) => ({ food_id: i.food_id, quantity: i.quantity })))
  }

  async function submit() {
    const mealName = name.trim() || t('meal.' + type)
    // The recipe is created first so the meal can point at it in a single write.
    let linkedRecipe = recipeId
    if (asRecipe && foods.length) {
      linkedRecipe = await saveRecipe.mutateAsync({
        name: recipeName.trim() || mealName,
        category: recipeCategory,
        instructions: notes.trim() || null,
        photo_url: photo,
        ingredients: foods,
      })
    }
    await saveMeal.mutateAsync({
      id: meal?.id,
      date,
      meal_type: type,
      name: mealName,
      notes: notes.trim() || null,
      photo_url: photo,
      recipe_id: linkedRecipe,
      baby_id: forBaby,
      foods,
    })
    if (asRecipe && foods.length) toast.show(t('recipe.savedFromMeal'))
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={meal ? t('meal.editMeal') : t('meal.addMeal')}
      footer={
        <div className="flex gap-2">
          {meal && (
            <Button
              variant="danger"
              onClick={async () => {
                if (!confirm(t('common.confirmDelete'))) return
                await deleteMeal.mutateAsync(meal.id)
                onClose()
              }}
            >
              <Trash2 size={16} />
            </Button>
          )}
          <Button className="flex-1" onClick={() => void submit()} disabled={saveMeal.isPending || saveRecipe.isPending}>
            {saveMeal.isPending || saveRecipe.isPending ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* The first question, because answering it fills in the two below. */}
        <Field label={t('meal.fromRecipe')} hint={chosen ? undefined : t('meal.fromRecipeHint')}>
          <Select value={recipeId ?? ''} onChange={(e) => applyRecipe(e.target.value)}>
            <option value="">{t('meal.noRecipe')}</option>
            {recipes.map((r) => (
              <option key={r.id} value={r.id} data-image={r.photo_url ?? pictureFor('recipe', r.category)}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>

        {chosen && (
          <div className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 ring-1 ring-outline-variant">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl">
              <RecipeCover category={chosen.category} className="h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-on-surface">{chosen.name}</p>
              <p className="text-xs text-on-surface-variant">{t('meal.fromRecipeOn')}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setRecipeId(null)}>
              {t('meal.clearRecipe')}
            </Button>
          </div>
        )}

        <Field label={t('meal.name')} hint={chosen ? t('meal.nameFromRecipe') : undefined}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('meal.namePlaceholder')} />
        </Field>

        {babies.length > 1 && (
          <Field label={t('meal.forWho')} hint={t('meal.forWhoHint')}>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={forBaby === null} onClick={() => setForBaby(null)}>
                {t('meal.everyone')}
              </Chip>
              {babies.map((b) => (
                <Chip key={b.id} active={forBaby === b.id} onClick={() => setForBaby(b.id)}>
                  {b.name}
                </Chip>
              ))}
            </div>
          </Field>
        )}

        <FoodSelector value={foods} onChange={setFoods} />

        {!recipeId && <div className="space-y-2">
          <Checkbox
            checked={asRecipe}
            onChange={setAsRecipe}
            label={t('recipe.saveAsRecipe')}
            hint={foods.length ? t('recipe.saveAsRecipeHint') : t('recipe.saveAsRecipeNeedsFoods')}
          />
          {asRecipe && foods.length > 0 && (
            <div className="space-y-3">
              <Field label={t('recipe.name')}>
                <Input
                  value={recipeName}
                  onChange={(e) => setRecipeName(e.target.value)}
                  placeholder={name.trim() || t('meal.' + type)}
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
        </div>}

        {/* Day and sitting travel together: they are the one question of when. */}
        <div className="space-y-3 rounded-2xl bg-surface p-3 ring-1 ring-outline-variant">
          <Field label={t('common.date')}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-on-surface-variant">{t('meal.type')}</span>
            <div className="flex flex-wrap gap-2">
              {MEAL_TYPES.map((m) => (
                <Chip key={m} active={type === m} onClick={() => setType(m)}>
                  <span className="inline-flex items-center gap-1.5">
                    <MealIcon type={m} size={14} />
                    {t('meal.' + m)}
                  </span>
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <Field label={t('meal.prepNotes')}>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        <div>
          <span className="mb-1 block text-sm font-medium text-on-surface-variant">{t('common.photo')}</span>
          <PhotoInput value={photo} onChange={setPhoto} folder="meals" />
        </div>

        {meal?.status === 'completed' && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={async () => {
              if (!confirm(t('meal.reopenConfirm'))) return
              await reopen.mutateAsync(meal.id)
              toast.show(t('meal.reopenedOk'))
              onClose()
            }}
          >
            <RotateCcw size={15} /> {t('meal.reopen')}
          </Button>
        )}

        {meal && (
          <div className="rounded-2xl bg-surface p-3 ring-1 ring-outline-variant">
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" className="flex-1"
                onClick={() => setTransfer(transfer === 'copy' ? null : 'copy')}>
                <Copy size={15} /> {t('meal.copy')}
              </Button>
              <Button size="sm" variant="secondary" className="flex-1"
                onClick={() => setTransfer(transfer === 'move' ? null : 'move')}>
                <MoveRight size={15} /> {t('meal.move')}
              </Button>
            </div>
            {transfer && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
                  <Select value={transferType} onChange={(e) => setTransferType(e.target.value as MealType)}>
                    {MEAL_TYPES.map((m) => (
                      <option key={m} value={m} data-image={pictureFor('meal', m)}>{t('meal.' + m)}</option>
                    ))}
                  </Select>
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    await moveCopy.mutateAsync({
                      meal, date: transferDate, meal_type: transferType, mode: transfer,
                    })
                    toast.show(transfer === 'copy' ? t('meal.copiedOk') : t('meal.movedOk'))
                    onClose()
                  }}
                >
                  {transfer === 'copy' ? t('planner.copyTo') : t('planner.moveTo')}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Sheet>
  )
}
