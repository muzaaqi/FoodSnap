import {
  buildMealThumbUrl,
  extractIngredients,
  type MealCategory,
  type MealDbRawMeal,
  type MealDetail,
  type MealSummary,
  mapMealToRecipeInput,
  mapRawMealToDetail,
  mapRawMealToSummary,
  parseInstructions,
} from '@/lib/mealDbMappers';

export type { MealCategory, MealDetail, MealSummary };
export {
  buildMealThumbUrl,
  extractIngredients,
  mapMealToRecipeInput,
  parseInstructions,
};

export const THEMEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1/';
export const THEMEALDB_ATTRIBUTION =
  'Recipe data and imagery: TheMealDB (https://www.themealdb.com/)';

const DEFAULT_TIMEOUT_MS = 10000;

export const MEALDB_QUERY_KEYS = {
  all: ['mealdb', 'all'] as const,
  categories: ['mealdb', 'categories'] as const,
  search: (query: string) => ['mealdb', 'search', query] as const,
  category: (category: string) => ['mealdb', 'category', category] as const,
  detail: (idMeal: string) => ['mealdb', 'detail', idMeal] as const,
  random: ['mealdb', 'random'] as const,
};

export type MealDbRequestOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

export class MealDbError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'MealDbError';
    this.status = status;
  }
}

export function buildMealDetailUrl(idMeal: string): string {
  return `https://www.themealdb.com/meal/${encodeURIComponent(idMeal)}`;
}

async function fetchMealDbJson(
  endpointPath: string,
  options?: MealDbRequestOptions,
): Promise<Record<string, unknown>> {
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (options?.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', handleExternalAbort, {
        once: true,
      });
    }
  }

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(`${THEMEALDB_BASE_URL}${endpointPath}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new MealDbError(
        `TheMealDB request failed with status ${response.status}`,
        response.status,
      );
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return {};
    }
    return payload as Record<string, unknown>;
  } catch (error) {
    if (error instanceof MealDbError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new MealDbError('TheMealDB request timed out');
    }
    throw new MealDbError('Unable to reach TheMealDB');
  } finally {
    clearTimeout(timeoutId);
    options?.signal?.removeEventListener('abort', handleExternalAbort);
  }
}

function readMealsArray(payload: Record<string, unknown>): MealDbRawMeal[] {
  if (!Array.isArray(payload.meals)) {
    return [];
  }
  return payload.meals.filter(
    (entry): entry is MealDbRawMeal =>
      Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry),
  );
}

export async function listExploreMeals(
  options?: MealDbRequestOptions,
): Promise<MealSummary[]> {
  const payload = await fetchMealDbJson('search.php?s=', options);
  const rawMeals = readMealsArray(payload);
  const summaries: MealSummary[] = [];

  for (const rawMeal of rawMeals) {
    const summary = mapRawMealToSummary(rawMeal);
    if (summary?.imageUri) {
      summaries.push(summary);
    }
  }

  return summaries;
}

export async function searchMealsByName(
  query: string,
  options?: MealDbRequestOptions,
): Promise<MealSummary[]> {
  const trimmedQuery = query.trim();
  if (trimmedQuery.length === 0) {
    return [];
  }

  const payload = await fetchMealDbJson(
    `search.php?s=${encodeURIComponent(trimmedQuery)}`,
    options,
  );
  const rawMeals = readMealsArray(payload);
  const summaries: MealSummary[] = [];

  for (const rawMeal of rawMeals) {
    const summary = mapRawMealToSummary(rawMeal);
    if (summary?.imageUri) {
      summaries.push(summary);
    }
  }

  return summaries;
}

export async function filterMealsByCategory(
  category: string,
  options?: MealDbRequestOptions,
): Promise<MealSummary[]> {
  const trimmedCategory = category.trim();
  if (trimmedCategory.length === 0) {
    return [];
  }

  const payload = await fetchMealDbJson(
    `filter.php?c=${encodeURIComponent(trimmedCategory)}`,
    options,
  );
  const rawMeals = readMealsArray(payload);
  const summaries: MealSummary[] = [];

  for (const rawMeal of rawMeals) {
    const summary = mapRawMealToSummary(rawMeal, trimmedCategory);
    if (summary) {
      summaries.push(summary);
    }
  }

  return summaries;
}

export async function lookupMealById(
  idMeal: string,
  options?: MealDbRequestOptions,
): Promise<MealDetail | null> {
  const trimmedId = idMeal.trim();
  if (trimmedId.length === 0) {
    return null;
  }

  const payload = await fetchMealDbJson(
    `lookup.php?i=${encodeURIComponent(trimmedId)}`,
    options,
  );
  const firstMeal = readMealsArray(payload)[0];
  return firstMeal ? mapRawMealToDetail(firstMeal) : null;
}

export async function getRandomMeal(
  options?: MealDbRequestOptions,
): Promise<MealDetail | null> {
  const payload = await fetchMealDbJson('random.php', options);
  const firstMeal = readMealsArray(payload)[0];
  return firstMeal ? mapRawMealToDetail(firstMeal) : null;
}

export async function listMealCategories(
  options?: MealDbRequestOptions,
): Promise<MealCategory[]> {
  const payload = await fetchMealDbJson('categories.php', options);
  if (!Array.isArray(payload.categories)) {
    return [];
  }

  const categories: MealCategory[] = [];
  for (const rawCategory of payload.categories) {
    if (
      !rawCategory ||
      typeof rawCategory !== 'object' ||
      Array.isArray(rawCategory)
    ) {
      continue;
    }
    const record = rawCategory as Record<string, unknown>;
    const id =
      typeof record.idCategory === 'string' ? record.idCategory.trim() : '';
    const name =
      typeof record.strCategory === 'string' ? record.strCategory.trim() : '';
    if (id.length === 0 || name.length === 0) {
      continue;
    }
    categories.push({
      id,
      name,
      imageUri:
        typeof record.strCategoryThumb === 'string'
          ? buildMealThumbUrl(record.strCategoryThumb)
          : null,
      description:
        typeof record.strCategoryDescription === 'string'
          ? record.strCategoryDescription.trim()
          : '',
    });
  }

  return categories;
}
