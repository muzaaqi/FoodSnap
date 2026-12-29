# Phase 2 Slice 3: Add / Edit Recipe Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Screen 4 (`Add / Edit Recipe` in `src/app/recipe/form.tsx`) supporting both Create and Edit modes, camera-first dish photo capture with gallery fallback and denied-permission notice, `@tanstack/react-form` + Zod Standard Schema validation with inline `text-danger` errors, dynamic ingredient and cooking step rows, permanent image storage, haptic success feedback, and keyboard-safe scrolling.

**Architecture:** Pure draft validation and conversion helpers (`RecipeFormDraft`, `recipeDraftSchema`, `createEmptyRecipeDraft`, `recipeToDraft`, `draftToRecipeFormValues`, `readFieldError`) live in `src/lib/recipeFormHelpers.ts` with Bun unit tests. `src/app/recipe/form.tsx` mounts a thin route wrapper that loads the existing recipe when `recipeId` is provided and passes initial draft values into a dedicated inner form component using `@tanstack/react-form` (`useForm`), HeroUI Native (`TextField`, `Label`, `Input`, `TextArea`, `FieldError`, `Button`), `CategoryChips`, `imageStorage.ts`, and `recipeService.ts`.

**Tech Stack:** Expo SDK 58, Expo Router, TypeScript (strict), `@tanstack/react-form`, Zod (Standard Schema), `@tanstack/react-query`, HeroUI Native, Uniwind, `@sketchyicons/react-native`, `expo-image`, `expo-haptics`, `bun test`, Biome.

**Spec:** `TASK.md` (Phase 2 Slice 3), `PRODUCT.md` (Section 4.4 & Section 6), `DESIGN.md` (Sections 2, 3, 4, 6, 8, 9), `AGENTS.md`.

## Global Constraints

- Continue on the active `feat/recipe-form-camera` branch (zero direct commits to `main`).
- Never call `expo-sqlite` or Drizzle directly in `src/app/recipe/form.tsx`; use `getRecipe`, `createRecipe`, `updateRecipe`, and `RECIPE_QUERY_KEYS` from `@/services/recipeService`.
- Never store temporary picker URIs; use `captureRecipePhoto`, `pickRecipePhotoFromGallery`, and `saveImagePermanently` from `@/services/imageStorage`.
- Wrap screen root with `<View className="flex-1 bg-background"><SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>` (never put Uniwind `className` directly on `SafeAreaView`).
- Every input and selector group must have an explicit visible label (`Label` / `font-sans-semibold text-sm text-foreground`) above the control, full width (`w-full`), and inline `text-danger` errors directly under invalid fields.
- Zero raw hex colors, zero emojis, zero code comments, zero single-letter identifiers, `>=44px` touch targets, `accessibilityLabel` on icon-only buttons.
- Every task must pass `bun test src` and `bun run check` (`tsc --noEmit` + `biome check .`) before committing.

## Review Focus

1. **Editing an imported TheMealDB recipe whose category is not in `RECIPE_CATEGORIES` (e.g. `"Seafood"` or `"Beef"`):** The category selector chips must include the recipe's current category if it is outside `RECIPE_CATEGORIES` so the user does not lose or see an unselected category when editing an imported meal. (Pinned in Task 2.)
2. **Optional `servings` left blank by the user:** `PRODUCT.md` specifies `servings` is optional and defaults to `1`; leaving the `Servings` input empty must validate cleanly and save as `1`, whereas typing `"0"` or `"abc"` must show an inline validation error. (Pinned in Task 1.)
3. **Editing mode form hydration timing:** Mounting `useForm` before `getRecipe(recipeId)` finishes would lock `defaultValues` to an empty draft; rendering the form component only after edit data resolves guarantees clean pre-population without stale state. (Pinned in Task 2.)
4. **Denied camera permission fallback:** When `captureRecipePhoto()` returns `{ status: 'denied' }`, show a calm `bg-warning-soft` notice explaining that the user can still choose from the gallery or save without a photo. (Pinned in Task 2.)
5. **Invalid submission blocked with clear inline errors:** Submitting an empty form or a form with a 2-character title, out-of-range cooking time (`0` or `1500`), or blank ingredient/step row must be blocked by Zod Standard Schema and show inline `text-danger` messages under each offending field. (Pinned in Task 1 & Task 2.)

---

## File Structure

- **Create:** `src/lib/recipeFormHelpers.ts` — `RecipeFormDraft`, `recipeDraftSchema`, `createEmptyRecipeDraft`, `recipeToDraft`, `draftToRecipeFormValues`, `readFieldError`.
- **Create:** `src/lib/recipeFormHelpers.test.ts` — Bun unit tests pinning draft validation, optional servings default, numeric parsing, and Create/Edit conversions.
- **Modify:** `src/app/recipe/form.tsx` — Complete Screen 4 (`Add / Edit Recipe`) with photo capture zone, `@tanstack/react-form`, HeroUI Native fields, dynamic ingredient/step rows, inline errors, haptics, and keyboard-safe scrolling.
- **Modify:** `TASK.md` — Check off all 6 Phase 2 Slice 3 items and mark Slice 3 status `Done`.

---

### Task 1: Pure Recipe Form Draft Schema and Conversion Helpers (TDD)

**Files:**
- Create: `src/lib/recipeFormHelpers.ts`
- Test: `src/lib/recipeFormHelpers.test.ts`

**Interfaces:**
- Consumes: `Recipe` from `'@/lib/recipeMappers'`, `IngredientItem`, `RECIPE_CATEGORIES`, `RecipeFormValues`, `ingredientSchema`, `recipeFormSchema` from `'@/lib/validation'`.
- Produces:
  - `export type RecipeFormDraft = { title: string; category: string; cookingTimeText: string; servingsText: string; ingredients: IngredientItem[]; steps: string[]; imageUri: string | null }`
  - `export const recipeDraftSchema`
  - `export function createEmptyRecipeDraft(): RecipeFormDraft`
  - `export function recipeToDraft(recipe: Recipe): RecipeFormDraft`
  - `export function draftToRecipeFormValues(draft: RecipeFormDraft): RecipeFormValues`
  - `export function readFieldError(errors: readonly unknown[]): string | null`

- [ ] **Step 1: Write failing unit tests in `src/lib/recipeFormHelpers.test.ts`**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/lib/recipeFormHelpers.test.ts`
Expected: FAIL (`Cannot find module './recipeFormHelpers'`)

- [ ] **Step 3: Implement `src/lib/recipeFormHelpers.ts`**

Implement `recipeDraftSchema` validating `cookingTimeText` (`/^\d+$/` and `1..1440`), `servingsText` (empty string allowed or `/^\d+$/` and `>=1`), `title` (`3..80`), `category` (non-empty), `ingredients` (`min(1)` of `ingredientSchema`), `steps` (`min(1)` of trimmed non-empty strings), and `imageUri` (`string | null`). Implement `createEmptyRecipeDraft`, `recipeToDraft`, `draftToRecipeFormValues`, and `readFieldError`.

- [ ] **Step 4: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 5: Commit Task 1**

```bash
git add src/lib/recipeFormHelpers.ts src/lib/recipeFormHelpers.test.ts
git commit -m "feat(recipe-form): add draft validation schema, conversion helpers, and unit tests"
```

---

### Task 2: Build Add / Edit Recipe Screen (`src/app/recipe/form.tsx`)

**Files:**
- Modify: `src/app/recipe/form.tsx`

**Interfaces:**
- Consumes: `useForm` from `'@tanstack/react-form'`, `useMutation`, `useQuery`, `useQueryClient` from `'@tanstack/react-query'`, `NotificationFeedbackType`, `notificationAsync` from `'expo-haptics'`, `Image` from `'expo-image'`, `router`, `useLocalSearchParams` from `'expo-router'`, `Button`, `FieldError`, `Input`, `Label`, `TextArea`, `TextField` from `'heroui-native'`, `ArrowLeft`, `Camera`, `Image as ImageIcon`, `Plus`, `Trash2` from `'@sketchyicons/react-native'`, `CategoryChips`, `EmptyState`, `RECIPE_CATEGORIES`, `recipeDraftSchema`, `createEmptyRecipeDraft`, `recipeToDraft`, `draftToRecipeFormValues`, `readFieldError`, `captureRecipePhoto`, `pickRecipePhotoFromGallery`, `saveImagePermanently`, `createRecipe`, `getRecipe`, `updateRecipe`, `RECIPE_QUERY_KEYS`.
- Produces: Complete Screen 4 (`Add / Edit Recipe`) fulfilling `PRODUCT.md` Section 4.4 and `DESIGN.md` Section 6.

- [ ] **Step 1: Implement `RecipeFormScreen` and inner `RecipeFormEditor` in `src/app/recipe/form.tsx`**

- Outer `RecipeFormScreen`:
  - Parse `recipeId` from `useLocalSearchParams<{ recipeId?: string }>()`.
  - If editing (`Number.isInteger(numericRecipeId) && numericRecipeId > 0`), fetch existing recipe via `useQuery({ queryKey: RECIPE_QUERY_KEYS.detail(numericRecipeId), queryFn: () => getRecipe(numericRecipeId) })`.
  - Render loading state while fetching edit recipe, or `EmptyState` (`"Recipe not found"`, `"Go Back"`) if edit target doesn't exist.
  - Render `<RecipeFormEditor key={existingRecipe ? \`edit-\${existingRecipe.id}\` : 'create'} initialDraft={existingRecipe ? recipeToDraft(existingRecipe) : createEmptyRecipeDraft()} editingRecipeId={existingRecipe?.id ?? null} />`.
- Inner `RecipeFormEditor`:
  - Uses `useForm({ defaultValues: initialDraft, validators: { onSubmit: recipeDraftSchema }, onSubmit: async ({ value }) => { ... } })`.
  - Saves via `saveMutation`: persists photo (`value.imageUri ? await saveImagePermanently(value.imageUri) : null`), converts via `draftToRecipeFormValues`, calls `updateRecipe` or `createRecipe`, invalidates `RECIPE_QUERY_KEYS.all` (and `detail` if editing), calls `void notificationAsync(NotificationFeedbackType.Success)`, and calls `router.back()`.
  - Photo capture zone at top: `expo-image` preview (`aspect-[4/3] w-full rounded-2xl`) with `Camera`, `Gallery`, and `Remove` buttons when photo is set, or cozy empty capture box (`bg-surface-secondary border border-border rounded-2xl`) with `Take Photo` (primary) and `Choose from Gallery` (secondary) when empty, plus calm `bg-warning-soft` notice when camera or gallery permission is denied.
  - Explicitly labeled full-width fields: `Title`, `Category` (`CategoryChips` merging `initialDraft.category` if outside `RECIPE_CATEGORIES`), `Cooking Time (min)` + `Servings` row, dynamic `Ingredients` rows (`Name` + `Measure` + remove + `+ Add Ingredient`), dynamic `Cooking Steps` rows (step number `tabular-nums` + `TextArea` + remove + `+ Add Step`), inline `FieldError` / `text-danger` messages under every invalid field, and full-width primary submit button (`Save Recipe` / `Update Recipe`).
  - Wrapped in `<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>` + `<ScrollView keyboardShouldPersistTaps="handled">`.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 2**

```bash
git add src/app/recipe/form.tsx
git commit -m "feat(recipe-form): build Add and Edit Recipe screen with camera, validation, and dynamic rows"
```

---

### Task 3: Update `TASK.md` and Final Verification

**Files:**
- Modify: `TASK.md`

**Interfaces:**
- Consumes: Completed Tasks 1–2.
- Produces: Updated `TASK.md` marking Slice 3 `Done`.

- [ ] **Step 1: Tick all 6 Phase 2 Slice 3 checkboxes and set Slice 3 status to `Done` in `TASK.md`**

Update Slice 3 row status to `Done` and tick all 6 items under `### Slice 3 — Screen 4: Add / Edit Recipe (src/app/recipe/form.tsx)`.

- [ ] **Step 2: Run full verification suite**

Run: `bun test src && bun run check && bun run status`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0, `bun run status` reports `expo go compatible`.

- [ ] **Step 3: Commit Task 3**

```bash
git add TASK.md
git commit -m "docs(task): mark Slice 3 (Add / Edit Recipe) complete"
```
