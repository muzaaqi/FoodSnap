import { normalizeRecipeSteps } from '@/lib/recipeMappers';
import type { IngredientItem } from '@/lib/validation';
import type { CreateRecipeInput } from '@/services/recipeService';

export type MealThumbSize = 'small' | 'medium' | 'large';

export type MealDbRawMeal = Record<string, string | null | undefined>;

export type MealSummary = {
  idMeal: string;
  title: string;
  imageUri: string | null;
  category: string | null;
  area: string | null;
};

export type MealDetail = {
  idMeal: string;
  title: string;
  category: string;
  area: string | null;
  instructions: string;
  steps: string[];
  ingredients: IngredientItem[];
  imageUri: string | null;
  sourceUrl: string | null;
  youtubeUrl: string | null;
  mealDbUrl: string;
};

export type MealCategory = {
  id: string;
  name: string;
  imageUri: string | null;
  description: string;
};

const MAX_RECIPE_TITLE_LENGTH = 80;
const MIN_RECIPE_TITLE_LENGTH = 3;
const DEFAULT_IMPORT_COOKING_TIME = 30;
const DEFAULT_IMPORT_SERVINGS = 2;

function trimOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function buildMealThumbUrl(
  rawUrl: string | null | undefined,
  size?: MealThumbSize,
): string | null {
  const cleanedUrl = trimOptionalText(rawUrl);
  if (!cleanedUrl) {
    return null;
  }
  const normalizedUrl = cleanedUrl.replace(/\/+$/, '');
  return size ? `${normalizedUrl}/${size}` : normalizedUrl;
}

export function extractIngredients(meal: MealDbRawMeal): IngredientItem[] {
  const ingredients: IngredientItem[] = [];

  for (let slot = 1; slot <= 20; slot += 1) {
    const rawName = meal[`strIngredient${slot}`];
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (name.length === 0) {
      continue;
    }

    const rawMeasure = meal[`strMeasure${slot}`];
    const measure = typeof rawMeasure === 'string' ? rawMeasure.trim() : '';
    ingredients.push({ name, measure });
  }

  return ingredients;
}

export function parseInstructions(
  rawInstructions: string | null | undefined,
): string[] {
  if (typeof rawInstructions !== 'string') {
    return [];
  }

  const cleanedInstructions = rawInstructions
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|li|div)\s*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');

  return normalizeRecipeSteps([cleanedInstructions]);
}

export function mapRawMealToSummary(
  meal: MealDbRawMeal,
  fallbackCategory?: string | null,
): MealSummary | null {
  const idMeal = trimOptionalText(meal.idMeal);
  const title = trimOptionalText(meal.strMeal);
  if (!idMeal || !title) {
    return null;
  }

  return {
    idMeal,
    title,
    imageUri: buildMealThumbUrl(meal.strMealThumb),
    category:
      trimOptionalText(meal.strCategory) ?? trimOptionalText(fallbackCategory),
    area: trimOptionalText(meal.strArea),
  };
}

export function mapRawMealToDetail(meal: MealDbRawMeal): MealDetail | null {
  const idMeal = trimOptionalText(meal.idMeal);
  const title = trimOptionalText(meal.strMeal);
  if (!idMeal || !title) {
    return null;
  }

  const instructions = trimOptionalText(meal.strInstructions) ?? '';

  return {
    idMeal,
    title,
    category: trimOptionalText(meal.strCategory) ?? 'Other',
    area: trimOptionalText(meal.strArea),
    instructions,
    steps: parseInstructions(instructions),
    ingredients: extractIngredients(meal),
    imageUri: buildMealThumbUrl(meal.strMealThumb),
    sourceUrl: trimOptionalText(meal.strSource),
    youtubeUrl: trimOptionalText(meal.strYoutube),
    mealDbUrl: `https://www.themealdb.com/meal/${encodeURIComponent(idMeal)}`,
  };
}

export function mapMealToRecipeInput(meal: MealDetail): CreateRecipeInput {
  const trimmedTitle = meal.title.trim();
  const normalizedTitle =
    trimmedTitle.length < MIN_RECIPE_TITLE_LENGTH
      ? 'Untitled Recipe'
      : trimmedTitle.slice(0, MAX_RECIPE_TITLE_LENGTH).trim();

  return {
    title: normalizedTitle,
    category: meal.category.trim() || 'Other',
    area: meal.area,
    cookingTime: DEFAULT_IMPORT_COOKING_TIME,
    servings: DEFAULT_IMPORT_SERVINGS,
    ingredients: meal.ingredients,
    steps: meal.steps,
    imageUri: meal.imageUri,
    source: 'themealdb',
    externalId: meal.idMeal,
    sourceUrl: meal.sourceUrl ?? meal.mealDbUrl,
    youtubeUrl: meal.youtubeUrl,
    isFavorite: false,
  };
}
