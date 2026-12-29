export const THEMEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1/';
export const THEMEALDB_ATTRIBUTION =
  'Recipe data and imagery: TheMealDB (https://www.themealdb.com/)';

export function buildMealDetailUrl(idMeal: string): string {
  return `https://www.themealdb.com/meal/${encodeURIComponent(idMeal)}`;
}
