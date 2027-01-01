import type { RecipeRow } from '@/db/schema';
import { type IngredientItem, ingredientSchema } from '@/lib/validation';

export type RecipeSource = 'local' | 'themealdb';

export type Recipe = {
  id: number;
  title: string;
  category: string;
  area: string | null;
  cookingTime: number;
  servings: number;
  ingredients: IngredientItem[];
  steps: string[];
  imageUri: string | null;
  source: RecipeSource;
  externalId: string | null;
  sourceUrl: string | null;
  youtubeUrl: string | null;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
};

export type RecipeListFilters = {
  query?: string;
  category?: string;
  favoritesOnly?: boolean;
};

const RECIPE_STEP_SEPARATOR =
  /\r?\n+|(?<=[.!?])\s+(?=(?:step\s+\d+(?:\s*[:.)-]|\s+)|\d+[.)](?!\d)))/i;

export function normalizeRecipeStep(step: string): string {
  const trimmedStep = step.trim();
  if (/^\d+$/.test(trimmedStep)) {
    return '';
  }

  return trimmedStep
    .replace(
      /^(?:(?:step\s+\d+(?:\s*[:.)-]\s*|\s+|$))|(?:\d+[.)](?!\d)\s*)|(?:[*•]\s*)|(?:-\s+))+/i,
      '',
    )
    .trim();
}

export function normalizeRecipeSteps(steps: readonly string[]): string[] {
  return steps.flatMap((step) =>
    step
      .split(RECIPE_STEP_SEPARATOR)
      .map(normalizeRecipeStep)
      .filter((instruction) => instruction.length > 0),
  );
}

export function parseIngredientsJson(rawJson: string): IngredientItem[] {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const items: IngredientItem[] = [];
    for (const candidate of parsed) {
      const result = ingredientSchema.safeParse(candidate);
      if (result.success) {
        items.push(result.data);
      }
    }
    return items;
  } catch {
    return [];
  }
}

export function parseStepsJson(rawJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const items: string[] = [];
    for (const candidate of parsed) {
      if (typeof candidate === 'string') {
        const trimmed = candidate.trim();
        if (trimmed.length > 0) {
          items.push(trimmed);
        }
      }
    }
    return items;
  } catch {
    return [];
  }
}

export function toRecipe(row: RecipeRow): Recipe {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    area: row.area,
    cookingTime: row.cookingTime,
    servings: row.servings,
    ingredients: parseIngredientsJson(row.ingredients),
    steps: parseStepsJson(row.steps),
    imageUri: row.imageUri,
    source: row.source,
    externalId: row.externalId,
    sourceUrl: row.sourceUrl,
    youtubeUrl: row.youtubeUrl,
    isFavorite: row.isFavorite,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function filterRecipes(
  recipeList: readonly Recipe[],
  filters?: RecipeListFilters,
): Recipe[] {
  const normalizedQuery = filters?.query?.trim().toLowerCase() ?? '';
  const selectedCategory = filters?.category?.trim() ?? 'All';
  const favoritesOnly =
    Boolean(filters?.favoritesOnly) || selectedCategory === 'Favorites';

  return recipeList.filter((recipe) => {
    if (favoritesOnly && !recipe.isFavorite) {
      return false;
    }

    if (
      selectedCategory.length > 0 &&
      selectedCategory !== 'All' &&
      selectedCategory !== 'Favorites' &&
      recipe.category !== selectedCategory
    ) {
      return false;
    }

    if (normalizedQuery.length === 0) {
      return true;
    }

    if (recipe.title.toLowerCase().includes(normalizedQuery)) {
      return true;
    }

    return recipe.ingredients.some((ingredient) =>
      ingredient.name.toLowerCase().includes(normalizedQuery),
    );
  });
}
