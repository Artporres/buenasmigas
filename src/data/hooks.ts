import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/state/AuthProvider'
import { useBabyContext } from '@/state/BabyProvider'
import type { Suggestion } from '@/lib/suggest'
import type {
  Baby, BabyFood, Consumption, Family, Food, FoodStatus, Meal, MealType,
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
      if (error) throw new Error(error.message)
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

/** Every child in the family, eldest first. */
export function useBabies() {
  const { babies, isLoading } = useBabyContext()
  return { data: babies, isLoading }
}

/**
 * The child the screens are showing. It used to be «the first baby», which
 * was the same thing while a family could only have one; now it follows the
 * switcher, and every hook that stamps a `baby_id` follows it with no change
 * of its own.
 */
export function useBaby() {
  const { baby, isLoading } = useBabyContext()
  return { data: baby, isLoading }
}

export function useUpdateBaby() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: Partial<Baby> & { id: string }) => {
      const { id, ...rest } = patch
      const { error } = await supabase.from('babies').update(rest).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['babies'] }),
  })
}

export function useAddBaby() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  return useMutation({
    mutationFn: async (baby: { name: string; birth_date: string | null }) => {
      const { data, error } = await supabase.from('babies')
        .insert({ ...baby, family_id: familyId })
        .select('id').single()
      // the database holds the ceiling, so it is the same answer everywhere
      if (error) throw new Error(error.message)
      return (data as { id: string }).id
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['babies'] }),
  })
}

/**
 * Deleting a child deletes what was written about them — meals, what they
 * ate, their reactions, their food history. Every one of those rows names
 * the baby and is cascaded by the database, so there is nothing to sweep up
 * here and nothing left half-deleted if this call is interrupted.
 */
export function useDeleteBaby() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('babies').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  const { refreshProfile } = useAuth()
  return useMutation({
    mutationFn: async (patch: Partial<Profile> & { id: string }) => {
      const { id, ...rest } = patch
      const { error } = await supabase.from('profiles').update(rest).eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: async () => {
      await refreshProfile()
      qc.invalidateQueries({ queryKey: ['profiles'] })
    },
  })
}

/* ----------------------------------------------------------------- foods */

/**
 * A food carries two different things. What it is — name, category, picture,
 * allergens — belongs to the family. What has happened with it — introduced,
 * well tolerated, since when — belongs to one child, and lives in
 * `baby_foods`.
 *
 * The screens only ever ask about one child at a time, so rather than make
 * every one of them join the two, the chosen child's history is folded into
 * the food on the way out. `food.status` keeps meaning what it always meant;
 * it just answers for whoever the switcher is showing.
 *
 * A child with no row for a food has not been given it: that is the whole of
 * «not introduced», and it is why nobody writes 79 rows per child.
 */
async function withBabyHistory<T extends Food>(foods: T[], babyId: string | null): Promise<T[]> {
  const blank = { status: 'not_introduced' as FoodStatus, first_introduced_at: null,
                  last_consumed_at: null, introduced_by: null }
  if (!babyId || !foods.length) return foods.map((f) => ({ ...f, ...blank }))

  const { data } = await supabase.from('baby_foods')
    .select('food_id, status, first_introduced_at, last_consumed_at, introduced_by')
    .eq('baby_id', babyId)
    .in('food_id', foods.map((f) => f.id))
  const mine = new Map(
    ((data ?? []) as BabyFood[]).map((r) => [r.food_id, r]),
  )
  return foods.map((f) => {
    const h = mine.get(f.id)
    return {
      ...f,
      status: h?.status ?? blank.status,
      first_introduced_at: h?.first_introduced_at ?? null,
      last_consumed_at: h?.last_consumed_at ?? null,
      introduced_by: h?.introduced_by ?? null,
    }
  })
}

export function useFoods() {
  const familyId = useFamilyId()
  const { babyId } = useBabyContext()
  return useQuery({
    queryKey: ['foods', familyId, babyId],
    enabled: !!familyId,
    queryFn: async () => {
      const foods = unwrap<Food[]>(
        await supabase.from('foods').select('*').eq('family_id', familyId!)
          .order('name_es'),
      )
      return withBabyHistory(foods, babyId)
    },
  })
}

/**
 * Every child's food history in one map, keyed `babyId:foodId` — for the
 * screens that show a food inside something else (a meal's chips, a recipe's
 * ingredients, the warning about what nobody has tried) and cannot use the
 * merged food list, which only answers for one child.
 *
 * It is one small query for the whole family rather than one per child, and
 * its key starts with 'foods' on purpose: every place that already
 * invalidates the food list refreshes this too.
 */
export function useFoodStatuses() {
  const familyId = useFamilyId()
  return useQuery({
    queryKey: ['foods', 'status', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data } = await supabase.from('baby_foods')
        .select('baby_id, food_id, status').eq('family_id', familyId!)
      const map = new Map<string, FoodStatus>()
      for (const r of (data ?? []) as Pick<BabyFood, 'baby_id' | 'food_id' | 'status'>[]) {
        map.set(`${r.baby_id}:${r.food_id}`, r.status)
      }
      return map
    },
  })
}

/** A child with no row for a food has not been given it. */
export function statusOf(
  statuses: Map<string, FoodStatus> | undefined,
  babyId: string | null | undefined,
  foodId: string,
): FoodStatus {
  if (!babyId) return 'not_introduced'
  return statuses?.get(`${babyId}:${foodId}`) ?? 'not_introduced'
}

export function useFood(id?: string) {
  const { babyId } = useBabyContext()
  return useQuery({
    queryKey: ['food', id, babyId],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('foods').select('*').eq('id', id!).single()
      if (error) throw new Error(error.message)
      const [food] = await withBabyHistory([data as Food], babyId)
      return food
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
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { babyId } = useBabyContext()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: FoodStatus }) => {
      if (!babyId) throw new Error('no_baby')
      const { data } = await supabase.from('baby_foods')
        .select('id, first_introduced_at')
        .eq('baby_id', babyId).eq('food_id', id).maybeSingle()
      const row = data as Pick<BabyFood, 'id' | 'first_introduced_at'> | null

      const patch: Record<string, unknown> = {
        family_id: familyId, baby_id: babyId, food_id: id, status,
        updated_at: new Date().toISOString(),
      }
      if (status !== 'not_introduced' && !row?.first_introduced_at) {
        patch.first_introduced_at = new Date().toISOString().slice(0, 10)
        patch.introduced_by = profile?.id
      }
      const { error } = await supabase.from('baby_foods')
        .upsert(patch, { onConflict: 'baby_id,food_id' })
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
async function touchFood(
  foodId: string, babyId: string, familyId: string, date: string, userId?: string,
) {
  const { data } = await supabase.from('baby_foods')
    .select('status, first_introduced_at, last_consumed_at')
    .eq('baby_id', babyId).eq('food_id', foodId).maybeSingle()
  const mine = data as Pick<BabyFood, 'status' | 'first_introduced_at' | 'last_consumed_at'> | null

  const patch: Record<string, unknown> = {
    family_id: familyId, baby_id: babyId, food_id: foodId,
    updated_at: new Date().toISOString(),
  }
  if (!mine?.last_consumed_at || mine.last_consumed_at < date) patch.last_consumed_at = date
  if (!mine?.first_introduced_at || mine.first_introduced_at > date) {
    patch.first_introduced_at = date
    if (!mine?.first_introduced_at) patch.introduced_by = userId
  }
  // first time it is actually eaten it becomes "introduced" — never "well tolerated"
  if (!mine || mine.status === 'not_introduced') patch.status = 'introduced'

  await supabase.from('baby_foods').upsert(patch, { onConflict: 'baby_id,food_id' })
}

/* ---------------------------------------------------------- consumptions */

export function useConsumptions(foodId?: string) {
  const familyId = useFamilyId()
  const { babyId } = useBabyContext()
  return useQuery({
    queryKey: ['consumptions', familyId, babyId, foodId ?? 'all'],
    enabled: !!familyId,
    queryFn: async () => {
      let q = supabase.from('consumptions')
        .select('*, foods ( id, name_en, name_es, category )')
        .eq('family_id', familyId!)
        .order('date', { ascending: false })
        .limit(foodId ? 200 : 60)
      if (babyId) q = q.eq('baby_id', babyId)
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
      if (!baby || !familyId) throw new Error('no_baby')
      const { error } = await supabase.from('consumptions').insert({
        ...c, family_id: familyId, baby_id: baby.id, created_by: profile?.id,
      })
      if (error) throw new Error(error.message)
      await touchFood(c.food_id, baby.id, familyId, c.date, profile?.id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['food'] })
    },
  })
}

/**
 * Reopening a meal takes back what finishing it wrote. Deleting one
 * consumption by hand did not: the food stayed «introducido», with a «última
 * vez» pointing at something that no longer existed. Same undo, same rules —
 * only the app's own bookkeeping, never a status a parent set themselves.
 */
export function useDeleteConsumption() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await supabase.from('consumptions')
        .select('food_id, baby_id').eq('id', id).maybeSingle()
      const row = data as { food_id: string; baby_id: string | null } | null

      const { error } = await supabase.from('consumptions').delete().eq('id', id)
      if (error) throw new Error(error.message)

      if (row?.baby_id) await untouchFood(row.food_id, row.baby_id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['food'] })
    },
  })
}

/* ------------------------------------------------------------- reactions */

export function useReactions(foodId?: string) {
  const familyId = useFamilyId()
  const { babyId } = useBabyContext()
  return useQuery({
    queryKey: ['reactions', familyId, babyId, foodId ?? 'all'],
    enabled: !!familyId,
    queryFn: async () => {
      let q = supabase.from('reactions')
        .select('*, foods ( id, name_en, name_es, category )')
        .eq('family_id', familyId!)
        .order('occurred_at', { ascending: false })
      if (babyId) q = q.eq('baby_id', babyId)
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
  const { babyId } = useBabyContext()
  return useQuery({
    queryKey: ['mealsForFood', foodId, babyId],
    enabled: !!foodId,
    queryFn: async () => {
      const res = await supabase.from('meal_items')
        .select('kind, meals ( id, date, meal_type, name, status, baby_id )')
        .eq('food_id', foodId!)
      if (res.error) throw new Error(res.error.message)
      const rows = (res.data ?? []) as unknown as { meals: Meal; kind: string }[]
      const seen = new Set<string>()
      return rows
        .map((r) => r.meals)
        // This sits under the switcher, so it answers for the child it is
        // showing. A plate with no name on it was the whole table's.
        .filter((m) => m && (!m.baby_id || m.baby_id === babyId))
        .filter((m) => !seen.has(m.id) && seen.add(m.id))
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
  /** The child this plate is for; null means everybody at the table. */
  baby_id?: string | null
  foods: { food_id: string; quantity?: string | null }[]
}

export function useSaveMeal() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  // Who the plate is for. With one child the question does not arise and it
  // is theirs, which is also what keeps their meals going with them if they
  // are ever deleted. With brothers or sisters it is whoever was chosen, and
  // null means the whole table.
  const { babies } = useBabyContext()
  const only = babies.length === 1 ? babies[0].id : null
  return useMutation({
    mutationFn: async (input: MealInput) => {
      const base = {
        date: input.date,
        meal_type: input.meal_type,
        name: input.name,
        notes: input.notes ?? null,
        photo_url: input.photo_url ?? null,
        recipe_id: input.recipe_id ?? null,
        baby_id: only ?? input.baby_id ?? null,
      }
      let mealId = input.id
      if (mealId) {
        const { error } = await supabase.from('meals').update(base).eq('id', mealId)
        if (error) throw new Error(error.message)
      } else {
        const { data, error } = await supabase.from('meals').insert({
          ...base, family_id: familyId, created_by: profile?.id,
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

/**
 * Who ate this is written on the meal: one child, or nobody in particular,
 * which means the table shared it. So finishing a meal writes a row for each
 * child it was for and moves each one's own history forward — one of them
 * may have met the carrot weeks before the other, and after this they both
 * have.
 */
export function useCompleteMeal() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { babies } = useBabyContext()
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

      // one row per food actually eaten, for each child this plate was for
      const ate = meal.baby_id
        ? babies.filter((b) => b.id === meal.baby_id)
        : babies
      await supabase.from('consumptions').delete().eq('meal_id', meal.id)
      if (input.foods.length && ate.length) {
        const { error } = await supabase.from('consumptions').insert(
          ate.flatMap((b) => input.foods.map((f) => ({
            family_id: familyId,
            baby_id: b.id,
            food_id: f.food_id,
            meal_id: meal.id,
            date: meal.date,
            texture: input.texture ?? null,
            preparation: input.preparation ?? null,
            notes: input.observations ?? null,
            created_by: profile?.id,
          }))),
        )
        if (error) throw new Error(error.message)
        // One pair, one row: no two of these write the same place, so they
        // can go together. Finishing a plate of five foods for two children
        // used to be twenty trips to the server, one after another, with a
        // parent watching a spinner over mobile data.
        await Promise.all(
          ate.flatMap((b) =>
            input.foods.map((f) => touchFood(f.food_id, b.id, familyId!, meal.date, profile?.id)),
          ),
        )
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
async function untouchFood(foodId: string, babyId: string) {
  const { data: f } = await supabase.from('baby_foods')
    .select('id, status').eq('baby_id', babyId).eq('food_id', foodId).maybeSingle()
  const row = f as Pick<BabyFood, 'id' | 'status'> | null
  if (!row) return
  const appSet = row.status === 'introduced'

  const { data } = await supabase.from('consumptions')
    .select('date').eq('food_id', foodId).eq('baby_id', babyId).order('date')
  const dates = ((data ?? []) as { date: string }[]).map((c) => c.date)

  if (!dates.length) {
    // Nothing eaten after all. For a parent-set food there is nothing of
    // ours left to take back.
    if (!appSet) return
    await supabase.from('baby_foods').update({
      status: 'not_introduced',
      first_introduced_at: null,
      last_consumed_at: null,
      introduced_by: null,
    }).eq('id', row.id)
    return
  }
  await supabase.from('baby_foods').update({
    last_consumed_at: dates[dates.length - 1],
    ...(appSet ? { first_introduced_at: dates[0] } : {}),
  }).eq('id', row.id)
}

export function useReopenMeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (mealId: string) => {
      // Which food, for which child, read before the rows go away. A meal
      // the whole table shared has to be taken back from each of them.
      const { data: eaten } = await supabase.from('consumptions')
        .select('food_id, baby_id').eq('meal_id', mealId)
      const pairs = [...new Map(
        ((eaten ?? []) as { food_id: string; baby_id: string | null }[])
          .filter((c) => c.baby_id)
          .map((c) => [`${c.baby_id}:${c.food_id}`, c]),
      ).values()]

      await supabase.from('consumptions').delete().eq('meal_id', mealId)
      await supabase.from('meal_items').delete().eq('meal_id', mealId).eq('kind', 'actual')
      const { error } = await supabase.from('meals').update({
        status: 'planned', completed_at: null, completed_by: null, rating: null,
      }).eq('id', mealId)
      if (error) throw new Error(error.message)

      // Completing the meal may have marked foods as introduced; it did not
      // happen after all.
      await Promise.all(pairs.map((c) => untouchFood(c.food_id, c.baby_id!)))
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meals'] })
      qc.invalidateQueries({ queryKey: ['consumptions'] })
      qc.invalidateQueries({ queryKey: ['foods'] })
      qc.invalidateQueries({ queryKey: ['recipeStats'] })
    },
  })
}

/**
 * Write a set of suggested meals into the planner, after the family has
 * looked at them and dropped the ones they did not want.
 *
 * Nothing is written until they press the button: suggesting is free, and
 * this is the one step that touches the week everybody shares.
 */
export function useApplySuggestions() {
  const qc = useQueryClient()
  const familyId = useFamilyId()
  const { profile } = useAuth()
  const { babies } = useBabyContext()
  const only = babies.length === 1 ? babies[0].id : null
  return useMutation({
    mutationFn: async (input: { suggestions: Suggestion[]; replacing: string[] }) => {
      if (input.replacing.length) {
        const { error } = await supabase.from('meals').delete().in('id', input.replacing)
        if (error) throw new Error(error.message)
      }
      if (!input.suggestions.length) return 0

      const { data, error } = await supabase.from('meals').insert(
        input.suggestions.map((s) => ({
          family_id: familyId,
          baby_id: only ?? s.baby_id,
          date: s.date,
          meal_type: s.meal_type,
          name: s.recipe.name,
          recipe_id: s.recipe.id,
          created_by: profile?.id,
        })),
      ).select('id, date, meal_type, baby_id')
      if (error) throw new Error(error.message)

      // Match each new row back to the suggestion it came from by the slot it
      // fills, not by the order it came back in: a suggestion is the only one
      // for its day, sitting and child, so the slot is a safe name for it and
      // nothing hangs on what the server decides to return first.
      const rows = (data ?? []) as Pick<Meal, 'id' | 'date' | 'meal_type' | 'baby_id'>[]
      const slot = (m: { date: string; meal_type: string; baby_id: string | null }) =>
        `${m.date}|${m.meal_type}|${m.baby_id ?? 'all'}`
      const bySlot = new Map(rows.map((r) => [slot(r), r.id]))

      const items = input.suggestions.flatMap((s) =>
        (s.recipe.recipe_ingredients ?? []).map((ing) => ({
          meal_id: bySlot.get(slot({ ...s, baby_id: only ?? s.baby_id })),
          food_id: ing.food_id,
          kind: 'planned',
          quantity: ing.quantity,
        })),
      ).filter((i) => i.meal_id)
      if (items.length) {
        const { error: itemsError } = await supabase.from('meal_items').insert(items)
        if (itemsError) throw new Error(itemsError.message)
      }
      return input.suggestions.length
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meals'] }),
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
  const { babies } = useBabyContext()
  const only = babies.length === 1 ? babies[0].id : null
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
        // A copy is for whoever the original was for.
        baby_id: only ?? input.meal.baby_id ?? null,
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
    // No amounts: the list is what to buy, not how much. The column stays
    // for what is already written in it.
    mutationFn: async (items: { label: string; food_id?: string | null }[]) => {
      if (!items.length) return
      const { error } = await supabase.from('shopping_items').insert(
        items.map((i) => ({
          family_id: familyId, label: i.label, food_id: i.food_id ?? null,
          created_by: profile?.id,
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
