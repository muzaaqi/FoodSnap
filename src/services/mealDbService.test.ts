import { describe, expect, test } from 'bun:test';
import {
  filterMealsByCategory,
  getRandomMeal,
  listMealCategories,
  lookupMealById,
  MealDbError,
  searchMealsByName,
} from './mealDbService';

function createJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('mealDbService', () => {
  test('searchMealsByName URL-encodes query and skips fetch on blank input', async () => {
    const requestedUrls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      requestedUrls.push(String(input));
      return createJsonResponse({
        meals: [
          {
            idMeal: '52772',
            strMeal: 'Chicken & Rice',
            strCategory: 'Chicken',
            strArea: 'Japanese',
            strMealThumb: 'https://example.com/chicken.jpg',
          },
        ],
      });
    };

    const blankResults = await searchMealsByName('   ', { fetchImpl });
    expect(blankResults).toEqual([]);
    expect(requestedUrls).toEqual([]);

    const results = await searchMealsByName('chicken & rice', { fetchImpl });
    expect(requestedUrls).toEqual([
      'https://www.themealdb.com/api/json/v1/1/search.php?s=chicken%20%26%20rice',
    ]);
    expect(results).toEqual([
      {
        idMeal: '52772',
        title: 'Chicken & Rice',
        imageUri: 'https://example.com/chicken.jpg',
        category: 'Chicken',
        area: 'Japanese',
      },
    ]);
  });

  test('guards non-array meals payloads (null, string, object) across endpoints', async () => {
    const payloads = [
      { meals: null },
      { meals: 'no data found' },
      { meals: {} },
    ];

    for (const payload of payloads) {
      const fetchImpl: typeof fetch = async () => createJsonResponse(payload);
      expect(await searchMealsByName('pasta', { fetchImpl })).toEqual([]);
      expect(await filterMealsByCategory('Seafood', { fetchImpl })).toEqual([]);
      expect(await lookupMealById('52772', { fetchImpl })).toBeNull();
      expect(await getRandomMeal({ fetchImpl })).toBeNull();
    }
  });

  test('filterMealsByCategory attaches requested category to summaries', async () => {
    const requestedUrls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      requestedUrls.push(String(input));
      return createJsonResponse({
        meals: [
          {
            idMeal: '52959',
            strMeal: 'Baked Salmon',
            strMealThumb: 'https://example.com/salmon.jpg',
          },
        ],
      });
    };

    const meals = await filterMealsByCategory('Seafood', { fetchImpl });
    expect(requestedUrls).toEqual([
      'https://www.themealdb.com/api/json/v1/1/filter.php?c=Seafood',
    ]);
    expect(meals).toEqual([
      {
        idMeal: '52959',
        title: 'Baked Salmon',
        imageUri: 'https://example.com/salmon.jpg',
        category: 'Seafood',
        area: null,
      },
    ]);
  });

  test('lookupMealById and getRandomMeal return full MealDetail records', async () => {
    const sampleMeal = {
      idMeal: '52771',
      strMeal: 'Spicy Arrabiata Penne',
      strCategory: 'Vegetarian',
      strArea: 'Italian',
      strInstructions: 'Boil water.\r\nCook penne.',
      strMealThumb: 'https://example.com/penne.jpg',
      strSource: 'https://example.com/source',
      strYoutube: 'https://youtube.com/watch?v=abc',
      strIngredient1: 'Penne',
      strMeasure1: '1 pound',
      strIngredient2: 'Salt',
      strMeasure2: '',
    };

    const lookupDetail = await lookupMealById('52771', {
      fetchImpl: async (input) => {
        expect(String(input)).toBe(
          'https://www.themealdb.com/api/json/v1/1/lookup.php?i=52771',
        );
        return createJsonResponse({ meals: [sampleMeal] });
      },
    });
    expect(lookupDetail?.ingredients).toEqual([
      { name: 'Penne', measure: '1 pound' },
      { name: 'Salt', measure: '' },
    ]);
    expect(lookupDetail?.steps).toEqual(['Boil water.', 'Cook penne.']);

    const randomDetail = await getRandomMeal({
      fetchImpl: async (input) => {
        expect(String(input)).toBe(
          'https://www.themealdb.com/api/json/v1/1/random.php',
        );
        return createJsonResponse({ meals: [sampleMeal] });
      },
    });
    expect(randomDetail?.idMeal).toBe('52771');
  });

  test('listMealCategories guards categories array and maps entries', async () => {
    const categories = await listMealCategories({
      fetchImpl: async () =>
        createJsonResponse({
          categories: [
            {
              idCategory: '1',
              strCategory: 'Beef',
              strCategoryThumb: 'https://example.com/beef.png',
              strCategoryDescription: 'Beef dishes',
            },
          ],
        }),
    });

    expect(categories).toEqual([
      {
        id: '1',
        name: 'Beef',
        imageUri: 'https://example.com/beef.png',
        description: 'Beef dishes',
      },
    ]);

    const emptyCategories = await listMealCategories({
      fetchImpl: async () => createJsonResponse({ categories: null }),
    });
    expect(emptyCategories).toEqual([]);
  });

  test('throws MealDbError on non-2xx status and request timeout', async () => {
    await expect(
      searchMealsByName('pasta', {
        fetchImpl: async () => createJsonResponse({ error: 'down' }, 500),
      }),
    ).rejects.toBeInstanceOf(MealDbError);

    await expect(
      searchMealsByName('pasta', {
        timeoutMs: 15,
        fetchImpl: async (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      }),
    ).rejects.toBeInstanceOf(MealDbError);
  });
});
