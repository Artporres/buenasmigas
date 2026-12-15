export type FoodCategory =
  | 'fruits' | 'vegetables' | 'grains' | 'meat'
  | 'fish' | 'eggs' | 'legumes' | 'dairy' | 'other'

export type FoodStatus =
  | 'not_introduced' | 'introduced' | 'well_tolerated' | 'needs_review'

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner'
export type MealStatus = 'planned' | 'completed'
export type ItemKind = 'planned' | 'actual'

export interface Family {
  id: string
  name: string
  owner_id: string | null
  created_at: string
}

export interface Profile {
  id: string
  family_id: string | null
  display_name: string
  email: string | null
  locale: string
  avatar_url: string | null
  created_at: string
}

export interface Baby {
  id: string
  family_id: string
  name: string
  birth_date: string | null
  avatar_url: string | null
}

/**
 * What has happened between one child and one food. The food itself says
 * what it is; this says what it has been for them.
 */
export interface BabyFood {
  id: string
  family_id: string
  baby_id: string
  food_id: string
  status: FoodStatus
  first_introduced_at: string | null
  last_consumed_at: string | null
  introduced_by: string | null
  updated_at: string
}

export interface Food {
  id: string
  family_id: string
  name_en: string
  name_es: string
  category: FoodCategory
  /** The old single note, in English. Nothing reads it; see 07_food_descriptions.sql. */
  description: string | null
  description_en: string | null
  description_es: string | null
  tags: string[]
  image_url: string | null
  status: FoodStatus
  first_introduced_at: string | null
  last_consumed_at: string | null
  is_custom: boolean
  created_by: string | null
  introduced_by: string | null
  created_at: string
}

export interface Recipe {
  id: string
  family_id: string
  name: string
  description: string | null
  instructions: string | null
  prep_minutes: number | null
  category: string
  notes: string | null
  photo_url: string | null
  is_favorite: boolean
  created_by: string | null
  created_at: string
  recipe_ingredients?: RecipeIngredient[]
}

export interface RecipeIngredient {
  id: string
  recipe_id: string
  food_id: string
  quantity: string | null
  position: number
  foods?: Food
}

export interface MealItem {
  id: string
  meal_id: string
  food_id: string
  kind: ItemKind
  quantity: string | null
  foods?: Food
}

export interface Meal {
  id: string
  family_id: string
  baby_id: string | null
  date: string
  meal_type: MealType
  name: string
  status: MealStatus
  recipe_id: string | null
  notes: string | null
  photo_url: string | null
  observations: string | null
  rating: number | null
  completed_at: string | null
  created_by: string | null
  completed_by: string | null
  created_at: string
  meal_items?: MealItem[]
  recipes?: Pick<Recipe, 'id' | 'name'> | null
}

export interface Consumption {
  id: string
  family_id: string
  food_id: string
  baby_id: string | null
  meal_id: string | null
  date: string
  preparation: string | null
  texture: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  foods?: Food
}

export interface Reaction {
  id: string
  family_id: string
  food_id: string
  baby_id: string | null
  occurred_at: string
  symptoms: string[]
  severity: string | null
  notes: string | null
  photo_url: string | null
  created_by: string | null
  foods?: Food
}

export interface ShoppingItem {
  id: string
  family_id: string
  label: string
  food_id: string | null
  quantity: string | null
  checked: boolean
  created_by: string | null
  created_at: string
}
