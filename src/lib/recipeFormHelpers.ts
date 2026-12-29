import { z } from 'zod';
import type { Recipe } from '@/lib/recipeMappers';
import {
  RECIPE_CATEGORIES,
  type RecipeFormValues,
  recipeFormSchema,
} from '@/lib/validation';

const draftIngredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required'),
  measure: z.string().trim(),
});

export const recipeDraftSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(80, 'Title must be 80 characters or fewer'),
  category: z.string().trim().min(1, 'Category is required'),
  cookingTimeText: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), {
      message: 'Cooking time must be a whole number',
    })
    .refine(
      (value) => {
        const minutes = Number(value);
        return minutes >= 1 && minutes <= 1440;
      },
      { message: 'Cooking time must be between 1 and 1440 minutes' },
    ),
  servingsText: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || /^\d+$/.test(value), {
      message: 'Servings must be a whole number',
    })
    .refine((value) => value.length === 0 || Number(value) >= 1, {
      message: 'Servings must be at least 1',
    }),
  ingredients: z
    .array(draftIngredientSchema)
    .min(1, 'Add at least one ingredient'),
  steps: z
    .array(z.string().trim().min(1, 'Step cannot be empty'))
    .min(1, 'Add at least one cooking step'),
  imageUri: z.string().nullable(),
});

export type RecipeFormDraft = z.infer<typeof recipeDraftSchema>;

export function createEmptyRecipeDraft(): RecipeFormDraft {
  return {
    title: '',
    category: RECIPE_CATEGORIES[0],
    cookingTimeText: '',
    servingsText: '1',
    ingredients: [{ name: '', measure: '' }],
    steps: [''],
    imageUri: null,
  };
}

export function recipeToDraft(recipe: Recipe): RecipeFormDraft {
  return {
    title: recipe.title,
    category: recipe.category,
    cookingTimeText: String(recipe.cookingTime),
    servingsText: String(recipe.servings),
    ingredients:
      recipe.ingredients.length > 0
        ? recipe.ingredients.map((ingredient) => ({
            name: ingredient.name,
            measure: ingredient.measure,
          }))
        : [{ name: '', measure: '' }],
    steps: recipe.steps.length > 0 ? [...recipe.steps] : [''],
    imageUri: recipe.imageUri,
  };
}

export function draftToRecipeFormValues(
  draft: RecipeFormDraft,
): RecipeFormValues {
  const parsedDraft = recipeDraftSchema.parse(draft);
  const servings =
    parsedDraft.servingsText.length === 0
      ? 1
      : Number(parsedDraft.servingsText);

  return recipeFormSchema.parse({
    title: parsedDraft.title,
    category: parsedDraft.category,
    cookingTime: Number(parsedDraft.cookingTimeText),
    servings,
    ingredients: parsedDraft.ingredients,
    steps: parsedDraft.steps,
    imageUri: parsedDraft.imageUri,
  });
}

export function readFieldError(errors: readonly unknown[]): string | null {
  const firstError = errors[0];
  if (typeof firstError === 'string' && firstError.trim().length > 0) {
    return firstError;
  }
  if (firstError && typeof firstError === 'object' && 'message' in firstError) {
    const message = (firstError as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  }
  return null;
}
