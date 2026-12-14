import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/state/AuthProvider'
import type {
  Baby, Consumption, Family, Food, FoodStatus, Meal, MealType,
  Profile, Reaction, Recipe, ShoppingItem,
} from '@/lib/types'

const MEAL_SELECT = `
  *,
  recipes ( id, name ),
  meal_items ( id, meal_id, food_id, kind, quantity,
    foods ( id, name_en, name_es, category, status, image_url ) )
`

const RECIPE_SELECT = `
  *,
  recipe_ingredients ( id, recipe_id, food_id, quantity, position,
    foods ( id, name_en, name_es, category, status, image_url ) )
`

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return (res.data ?? []) as T
}

export function useFamilyId() {
  const { profile } = useAuth()
  return profile?.family_id ?? null
}

/* ---------------------------------------------------------------- family */

export function useFamily() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['family', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('families').select('*').eq('id', familyId!).single()
      if (error) throw new Error(error.message)
      return data as Family
    },
  })
}

export function useUpdateFamily() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: { id: string; name: string }) => {
      const { error } = await supabase
        .from('families').update({ name: patch.name }).eq('id', patch.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family'] }),
  })
}

export function useFamilyMembers() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['profiles', familyId],
    enabled: !!familyId,
    queryFn: async () =>
      unwrap<Profile[]>(
        await supabase.from('profiles').select('*').eq('family_id', familyId!)
          .order('created_at'),
      ),
  })
}

export function useBaby() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['baby', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const rows = unwrap<Baby[]>(
        await supabase.from('babies').select('*').eq('family_id', familyId!)
          .order('created_at').limit(1),
      )
      return rows[0] ?? null
    },
  })
}

export function useUpdateBaby() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: Partial<Baby> & { id: string }) => {
      const { id, ...rest } = patch
      const { error } = await supabase.from('babies').update(rest).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['baby'] }),
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  const { refreshProfile } = useAuth()
  return useMutation({
    mutationFn: async (patch: Partial<Profile> & { id: string }) => {
      const { id, ...rest } = patch
      const { error } = await supabase.from('profiles').update(rest).eq('id', id)
      if (error) throw error
    },
    onSuccess: async () => {
      await refreshProfile()
      qc.invalidateQueries({ queryKey: ['profiles'] })
    },
  })
}

/* ----------------------------------------------------------------- foods */

export function useFoods() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['foods', familyId],
    enabled: !!familyId,
    queryFn: async () =>
      unwrap<Food[]>(
        await supabase.from('foods').select('*').eq('family_id', familyId!)
          .order('name_es'),
      ),
  })
}

export function useFood(id?: string) {
  return useQuery({
    queryKey: ['food', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('foods').select('*').eq('id', id!).single()
      if (error) throw new Error(error.message)
      return data as Food
    },
  })
}

export function useSaveFood() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  return useMutation({
    mutationFn: async (food: Partial<Food> & { id?: string }) => {
      if (food.id) {
        const { id, ...rest } = food
        const { error } = await supabase.from('foods').update(rest).eq('id', id)
        if (error) throw new Error(error.message)
        return id
      }
      const { data, error } = await supabase.from('foods')
        .insert({ ...food, family_id: familyId, is_custom: true, created_by: profile?.id })
        .select('id').single()
      if (error) throw new Error(error.message)
      return (data as { id: string }).id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['food'] })
    },
  })
}

export function useSetFoodStatus() {
  const qc = useQueryClient()
  const { profile } = useAuth()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: FoodStatus }) => {
      const patch: Record<string, unknown> = { status }
      if (status !== 'not_introduced') {
        const { data } = await supabase.from('foods')
          .select('first_introduced_at').eq('id', id).single()
        if (!(data as Food | null)?.first_introduced_at) {
          patch.first_introduced_at = new Date().toISOString().slice(0, 10)
          patch.introduced_by = profile?.id
        }
      }
      const { error } = await supabase.from('foods').update(patch).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['food'] })
    },
  })
}

export function useDeleteFood() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('foods').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['foods'] }),
  })
}

/** Records that a food was eaten on a date, without ever guessing tolerance. */
async function touchFood(foodId: string, date: string, userId?: string) {
  const { data } = await supabase.from('foods')
    .select('status, first_introduced_at, last_consumed_at').eq('id', foodId).single()
  const food = data as Pick<Food, 'status' | 'first_introduced_at' | 'last_consumed_at'> | null
  if (!food) return
  const patch: Record<string, unknown> = {}
  if (!food.last_consumed_at || food.last_consumed_at < date) patch.last_consumed_at = date
  if (!food.first_introduced_at || food.first_introduced_at > date) {
    patch.first_introduced_at = date
    if (!food.first_introduced_at) patch.introduced_by = userId
  }
  // first time it is actually eaten it becomes "introduced" — never "well tolerated"
  if (food.status === 'not_introduced') patch.status = 'introduced'
  if (Object.keys(patch).length) {
    await supabase.from('foods').update(patch).eq('id', foodId)
  }
}

/* ---------------------------------------------------------- consumptions */

export function useConsumptions(foodId?: string) {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['consumptions', familyId, foodId ?? 'all'],
    enabled: !!familyId,
    queryFn: async () => {
      let q = supabase.from('consumptions')
        .select('*, foods ( id, name_en, name_es, category )')
        .eq('family_id', familyId!)
        .order('date', { ascending: false })
        .limit(foodId ? 200 : 60)
      if (foodId) q = q.eq('food_id', foodId)
      return unwrap<Consumption[]>(await q)
    },
  })
}

export function useAddConsumption() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { data: baby } = useBaby()
  return useMutation({
    mutationFn: async (c: Partial<Consumption> & { food_id: string; date: string }) => {
      const { error } = await supabase.from('consumptions').insert({
        ...c, family_id: familyId, baby_id: baby?.id ?? null, created_by: profile?.id,
      })
      if (error) throw new Error(error.message)
      await touchFood(c.food_id, c.date, profile?.id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['food'] })
    },
  })
}

export function useDeleteConsumption() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('consumptions').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['consumptions'] }),
  })
}

/* ------------------------------------------------------------- reactions */

export function useReactions(foodId?: string) {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['reactions', familyId, foodId ?? 'all'],
    enabled: !!familyId,
    queryFn: async () => {
      let q = supabase.from('reactions')
        .select('*, foods ( id, name_en, name_es, category )')
        .eq('family_id', familyId!)
        .order('occurred_at', { ascending: false })
      if (foodId) q = q.eq('food_id', foodId)
      return unwrap<Reaction[]>(await q)
    },
  })
}

export function useAddReaction() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { data: baby } = useBaby()
  return useMutation({
    mutationFn: async (r: Partial<Reaction> & { food_id: string }) => {
      const { error } = await supabase.from('reactions').insert({
        ...r, family_id: familyId, baby_id: baby?.id ?? null, created_by: profile?.id,
      })
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reactions'] }),
  })
}

export function useDeleteReaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('reactions').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reactions'] }),
  })
}

/* ----------------------------------------------------------------- meals */

export function useMeals(from: string, to: string, onlyCompleted = false) {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['meals', familyId, from, to, onlyCompleted],
    enabled: !!familyId,
    queryFn: async () => {
      let q = supabase.from('meals').select(MEAL_SELECT)
        .eq('family_id', familyId!)
        .gte('date', from).lte('date', to)
        .order('date', { ascending: !onlyCompleted })
      if (onlyCompleted) q = q.eq('status', 'completed')
      return unwrap<Meal[]>(await q)
    },
  })
}

export function useMealsForFood(foodId?: string) {
  return useQuery({
    queryKey: ['mealsForFood', foodId],
    enabled: !!foodId,
    queryFn: async () => {
      const res = await supabase.from('meal_items')
        .select('kind, meals ( id, date, meal_type, name, status )')
        .eq('food_id', foodId!)
      if (res.error) throw new Error(res.error.message)
      const rows = (res.data ?? []) as unknown as { meals: Meal; kind: string }[]
      const seen = new Set<string>()
      return rows
        .map((r) => r.meals)
        .filter((m) => m && !seen.has(m.id) && seen.add(m.id))
        .sort((a, b) => b.date.localeCompare(a.date))
    },
  })
}

export interface MealInput {
  id?: string
  date: string
  meal_type: MealType
  name: string
  notes?: string | null
  photo_url?: string | null
  recipe_id?: string | null
  foods: { food_id: string; quantity?: string | null }[]
}

export function useSaveMeal() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { data: baby } = useBaby()
  return useMutation({
    mutationFn: async (input: MealInput) => {
      const base = {
        date: input.date,
        meal_type: input.meal_type,
        name: input.name,
        notes: input.notes ?? null,
        photo_url: input.photo_url ?? null,
        recipe_id: input.recipe_id ?? null,
      }
      let mealId = input.id
      if (mealId) {
        const { error } = await supabase.from('meals').update(base).eq('id', mealId)
        if (error) throw new Error(error.message)
      } else {
        const { data, error } = await supabase.from('meals').insert({
          ...base, family_id: familyId, baby_id: baby?.id ?? null, created_by: profile?.id,
        }).select('id').single()
        if (error) throw new Error(error.message)
        mealId = (data as { id: string }).id
      }
      await supabase.from('meal_items').delete().eq('meal_id', mealId).eq('kind', 'planned')
      if (input.foods.length) {
        const { error } = await supabase.from('meal_items').insert(
          input.foods.map((f) => ({
            meal_id: mealId, food_id: f.food_id, kind: 'planned', quantity: f.quantity ?? null,
          })),
        )
        if (error) throw new Error(error.message)
      }
      return mealId!
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meals'] }),
  })
}

export function useCompleteMeal() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { data: baby } = useBaby()
  return useMutation({
    mutationFn: async (input: {
      meal: Meal
      foods: { food_id: string; quantity?: string | null }[]
      observations?: string | null
      rating?: number | null
      /** Set when the meal is being saved as a recipe at the same time. */
      recipe_id?: string | null
      photo_url?: string | null
      texture?: string | null
      preparation?: string | null
    }) => {
      const { meal } = input
      await supabase.from('meal_items').delete().eq('meal_id', meal.id).eq('kind', 'actual')
      if (input.foods.length) {
        const { error } = await supabase.from('meal_items').insert(
          input.foods.map((f) => ({
            meal_id: meal.id, food_id: f.food_id, kind: 'actual', quantity: f.quantity ?? null,
          })),
        )
        if (error) throw new Error(error.message)
      }
      const { error: upErr } = await supabase.from('meals').update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        completed_by: profile?.id,
        observations: input.observations ?? null,
        rating: input.rating ?? null,
        photo_url: input.photo_url ?? meal.photo_url ?? null,
        ...(input.recipe_id ? { recipe_id: input.recipe_id } : {}),
      }).eq('id', meal.id)
      if (upErr) throw new Error(upErr.message)

      // one consumption row per food actually eaten
      await supabase.from('consumptions').delete().eq('meal_id', meal.id)
      if (input.foods.length) {
        const { error } = await supabase.from('consumptions').insert(
          input.foods.map((f) => ({
            family_id: familyId,
            baby_id: baby?.id ?? null,
            food_id: f.food_id,
            meal_id: meal.id,
            date: meal.date,
            texture: input.texture ?? null,
            preparation: input.preparation ?? null,
            notes: input.observations ?? null,
            created_by: profile?.id,
          })),
        )
        if (error) throw new Error(error.message)
        for (const f of input.foods) await touchFood(f.food_id, meal.date, profile?.id)
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meals'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['recipeStats'] })
    },
  })
}

/**
 * Rate a meal that is already recorded. Separate from completing it, so a
 * plate can be judged later without touching who logged it or what was eaten.
 */
export function useRateMeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, rating }: { id: string; rating: number | null }) => {
      const { error } = await supabase.from('meals').update({ rating }).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meals'] })
      qc.invalidateQueries({ queryKey: ['recipeStats'] })
    },
  })
}

/**
 * Undo what `touchFood` wrote for one food, from the consumptions that are
 * left.
 *
 * Only the app's own bookkeeping is unwound. `introduced` is the one status
 * the app sets by itself; `well_tolerated` and `reaction` were a parent's
 * call, and `useSetFoodStatus` stamps the date they made it. That date is a
 * diary entry of theirs, not a side effect of a meal, so reopening a meal
 * must never clear it.
 */
async function untouchFood(foodId: string) {
  const { data: f } = await supabase.from('foods').select('status').eq('id', foodId).single()
  const status = (f as { status: FoodStatus } | null)?.status
  const appSet = status === 'introduced'

  const { data } = await supabase.from('consumptions')
    .select('date').eq('food_id', foodId).order('date')
  const dates = ((data ?? []) as { date: string }[]).map((c) => c.date)

  if (!dates.length) {
    // Nothing eaten after all. For a parent-set food there is nothing of
    // ours left to take back.
    if (!appSet) return
    await supabase.from('foods').update({
      status: 'not_introduced',
      first_introduced_at: null,
      last_consumed_at: null,
      introduced_by: null,
    }).eq('id', foodId)
    return
  }
  await supabase.from('foods').update({
    last_consumed_at: dates[dates.length - 1],
    ...(appSet ? { first_introduced_at: dates[0] } : {}),
  }).eq('id', foodId)
}

export function useReopenMeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (mealId: string) => {
      // Which foods to recompute, read before the rows go away.
      const { data: eaten } = await supabase.from('consumptions')
        .select('food_id').eq('meal_id', mealId)
      const foodIds = [...new Set(((eaten ?? []) as { food_id: string }[]).map((c) => c.food_id))]

      await supabase.from('consumptions').delete().eq('meal_id', mealId)
      await supabase.from('meal_items').delete().eq('meal_id', mealId).eq('kind', 'actual')
      const { error } = await supabase.from('meals').update({
        status: 'planned', completed_at: null, completed_by: null, rating: null,
      }).eq('id', mealId)
      if (error) throw new Error(error.message)

      // Completing the meal may have marked foods as introduced; it did not
      // happen after all.
      for (const id of foodIds) await untouchFood(id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meals'] })
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['recipeStats'] })
    },
  })
}

export function useDeleteMeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('meals').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meals'] }),
  })
}

export function useMoveOrCopyMeal() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { data: baby } = useBaby()
  return useMutation({
    mutationFn: async (input: {
      meal: Meal; date: string; meal_type: MealType; mode: 'copy' | 'move'
    }) => {
      if (input.mode === 'move') {
        const { error } = await supabase.from('meals')
          .update({ date: input.date, meal_type: input.meal_type }).eq('id', input.meal.id)
        if (error) throw new Error(error.message)
        return
      }
      const { data, error } = await supabase.from('meals').insert({
        family_id: familyId,
        baby_id: baby?.id ?? null,
        date: input.date,
        meal_type: input.meal_type,
        name: input.meal.name,
        notes: input.meal.notes,
        recipe_id: input.meal.recipe_id,
        created_by: profile?.id,
      }).select('id').single()
      if (error) throw new Error(error.message)
      const newId = (data as { id: string }).id
      const planned = (input.meal.meal_items ?? []).filter((i) => i.kind === 'planned')
      if (planned.length) {
        await supabase.from('meal_items').insert(
          planned.map((i) => ({
            meal_id: newId, food_id: i.food_id, kind: 'planned', quantity: i.quantity,
          })),
        )
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meals'] }),
  })
}

/* --------------------------------------------------------------- recipes */

export function useRecipes() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['recipes', familyId],
    enabled: !!familyId,
    queryFn: async () =>
      unwrap<Recipe[]>(
        await supabase.from('recipes').select(RECIPE_SELECT)
          .eq('family_id', familyId!).order('created_at', { ascending: false }),
      ),
  })
}

export function useRecipe(id?: string) {
  return useQuery({
    queryKey: ['recipe', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT)
        .eq('id', id!).single()
      if (error) throw new Error(error.message)
      return data as Recipe
    },
  })
}

export interface RecipeInput {
  id?: string
  name: string
  description?: string | null
  instructions?: string | null
  prep_minutes?: number | null
  category: string
  notes?: string | null
  photo_url?: string | null
  ingredients: { food_id: string; quantity?: string | null }[]
}

export function useSaveRecipe() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  return useMutation({
    mutationFn: async (input: RecipeInput) => {
      const base = {
        name: input.name,
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        prep_minutes: input.prep_minutes ?? null,
        category: input.category,
        notes: input.notes ?? null,
        photo_url: input.photo_url ?? null,
      }
      let recipeId = input.id
      if (recipeId) {
        const { error } = await supabase.from('recipes').update(base).eq('id', recipeId)
        if (error) throw new Error(error.message)
      } else {
        const { data, error } = await supabase.from('recipes')
          .insert({ ...base, family_id: familyId, created_by: profile?.id })
          .select('id').single()
        if (error) throw new Error(error.message)
        recipeId = (data as { id: string }).id
      }
      await supabase.from('recipe_ingredients').delete().eq('recipe_id', recipeId)
      if (input.ingredients.length) {
        const { error } = await supabase.from('recipe_ingredients').insert(
          input.ingredients.map((ing, i) => ({
            recipe_id: recipeId, food_id: ing.food_id, quantity: ing.quantity ?? null, position: i,
          })),
        )
        if (error) throw new Error(error.message)
      }
      return recipeId!
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recipes'] })
      qc.invalidateQueries({ queryKey: ['recipe'] })
    },
  })
}

/**
 * How a recipe has gone: times cooked and the mean of the ratings given.
 * Meals that were never rated count as cooked but not towards the mean.
 */
export function useRecipeStats(recipeId?: string) {
  return useQuery({
    queryKey: ['recipeStats', recipeId],
    enabled: !!recipeId,
    queryFn: async () => {
      const res = await supabase.from('meals')
        .select('rating')
        .eq('recipe_id', recipeId!)
        .eq('status', 'completed')
      if (res.error) throw new Error(res.error.message)
      const rows = (res.data ?? []) as { rating: number | null }[]
      const scores = rows.map((r) => r.rating).filter((r): r is number => r != null)
      return {
        times: rows.length,
        rated: scores.length,
        average: scores.length
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : null,
      }
    },
  })
}

export function useToggleFavorite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, value }: { id: string; value: boolean }) => {
      const { error } = await supabase.from('recipes').update({ is_favorite: value }).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recipes'] })
      qc.invalidateQueries({ queryKey: ['recipe'] })
    },
  })
}

export function useDeleteRecipe() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recipes').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recipes'] }),
  })
}

export function useRecipesForFood(foodId?: string) {
  return useQuery({
    queryKey: ['recipesForFood', foodId],
    enabled: !!foodId,
    queryFn: async () => {
      const res = await supabase.from('recipe_ingredients')
        .select('recipes ( id, name, category, photo_url )').eq('food_id', foodId!)
      if (res.error) throw new Error(res.error.message)
      const rows = (res.data ?? []) as unknown as { recipes: Recipe }[]
      const seen = new Set<string>()
      return rows
        .map((r) => r.recipes)
        .filter((r) => r && !seen.has(r.id) && seen.add(r.id))
    },
  })
}

/* -------------------------------------------------------------- shopping */

export function useShoppingList() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['shopping', familyId],
    enabled: !!familyId,
    queryFn: async () =>
      unwrap<ShoppingItem[]>(
        await supabase.from('shopping_items').select('*')
          .eq('family_id', familyId!).order('created_at'),
      ),
  })
}

export function useShoppingMutations() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const invalidate = () => qc.invalidateQueries({ queryKey: ['shopping'] })

  const add = useMutation({
    mutationFn: async (items: { label: string; food_id?: string | null; quantity?: string | null }[]) => {
      if (!items.length) return
      const { error } = await supabase.from('shopping_items').insert(
        items.map((i) => ({
          family_id: familyId, label: i.label, food_id: i.food_id ?? null,
          quantity: i.quantity ?? null, created_by: profile?.id,
        })),
      )
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidate,
  })

  const toggle = useMutation({
    mutationFn: async ({ id, checked }: { id: string; checked: boolean }) => {
      const { error } = await supabase.from('shopping_items').update({ checked }).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('shopping_items').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidate,
  })

  const clearChecked = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('shopping_items').delete()
        .eq('family_id', familyId!).eq('checked', true)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidate,
  })

  return { add, toggle, remove, clearChecked }
}
