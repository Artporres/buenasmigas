import type { FoodCategory, FoodStatus, MealType } from './types'

export const FOOD_CATEGORIES: FoodCategory[] = [
  'fruits', 'vegetables', 'grains', 'meat', 'fish', 'eggs', 'legumes', 'dairy', 'other',
]

export const CATEGORY_EMOJI: Record<FoodCategory, string> = {
  fruits: '🍎', vegetables: '🥕', grains: '🌾', meat: '🍗',
  fish: '🐟', eggs: '🥚', legumes: '🫘', dairy: '🧀', other: '🥄',
}

export const FOOD_STATUSES: FoodStatus[] = [
  'not_introduced', 'introduced', 'well_tolerated', 'needs_review',
]

/** Every status badge pairs its colour with a word, never colour alone. */
export const STATUS_CLASS: Record<FoodStatus, string> = {
  not_introduced: 'bg-surface-variant text-on-surface-variant ring-outline-variant',
  introduced: 'bg-info-container text-on-info-container ring-info-container',
  well_tolerated: 'bg-success-container text-on-success-container ring-success-container',
  needs_review: 'bg-warning-container text-on-warning-container ring-warning-container',
}

/**
 * The ink of the status mark. Text colours, not backgrounds: the mark is
 * drawn, so its shape carries the meaning too and the colour only tints it.
 */
export const STATUS_DOT: Record<FoodStatus, string> = {
  not_introduced: 'text-muted',
  introduced: 'text-info',
  well_tolerated: 'text-success',
  needs_review: 'text-warning',
}

/** Pill colours per food category, each with a text tone that reads on it. */
export const CATEGORY_CLASS: Record<FoodCategory, string> = {
  fruits: 'bg-cat-fruits text-cat-fruits-text',
  vegetables: 'bg-cat-vegetables text-cat-vegetables-text',
  grains: 'bg-cat-grains text-cat-grains-text',
  meat: 'bg-cat-meat text-cat-meat-text',
  fish: 'bg-cat-fish text-cat-fish-text',
  eggs: 'bg-cat-eggs text-cat-eggs-text',
  legumes: 'bg-cat-legumes text-cat-legumes-text',
  dairy: 'bg-cat-dairy text-cat-dairy-text',
  other: 'bg-cat-other text-cat-other-text',
}

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner']

export const MEAL_EMOJI: Record<MealType, string> = {
  breakfast: '🌅', lunch: '🍽️', snack: '🍏', dinner: '🌙',
}

export const NUTRITION_TAGS = [
  'iron', 'protein', 'calcium', 'fiber', 'vitamin_c', 'vitamin_a',
  'omega3', 'healthy_fats', 'potassium', 'gluten', 'common_allergen', 'choking_risk',
]

export const RECIPE_CATEGORIES = [
  'breakfast', 'lunch', 'dinner', 'snack', 'puree', 'finger_food', 'other',
]

export const TEXTURES = ['puree', 'mashed', 'soft_pieces', 'finger_food', 'grated', 'liquid']

export const PREPARATIONS = ['steamed', 'boiled', 'roasted', 'baked', 'grilled', 'raw', 'blended']

export const SYMPTOMS = [
  'rash', 'hives', 'vomiting', 'diarrhea', 'gas', 'irritability',
  'swelling', 'cough', 'refusal', 'other',
]

export const SEVERITIES = ['mild', 'moderate', 'strong']
