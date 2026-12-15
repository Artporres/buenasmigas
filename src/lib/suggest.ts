/**
 * Filling the week's empty slots from the family's own recipes.
 *
 * What this is, and is not. It does not advise on how to feed anybody, it
 * does not decide what a child is ready for, and it never reaches for a food
 * nobody has given them yet. It shuffles what the family has already written
 * down — their recipes, and the foods each child has already had without
 * trouble — into the gaps in their week, so nobody has to type the same four
 * dinners every Sunday night.
 *
 * Three rules it does not break:
 *
 *   1. Only recipes the family wrote. Nothing invented, nothing imported.
 *   2. Only foods already introduced or well tolerated, for the child who is
 *      going to eat it. A food in review is out — the family marked it so.
 *   3. What is already planned stays planned, unless the family asks for it
 *      to be replaced.
 *
 * It is a pure function so it can be read, argued with and tested without a
 * database or a browser in the way.
 */
import type { Food, FoodStatus, Meal, MealType, Recipe } from './types'

export interface SuggestBaby {
  id: string
  name: string
}

export interface Suggestion {
  date: string
  meal_type: MealType
  /** The child it is for; null when every child can eat it. */
  baby_id: string | null
  recipe: Recipe
}

/**
 * Something worth saying out loud about the result. The screen turns these
 * into sentences; keeping them as data means the reasoning can be tested.
 */
export type SuggestNote =
  | { kind: 'variety'; recipes: number; meals: number }
  | { kind: 'repeated'; name: string; times: number }
  | { kind: 'nothingFor'; meal_type: MealType; baby?: string; n: number }
  | { kind: 'kept'; n: number }
  | { kind: 'inReview'; recipe: string; food: Food; baby?: string }
  | { kind: 'noIngredients'; n: number }
  | { kind: 'noRecipes' }

export interface SuggestInput {
  /** The days to fill, as ISO dates. */
  days: string[]
  mealTypes: MealType[]
  babies: SuggestBaby[]
  /** The family's recipes, with their ingredients. */
  recipes: Recipe[]
  /** Every child's food history, keyed `babyId:foodId`. */
  statuses: Map<string, FoodStatus>
  /** What is already in those days. */
  existing: Meal[]
  /** Meals before this week, to avoid suggesting last Tuesday's dinner again. */
  history: Meal[]
  /** Clear what is already planned and suggest for those slots too. */
  replace: boolean
  /** Injected so a test can be deterministic. */
  random?: () => number
  /** Today, as an ISO date; only used to measure how long ago something was cooked. */
  today: string
}

export interface SuggestResult {
  suggestions: Suggestion[]
  notes: SuggestNote[]
  /** Planned meals that were left exactly as they were. */
  kept: Meal[]
  /** Planned meals to delete first, when replacing. */
  replaced: Meal[]
}

/** Which recipe categories belong in which sitting. */
const CATEGORIES_FOR: Record<MealType, string[]> = {
  breakfast: ['breakfast'],
  lunch: ['lunch', 'puree', 'finger_food', 'other'],
  snack: ['snack'],
  dinner: ['dinner', 'puree', 'finger_food', 'other'],
}

const EATABLE: FoodStatus[] = ['introduced', 'well_tolerated']

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')
  return Math.round(ms / 86400000)
}

export function suggestMenu(input: SuggestInput): SuggestResult {
  const random = input.random ?? Math.random
  const notes: SuggestNote[] = []
  const suggestions: Suggestion[] = []

  const withIngredients = input.recipes.filter((r) => (r.recipe_ingredients ?? []).length > 0)
  const blank = input.recipes.length - withIngredients.length
  if (!withIngredients.length) {
    if (blank > 0) notes.push({ kind: 'noIngredients', n: blank })
    notes.push({ kind: 'noRecipes' })
    return { suggestions, notes, kept: [], replaced: [] }
  }

  // ---- who can eat what -------------------------------------------------
  //
  // A recipe suits a child when every one of its ingredients is a food that
  // child has already had and is not in review. One ingredient is enough to
  // rule it out: a plate is not partly edible.
  const suits = new Map<string, Set<string>>() // recipe id -> baby ids
  const reviewBlocked: Extract<SuggestNote, { kind: 'inReview' }>[] = []
  for (const recipe of withIngredients) {
    const ok = new Set<string>()
    for (const baby of input.babies) {
      let fine = true
      for (const ing of recipe.recipe_ingredients ?? []) {
        const status = input.statuses.get(`${baby.id}:${ing.food_id}`) ?? 'not_introduced'
        if (!EATABLE.includes(status)) {
          fine = false
          // Worth repeating back only when the family themselves flagged it.
          if (status === 'needs_review' && ing.foods) {
            reviewBlocked.push({
              kind: 'inReview',
              recipe: recipe.name,
              food: ing.foods,
              baby: input.babies.length > 1 ? baby.name : undefined,
            })
          }
          break
        }
      }
      if (fine) ok.add(baby.id)
    }
    suits.set(recipe.id, ok)
  }

  // ---- how long since each was cooked -----------------------------------
  const lastCooked = new Map<string, string>()
  for (const meal of input.history) {
    if (!meal.recipe_id) continue
    const seen = lastCooked.get(meal.recipe_id)
    if (!seen || seen < meal.date) lastCooked.set(meal.recipe_id, meal.date)
  }

  // ---- what is already there --------------------------------------------
  const inRange = input.existing.filter((m) => input.days.includes(m.date))
  const replaced = input.replace ? inRange.filter((m) => m.status === 'planned') : []
  const standing = inRange.filter((m) => !replaced.includes(m))


  const usedInBatch = new Map<string, number>()
  const missedBySlot = new Map<string, number>()

  for (const date of input.days) {
    const sameDay: Suggestion[] = []

    for (const type of input.mealTypes) {
      // Who still has nothing in this sitting. A meal for everybody covers
      // everybody; a meal for one child covers only them.
      const here = standing.filter((m) => m.date === date && m.meal_type === type)
      const covered = new Set<string>()
      for (const m of here) {
        if (m.baby_id === null) input.babies.forEach((b) => covered.add(b.id))
        else covered.add(m.baby_id)
      }
      const missing = input.babies.filter((b) => !covered.has(b.id))
      if (!missing.length) continue

      const allMissing = missing.length === input.babies.length

      /** The best recipe for a given audience, or nothing if there is none. */
      const pick = (forBabies: SuggestBaby[]): Recipe | null => {
        const fits = withIngredients.filter((r) => {
          if (!CATEGORIES_FOR[type].includes(r.category)) return false
          const ok = suits.get(r.id)!
          return forBabies.every((b) => ok.has(b.id))
        })
        if (!fits.length) return null

        let best: Recipe | null = null
        let bestScore = Infinity
        for (const r of fits) {
          // Repeating the same recipe inside the week is the worst.
          let score = (usedInBatch.get(r.id) ?? 0) * 1000

          // Then eating the same thing twice in one day. Chicken and potato
          // for lunch and again for dinner is what a parent notices first,
          // so this weighs more than any of it being cooked last week.
          const mine = new Set((r.recipe_ingredients ?? []).map((i) => i.food_id))
          for (const other of sameDay) {
            for (const i of other.recipe.recipe_ingredients ?? []) {
              if (mine.has(i.food_id)) score += 30
            }
          }

          // And last, something that was on the table recently.
          const last = lastCooked.get(r.id)
          if (last) {
            const ago = daysBetween(last, input.today)
            if (ago < 14) score += (14 - ago) * 4
          }
          // A nudge, so two equally good recipes do not always come out in
          // the same order.
          score += random()
          if (score < bestScore) {
            bestScore = score
            best = r
          }
        }
        return best
      }

      const shared = allMissing ? pick(input.babies) : null
      if (shared) {
        const s: Suggestion = { date, meal_type: type, baby_id: null, recipe: shared }
        suggestions.push(s)
        sameDay.push(s)
        usedInBatch.set(shared.id, (usedInBatch.get(shared.id) ?? 0) + 1)
        continue
      }

      // Nothing everybody can share: each child gets their own.
      for (const baby of missing) {
        const own = pick([baby])
        if (!own) {
          const key = `${type}|${input.babies.length > 1 ? baby.name : ''}`
          missedBySlot.set(key, (missedBySlot.get(key) ?? 0) + 1)
          continue
        }
        const s: Suggestion = { date, meal_type: type, baby_id: baby.id, recipe: own }
        suggestions.push(s)
        sameDay.push(s)
        usedInBatch.set(own.id, (usedInBatch.get(own.id) ?? 0) + 1)
      }
    }
  }

  // ---- what to say about it ---------------------------------------------
  //
  // The headline first, then what was left alone, then the awkward parts.
  // Few enough lines that they get read: a recipe coming round twice in a
  // week is not news, so only the ones that really come round are named.
  const distinct = new Set(suggestions.map((s) => s.recipe.id)).size
  if (suggestions.length) {
    notes.push({ kind: 'variety', recipes: distinct, meals: suggestions.length })
  }
  if (standing.length) notes.push({ kind: 'kept', n: standing.length })

  const often = [...usedInBatch.entries()]
    .filter(([, times]) => times >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
  for (const [id, times] of often) {
    const r = withIngredients.find((x) => x.id === id)!
    notes.push({ kind: 'repeated', name: r.name, times })
  }
  for (const [key, n] of missedBySlot) {
    const [type, baby] = key.split('|')
    notes.push({ kind: 'nothingFor', meal_type: type as MealType, baby: baby || undefined, n })
  }
  // Only the first few, and never the same recipe twice: this is a hint, not
  // an inventory.
  const seenReview = new Set<string>()
  for (const note of reviewBlocked) {
    if (seenReview.has(note.recipe)) continue
    seenReview.add(note.recipe)
    notes.push(note)
    if (seenReview.size === 3) break
  }

  if (blank > 0) notes.push({ kind: 'noIngredients', n: blank })

  return { suggestions, notes, kept: standing, replaced }
}
