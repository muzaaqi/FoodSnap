import { count, desc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { recipes } from '@/db/schema';
import {
  filterRecipes,
  type Recipe,
  type RecipeListFilters,
  type RecipeSource,
  toRecipe,
} from '@/lib/recipeMappers';
import {
  mealDbImportSchema,
  type RecipeFormValues,
  recipeFormSchema,
} from '@/lib/validation';
import { deleteStoredImage } from '@/services/imageStorage';

export type CreateRecipeInput = RecipeFormValues & {
  source?: RecipeSource;
  externalId?: string | null;
  area?: string | null;
  sourceUrl?: string | null;
  youtubeUrl?: string | null;
  isFavorite?: boolean;
};

export const RECIPE_QUERY_KEYS = {
  all: ['recipes'] as const,
  list: (filters?: RecipeListFilters) =>
    ['recipes', 'list', filters ?? {}] as const,
  detail: (recipeId: number) => ['recipes', 'detail', recipeId] as const,
  count: ['recipes', 'count'] as const,
};

const SAMPLE_RECIPES: readonly CreateRecipeInput[] = [
  {
    title: 'Garlic Butter Chicken Rice',
    category: 'Main Course',
    area: 'Homemade',
    cookingTime: 30,
    servings: 2,
    ingredients: [
      { name: 'Chicken breast', measure: '300 g' },
      { name: 'Cooked rice', measure: '2 cups' },
      { name: 'Garlic', measure: '4 cloves, minced' },
      { name: 'Unsalted butter', measure: '2 tbsp' },
      { name: 'Soy sauce', measure: '1 tbsp' },
      { name: 'Salt and pepper', measure: 'To taste' },
    ],
    steps: [
      'Cut the chicken breast into bite-sized pieces and season with salt and pepper.',
      'Melt half of the butter in a skillet over medium heat and sear the chicken until golden.',
      'Add the remaining butter and minced garlic, cooking until fragrant.',
      'Stir in the cooked rice and soy sauce, tossing well until heated through.',
      'Serve warm with extra black pepper if desired.',
    ],
    imageUri: null,
    source: 'local',
    isFavorite: true,
  },
  {
    title: 'Crispy Banana Fritters',
    category: 'Snack',
    area: 'Indonesian',
    cookingTime: 20,
    servings: 4,
    ingredients: [
      { name: 'Ripe bananas', measure: '4 pieces' },
      { name: 'All-purpose flour', measure: '1 cup' },
      { name: 'Sugar', measure: '2 tbsp' },
      { name: 'Cold water', measure: '3/4 cup' },
      { name: 'Pinch of salt', measure: '1/4 tsp' },
    ],
    steps: [
      'Whisk flour, sugar, salt, and cold water in a bowl until smooth.',
      'Slice the bananas lengthwise into halves.',
      'Dip each banana slice into the batter until evenly coated.',
      'Pan-fry or deep-fry over medium heat until golden and crisp.',
      'Drain on paper towels and serve warm.',
    ],
    imageUri: null,
    source: 'local',
    isFavorite: false,
  },
  {
    title: 'Warm Cinnamon Oatmeal Bowl',
    category: 'Breakfast',
    area: 'Homemade',
    cookingTime: 10,
    servings: 1,
    ingredients: [
      { name: 'Rolled oats', measure: '1/2 cup' },
      { name: 'Milk or water', measure: '1 cup' },
      { name: 'Ground cinnamon', measure: '1/2 tsp' },
      { name: 'Honey', measure: '1 tbsp' },
      { name: 'Sliced banana', measure: '1/2 piece' },
    ],
    steps: [
      'Combine oats, milk or water, and cinnamon in a small saucepan.',
      'Simmer gently over low heat for 5 to 7 minutes, stirring occasionally.',
      'Transfer to a bowl and drizzle with honey.',
      'Top with sliced banana and serve right away.',
    ],
    imageUri: null,
    source: 'local',
    isFavorite: false,
  },
  {
    title: 'Honey Lemon Iced Tea',
    category: 'Drink',
    area: 'Homemade',
    cookingTime: 10,
    servings: 2,
    ingredients: [
      { name: 'Black tea bags', measure: '2 bags' },
      { name: 'Hot water', measure: '2 cups' },
      { name: 'Fresh lemon juice', measure: '2 tbsp' },
      { name: 'Honey', measure: '2 tbsp' },
      { name: 'Ice cubes', measure: 'To fill glasses' },
    ],
    steps: [
      'Steep the tea bags in hot water for 4 minutes, then discard the bags.',
      'Stir in honey while the tea is warm until dissolved.',
      'Let the tea cool slightly, then stir in fresh lemon juice.',
      'Pour over ice cubes and serve chilled.',
    ],
    imageUri: null,
    source: 'local',
    isFavorite: false,
  },
];

export async function listRecipes(
  filters?: RecipeListFilters,
): Promise<Recipe[]> {
  const rows = await db.select().from(recipes).orderBy(desc(recipes.updatedAt));
  const mappedRecipes = rows.map((row) => toRecipe(row));
  return filterRecipes(mappedRecipes, filters);
}

export async function getRecipe(recipeId: number): Promise<Recipe | null> {
  const rows = await db
    .select()
    .from(recipes)
    .where(eq(recipes.id, recipeId))
    .limit(1);
  const row = rows[0];
  return row ? toRecipe(row) : null;
}

export async function getRecipeByExternalId(
  externalId: string,
): Promise<Recipe | null> {
  const rows = await db
    .select()
    .from(recipes)
    .where(eq(recipes.externalId, externalId))
    .limit(1);
  const row = rows[0];
  return row ? toRecipe(row) : null;
}

export async function createRecipe(input: CreateRecipeInput): Promise<Recipe> {
  const recipeSchema =
    input.source === 'themealdb' ? mealDbImportSchema : recipeFormSchema;
  const parsed = recipeSchema.parse(input);
  const timestamp = Date.now();

  const [insertedRow] = await db
    .insert(recipes)
    .values({
      title: parsed.title,
      category: parsed.category,
      area: input.area ?? null,
      cookingTime: parsed.cookingTime,
      servings: parsed.servings,
      ingredients: JSON.stringify(parsed.ingredients),
      steps: JSON.stringify(parsed.steps),
      imageUri: parsed.imageUri ?? null,
      source: input.source ?? 'local',
      externalId: input.externalId ?? null,
      sourceUrl: input.sourceUrl ?? null,
      youtubeUrl: input.youtubeUrl ?? null,
      isFavorite: input.isFavorite ?? false,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning();

  return toRecipe(insertedRow);
}

export async function updateRecipe(
  recipeId: number,
  input: RecipeFormValues,
): Promise<Recipe> {
  const parsed = recipeFormSchema.parse(input);
  const existing = await getRecipe(recipeId);
  if (!existing) {
    throw new Error('Recipe not found');
  }

  const nextImageUri = parsed.imageUri ?? null;
  const [updatedRow] = await db
    .update(recipes)
    .set({
      title: parsed.title,
      category: parsed.category,
      cookingTime: parsed.cookingTime,
      servings: parsed.servings,
      ingredients: JSON.stringify(parsed.ingredients),
      steps: JSON.stringify(parsed.steps),
      imageUri: nextImageUri,
      updatedAt: Date.now(),
    })
    .where(eq(recipes.id, recipeId))
    .returning();

  if (existing.imageUri && existing.imageUri !== nextImageUri) {
    deleteStoredImage(existing.imageUri);
  }

  return toRecipe(updatedRow);
}

export async function deleteRecipe(recipeId: number): Promise<void> {
  const existing = await getRecipe(recipeId);
  if (!existing) {
    return;
  }

  await db.delete(recipes).where(eq(recipes.id, recipeId));
  deleteStoredImage(existing.imageUri);
}

export async function toggleFavorite(recipeId: number): Promise<boolean> {
  const existing = await getRecipe(recipeId);
  if (!existing) {
    throw new Error('Recipe not found');
  }

  const nextFavorite = !existing.isFavorite;
  await db
    .update(recipes)
    .set({
      isFavorite: nextFavorite,
      updatedAt: Date.now(),
    })
    .where(eq(recipes.id, recipeId));

  return nextFavorite;
}

export async function getRecipeCount(): Promise<number> {
  const result = await db.select({ total: count() }).from(recipes);
  return result[0]?.total ?? 0;
}

export async function seedSampleRecipes(): Promise<number> {
  for (const sample of SAMPLE_RECIPES) {
    await createRecipe(sample);
  }
  return SAMPLE_RECIPES.length;
}

export async function clearAllRecipes(): Promise<void> {
  const existingRows = await db
    .select({ imageUri: recipes.imageUri })
    .from(recipes);
  await db.delete(recipes);
  for (const row of existingRows) {
    deleteStoredImage(row.imageUri);
  }
}
