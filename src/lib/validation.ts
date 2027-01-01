import { z } from 'zod';

export const RECIPE_CATEGORIES = [
  'Main Course',
  'Snack',
  'Dessert',
  'Drink',
  'Breakfast',
  'Other',
] as const;

export const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required'),
  measure: z.string().trim().default(''),
});

export const recipeFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(80, 'Title must be 80 characters or fewer'),
  category: z.string().trim().min(1, 'Category is required'),
  cookingTime: z
    .number()
    .int('Cooking time must be a whole number')
    .min(1, 'Cooking time must be at least 1 minute')
    .max(1440, 'Cooking time must be 1440 minutes or fewer'),
  servings: z
    .number()
    .int('Servings must be a whole number')
    .min(1, 'Servings must be at least 1')
    .default(1),
  ingredients: z.array(ingredientSchema).min(1, 'Add at least one ingredient'),
  steps: z
    .array(z.string().trim().min(1, 'Step cannot be empty'))
    .min(1, 'Add at least one cooking step'),
  imageUri: z.string().nullable().optional(),
});

export const mealDbImportSchema = recipeFormSchema.extend({
  ingredients: z.array(ingredientSchema),
  steps: z.array(z.string().trim().min(1, 'Step cannot be empty')),
});

export type IngredientItem = z.infer<typeof ingredientSchema>;
export type RecipeFormValues = z.infer<typeof recipeFormSchema>;
