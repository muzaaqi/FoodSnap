import { describe, expect, test } from 'bun:test';
import {
  createEmptyRecipeDraft,
  draftToRecipeFormValues,
  readFieldError,
  recipeDraftSchema,
  recipeToDraft,
} from './recipeFormHelpers';

describe('recipeFormHelpers', () => {
  test('recipeDraftSchema rejects short title, invalid cooking time, and empty ingredients/steps', () => {
    const invalid = recipeDraftSchema.safeParse({
      title: 'Hi',
      category: 'Main Course',
      cookingTimeText: '0',
      servingsText: 'abc',
      ingredients: [{ name: '   ', measure: '' }],
      steps: [''],
      imageUri: null,
    });

    expect(invalid.success).toBe(false);
  });

  test('draftToRecipeFormValues parses valid draft and defaults blank servings to 1', () => {
    const values = draftToRecipeFormValues({
      title: '  Garlic Rice  ',
      category: 'Main Course',
      cookingTimeText: '25',
      servingsText: '  ',
      ingredients: [{ name: ' Rice ', measure: ' 2 cups ' }],
      steps: [' Cook rice '],
      imageUri: null,
    });

    expect(values).toEqual({
      title: 'Garlic Rice',
      category: 'Main Course',
      cookingTime: 25,
      servings: 1,
      ingredients: [{ name: 'Rice', measure: '2 cups' }],
      steps: ['Cook rice'],
      imageUri: null,
    });
  });

  test('recipeToDraft pre-populates edit draft from a saved Recipe', () => {
    const draft = recipeToDraft({
      id: 7,
      title: 'Tomato Soup',
      category: 'Seafood',
      area: 'Italian',
      cookingTime: 35,
      servings: 4,
      ingredients: [{ name: 'Tomato', measure: '4 pcs' }],
      steps: ['Simmer tomatoes'],
      imageUri: 'file:///docs/recipe-images/a.jpg',
      source: 'local',
      externalId: null,
      sourceUrl: null,
      youtubeUrl: null,
      isFavorite: false,
      createdAt: 1000,
      updatedAt: 2000,
    });

    expect(draft.cookingTimeText).toBe('35');
    expect(draft.servingsText).toBe('4');
    expect(draft.category).toBe('Seafood');
    expect(draft.imageUri).toBe('file:///docs/recipe-images/a.jpg');
  });

  test('createEmptyRecipeDraft starts with 1 blank ingredient, 1 blank step, and servings 1', () => {
    const empty = createEmptyRecipeDraft();
    expect(empty.ingredients).toEqual([{ name: '', measure: '' }]);
    expect(empty.steps).toEqual(['']);
    expect(empty.servingsText).toBe('1');
  });

  test('readFieldError extracts message from Zod issue objects or plain strings', () => {
    expect(readFieldError([{ message: 'Title is too short' }])).toBe(
      'Title is too short',
    );
    expect(readFieldError(['Required field'])).toBe('Required field');
    expect(readFieldError([])).toBeNull();
  });
});
