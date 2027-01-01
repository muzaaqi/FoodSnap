/// <reference types="bun-types" />

import { describe, expect, test } from 'bun:test';
import {
  buildMealThumbUrl,
  extractIngredients,
  mapMealToRecipeInput,
  mapRawMealToDetail,
  mapRawMealToSummary,
  parseInstructions,
} from './mealDbMappers';
import { mealDbImportSchema, recipeFormSchema } from './validation';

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

  test('parseInstructions cleans numbered, bulleted, and HTML-formatted steps', () => {
    expect(
      parseInstructions(
        '<p>Step 1: Preheat the oven.</p><li>2. Mix the ingredients.</li>\r\n*Bake until golden.',
      ),
    ).toEqual([
      'Preheat the oven.',
      'Mix the ingredients.',
      'Bake until golden.',
    ]);
  });

  test('parseInstructions separates adjacent numbered steps in one line', () => {
    expect(
      parseInstructions(
        '1.For the caramel melt the sugar. 2.Preheat the oven. 3.Heat the milk.',
      ),
    ).toEqual([
      'For the caramel melt the sugar.',
      'Preheat the oven.',
      'Heat the milk.',
    ]);
  });

  test('parseInstructions removes standalone step labels from recipe paragraphs', () => {
    expect(
      parseInstructions(
        'For the caramel, melt the sugar.\r\n\r\n2\r\nPreheat the oven.\r\n\r\n3\r\nHeat the milk.',
      ),
    ).toEqual([
      'For the caramel, melt the sugar.',
      'Preheat the oven.',
      'Heat the milk.',
    ]);

    expect(
      parseInstructions(
        'step 1\r\nPut the tomatoes in a food processor.\r\n\r\nSTEP 2\r\nAdd the remaining ingredients.',
      ),
    ).toEqual([
      'Put the tomatoes in a food processor.',
      'Add the remaining ingredients.',
    ]);
  });

  test('parseInstructions preserves temperature numbers followed by a sentence', () => {
    expect(
      parseInstructions(
        'step 1\r\nMix the ingredients.\r\n\r\nstep 2\r\nHeat the oven to 220C/200C fan/gas 6. Divide the mixture into portions.\r\n\r\nstep 3\r\nCook until done.',
      ),
    ).toEqual([
      'Mix the ingredients.',
      'Heat the oven to 220C/200C fan/gas 6. Divide the mixture into portions.',
      'Cook until done.',
    ]);
  });

  test('maps TheMealDB ingredient measures and instruction paragraphs from the response shape', () => {
    const detail = mapRawMealToDetail({
      idMeal: '52772',
      strMeal: 'Teriyaki Chicken Casserole',
      strInstructions:
        'Preheat the oven.\r\nCombine the sauce ingredients.\r\n*Meanwhile, cook the vegetables.\r\nServe with rice.',
      strIngredient1: 'soy sauce',
      strMeasure1: '3/4 cup',
      strIngredient2: 'water',
      strMeasure2: '1/2 cup',
      strIngredient3: 'brown sugar',
      strMeasure3: '1/4 cup',
      strIngredient9: 'brown rice',
      strMeasure9: '3 cups',
      strIngredient10: '',
      strMeasure10: '',
    });

    expect(detail?.ingredients).toEqual([
      { name: 'soy sauce', measure: '3/4 cup' },
      { name: 'water', measure: '1/2 cup' },
      { name: 'brown sugar', measure: '1/4 cup' },
      { name: 'brown rice', measure: '3 cups' },
    ]);
    expect(detail?.steps).toEqual([
      'Preheat the oven.',
      'Combine the sauce ingredients.',
      'Meanwhile, cook the vegetables.',
      'Serve with rice.',
    ]);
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

  test('meal imports preserve empty ingredient and instruction lists without placeholders', () => {
    const detail = mapRawMealToDetail({
      idMeal: '52771',
      strMeal: 'Spicy Arrabiata Penne',
      strInstructions: '',
    });

    expect(detail).not.toBeNull();
    if (!detail) {
      return;
    }

    const input = mapMealToRecipeInput(detail);

    expect(input.ingredients).toEqual([]);
    expect(input.steps).toEqual([]);
    expect(mealDbImportSchema.safeParse(input).success).toBe(true);
    expect(recipeFormSchema.safeParse(input).success).toBe(false);
  });
});
