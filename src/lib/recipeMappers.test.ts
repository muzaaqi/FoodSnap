import { describe, expect, test } from 'bun:test';
import {
  filterRecipes,
  normalizeRecipeStep,
  normalizeRecipeSteps,
  parseIngredientsJson,
  parseStepsJson,
  toRecipe,
} from './recipeMappers';

describe('recipeMappers', () => {
  test('parseIngredientsJson parses valid ingredients and recovers on malformed JSON', () => {
    expect(
      parseIngredientsJson(
        JSON.stringify([
          { name: 'Garlic', measure: '2 cloves' },
          { name: 'Salt', measure: '' },
        ]),
      ),
    ).toEqual([
      { name: 'Garlic', measure: '2 cloves' },
      { name: 'Salt', measure: '' },
    ]);
    expect(parseIngredientsJson('{broken-json')).toEqual([]);
    expect(parseIngredientsJson('null')).toEqual([]);
  });

  test('parseStepsJson trims non-empty steps and recovers on malformed JSON', () => {
    expect(
      parseStepsJson(JSON.stringify([' Boil water ', '', 'Serve'])),
    ).toEqual(['Boil water', 'Serve']);
    expect(parseStepsJson('not-json')).toEqual([]);
  });

  test('normalizeRecipeStep removes duplicate step labels and keeps the instruction text', () => {
    expect(normalizeRecipeStep('1.For the caramel place sugar in a pan.')).toBe(
      'For the caramel place sugar in a pan.',
    );
    expect(normalizeRecipeStep('Step 1: 1.*Cook the onions.')).toBe(
      'Cook the onions.',
    );
    expect(normalizeRecipeStep('2)Add the vegetables.')).toBe(
      'Add the vegetables.',
    );
    expect(normalizeRecipeStep('step 1')).toBe('');
    expect(normalizeRecipeStep('2')).toBe('');
    expect(normalizeRecipeStep('1.5 cups of milk')).toBe('1.5 cups of milk');
  });

  test('normalizeRecipeSteps separates numbered instructions stored in one local step', () => {
    expect(
      normalizeRecipeSteps([
        '1.For the caramel melt the sugar. 2.Preheat the oven.',
        '3.Heat the milk.',
      ]),
    ).toEqual([
      'For the caramel melt the sugar.',
      'Preheat the oven.',
      'Heat the milk.',
    ]);
  });

  test('toRecipe maps a SQLite RecipeRow into a typed Recipe', () => {
    const recipe = toRecipe({
      id: 1,
      title: 'Garlic Pasta',
      category: 'Main Course',
      area: 'Italian',
      cookingTime: 20,
      servings: 2,
      ingredients: JSON.stringify([{ name: 'Garlic', measure: '3 cloves' }]),
      steps: JSON.stringify(['Boil pasta', 'Toss with garlic oil']),
      imageUri: null,
      source: 'local',
      externalId: null,
      sourceUrl: null,
      youtubeUrl: null,
      isFavorite: true,
      createdAt: 1000,
      updatedAt: 2000,
    });

    expect(recipe.id).toBe(1);
    expect(recipe.ingredients).toEqual([
      { name: 'Garlic', measure: '3 cloves' },
    ]);
    expect(recipe.steps).toEqual(['Boil pasta', 'Toss with garlic oil']);
    expect(recipe.isFavorite).toBe(true);
  });

  test('filterRecipes matches title or ingredient case-insensitively and applies category and favorites filters', () => {
    const pasta = toRecipe({
      id: 1,
      title: 'Tomato Pasta',
      category: 'Main Course',
      area: null,
      cookingTime: 25,
      servings: 2,
      ingredients: JSON.stringify([
        { name: 'Roasted Garlic', measure: '2 cloves' },
      ]),
      steps: JSON.stringify(['Cook']),
      imageUri: null,
      source: 'local',
      externalId: null,
      sourceUrl: null,
      youtubeUrl: null,
      isFavorite: true,
      createdAt: 1000,
      updatedAt: 2000,
    });
    const icedTea = toRecipe({
      id: 2,
      title: 'Lemon Iced Tea',
      category: 'Drink',
      area: null,
      cookingTime: 5,
      servings: 1,
      ingredients: JSON.stringify([{ name: 'Black Tea', measure: '1 bag' }]),
      steps: JSON.stringify(['Steep']),
      imageUri: null,
      source: 'themealdb',
      externalId: '52772',
      sourceUrl: null,
      youtubeUrl: null,
      isFavorite: false,
      createdAt: 1000,
      updatedAt: 3000,
    });

    expect(filterRecipes([pasta, icedTea], { query: '  garlic ' })).toEqual([
      pasta,
    ]);
    expect(filterRecipes([pasta, icedTea], { query: 'LEMON' })).toEqual([
      icedTea,
    ]);
    expect(filterRecipes([pasta, icedTea], { category: 'Drink' })).toEqual([
      icedTea,
    ]);
    expect(filterRecipes([pasta, icedTea], { category: 'Favorites' })).toEqual([
      pasta,
    ]);
    expect(filterRecipes([pasta, icedTea], { favoritesOnly: true })).toEqual([
      pasta,
    ]);
    expect(
      filterRecipes([pasta, icedTea], { category: 'All', query: '' }),
    ).toEqual([pasta, icedTea]);
  });
});
