import { describe, expect, test } from 'bun:test';
import { recipeFormSchema } from '@/lib/validation';
import {
  buildMealThumbUrl,
  extractIngredients,
  mapMealToRecipeInput,
  mapRawMealToDetail,
  mapRawMealToSummary,
  parseInstructions,
} from './mealDbMappers';

describe('mealDbMappers', () => {
  test('buildMealThumbUrl appends size variant cleanly and handles empty input', () => {
    expect(
      buildMealThumbUrl(
        'https://www.themealdb.com/images/media/meals/ustsqw1468250014.jpg',
        'medium',
      ),
    ).toBe(
      'https://www.themealdb.com/images/media/meals/ustsqw1468250014.jpg/medium',
    );
    expect(
      buildMealThumbUrl(
        'https://www.themealdb.com/images/media/meals/ustsqw1468250014.jpg/',
        'small',
      ),
    ).toBe(
      'https://www.themealdb.com/images/media/meals/ustsqw1468250014.jpg/small',
    );
    expect(buildMealThumbUrl('')).toBeNull();
    expect(buildMealThumbUrl(null)).toBeNull();
  });

  test('extractIngredients pairs slots 1..20 in order, trims whitespace, drops empties, keeps blank measures', () => {
    const ingredients = extractIngredients({
      strIngredient1: '  Penne Rigate ',
      strMeasure1: ' 1 pound ',
      strIngredient2: 'Salt',
      strMeasure2: '   ',
      strIngredient3: '   ',
      strMeasure3: '2 tbsp',
      strIngredient4: null,
      strMeasure4: '1 cup',
      strIngredient20: 'Basil',
      strMeasure20: null,
    });

    expect(ingredients).toEqual([
      { name: 'Penne Rigate', measure: '1 pound' },
      { name: 'Salt', measure: '' },
      { name: 'Basil', measure: '' },
    ]);
  });

  test('parseInstructions splits CRLF and LF lines into clean non-empty steps', () => {
    expect(
      parseInstructions('Boil water.\r\n\r\nAdd pasta.\n  Drain and serve.  '),
    ).toEqual(['Boil water.', 'Add pasta.', 'Drain and serve.']);
    expect(parseInstructions('   ')).toEqual([]);
    expect(parseInstructions(null)).toEqual([]);
  });

  test('mapRawMealToSummary uses fallbackCategory when filter.php omits strCategory', () => {
    expect(
      mapRawMealToSummary(
        {
          idMeal: '52772',
          strMeal: 'Teriyaki Chicken Casserole',
          strMealThumb: 'https://example.com/meal.jpg',
        },
        'Chicken',
      ),
    ).toEqual({
      idMeal: '52772',
      title: 'Teriyaki Chicken Casserole',
      imageUri: 'https://example.com/meal.jpg',
      category: 'Chicken',
      area: null,
    });
  });

  test('mapRawMealToDetail and mapMealToRecipeInput produce a Zod-valid CreateRecipeInput', () => {
    const longName = `${'A'.repeat(90)} Dish`;
    const detail = mapRawMealToDetail({
      idMeal: '52771',
      strMeal: longName,
      strCategory: 'Vegetarian',
      strArea: 'Italian',
      strInstructions: 'Step one.\r\nStep two.',
      strMealThumb: 'https://example.com/pasta.jpg',
      strSource: 'https://example.com/source',
      strYoutube: 'https://youtube.com/watch?v=123',
      strIngredient1: 'Garlic',
      strMeasure1: '3 cloves',
    });

    expect(detail).not.toBeNull();
    if (!detail) {
      return;
    }

    const input = mapMealToRecipeInput(detail);
    expect(input.title.length).toBeLessThanOrEqual(80);
    expect(input.source).toBe('themealdb');
    expect(input.externalId).toBe('52771');
    expect(input.area).toBe('Italian');
    expect(input.sourceUrl).toBe('https://example.com/source');
    expect(input.youtubeUrl).toBe('https://youtube.com/watch?v=123');
    expect(recipeFormSchema.safeParse(input).success).toBe(true);
  });
});
