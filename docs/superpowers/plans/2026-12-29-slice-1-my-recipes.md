# Slice 1: My Recipes and Local CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the complete offline-first SQLite recipe service (`src/services/recipeService.ts`) with pure mappers/filters (`src/lib/recipeMappers.ts`) and build Screen 1 (`My Recipes` in `src/app/(tabs)/index.tsx`) with real-time title/ingredient search, quick category/favorites filtering, favorite toggling with haptics, pull-to-refresh, and explicit loading/empty/error states.

**Architecture:** Pure domain types, JSON parsers, row mappers, and search/category filtering live in `src/lib/recipeMappers.ts` so they can be unit-tested directly with `bun test` without native SQLite bindings. `src/services/recipeService.ts` encapsulates all Drizzle/SQLite queries, Zod validation (`recipeFormSchema`), and permanent image cleanup (`deleteStoredImage`), exposing centralized `RECIPE_QUERY_KEYS` for React Query. `src/app/(tabs)/index.tsx` stays thin, reading filter UI state from `useAppStore`, fetching/mutating via `@tanstack/react-query`, and composing HeroUI Native `SearchField`, `Button`, `SkeletonGroup`, plus shared `RecipeCard`, `CategoryChips`, and `EmptyState`.

**Tech Stack:** Expo SDK 58, Expo Router, TypeScript (strict), Drizzle ORM (`drizzle-orm/expo-sqlite`), Zod, `@tanstack/react-query`, Zustand, HeroUI Native (`SearchField`, `Button`, `SkeletonGroup`), Uniwind, `@sketchyicons/react-native`, `expo-haptics`, `bun test`, Biome.

**Spec:** `PRODUCT.md` (Section 4.1 & Section 6), `DESIGN.md` (Sections 2, 3, 5, 6, 8, 9, 10), `TASK.md` (Slice 1), `AGENTS.md`.

## Global Constraints

- Develop on a dedicated branch `feat/my-recipes` branched from `main` (zero direct commits to `main`).
- Never call `expo-sqlite` or Drizzle directly inside screen components; all local CRUD must go through `src/services/recipeService.ts`.
- All recipe mutations (`createRecipe`, `updateRecipe`) must validate input with `recipeFormSchema` (Zod) before writing to SQLite.
- Zero raw hex colors in screens or components; use semantic Uniwind classes or `useCSSVariable(...)` for SVG icon colors.
- Zero emojis, zero code comments, zero single-letter identifiers (`i`, `e`, `t`, `p`, `r`) or lazy abbreviations (`err`, `tmp`).
- Plural collections (`recipes`, `ingredients`, `steps`), singular entities (`recipe`, `ingredient`, `step`), named exports everywhere except `src/app/` route files (`default` export).
- English (`en-US`) for all UI copy, labels, and accessibility labels; no ampersands (`&`), no em dashes (`—`), no "engine".
- `EmptyState` renders directly on `bg-background` without card borders; `SkeletonGroup` uses `variant="none"` (zero synthetic pulse animation per `DESIGN.md`); icon-only buttons have `min-h-11 min-w-11` and `accessibilityLabel`.
- Every task must pass `bun test` (when tests exist) and `bun run check` (`tsc --noEmit` + `biome check .`) before committing.

## Review Focus

1. **Corrupted JSON in SQLite `ingredients` or `steps` columns:** If a stored row contains malformed JSON or unexpected types, `parseIngredientsJson` and `parseStepsJson` must recover cleanly to `[]` instead of crashing the entire `My Recipes` list. (Pinned in Task 1.)
2. **Real-time search matching ingredient names, not just titles:** `PRODUCT.md` requires filtering local recipes by **title or ingredient**; searching `"garlic"` must match a recipe titled `"Tomato Pasta"` that has `"Garlic"` in its ingredients list, case-insensitively with trimmed whitespace. (Pinned in Task 1.)
3. **Distinguishing truly empty database vs empty filter result:** When the database has 0 recipes, `My Recipes` must show the onboarding empty state (`Add Recipe` + `Explore Online`); when recipes exist but a search/category filter matches 0 items, it must show a filtered empty state with a `Clear Filters` button instead of telling the user they have no recipes. (Pinned in Task 3.)
4. **Orphaned local image files on update or delete:** `updateRecipe` must delete the previous permanent local image via `deleteStoredImage` only when `imageUri` actually changed, and `deleteRecipe` / `clearAllRecipes` must delete stored local images without crashing if `imageUri` is `null` or a remote TheMealDB URL. (Pinned in Task 2.)
5. **Rapid favorite toggle taps:** Tapping the favorite heart on `RecipeCard` must provide immediate `expo-haptics` feedback and keep React Query cache consistent without breaking list scroll position or throwing if the row was already removed. (Pinned in Task 2 & Task 3.)

---

## File Structure

- **Create:** `src/lib/recipeMappers.ts` — Pure `Recipe` domain types, `RecipeListFilters`, safe JSON parsers, `toRecipe` row mapper, and `filterRecipes` search/category matcher.
- **Create:** `src/lib/recipeMappers.test.ts` — Bun unit tests covering mapping, malformed JSON recovery, title/ingredient search, category & favorites filters.
- **Modify:** `src/services/recipeService.ts` — Full Drizzle/SQLite CRUD (`listRecipes`, `getRecipe`, `getRecipeByExternalId`, `createRecipe`, `updateRecipe`, `deleteRecipe`, `toggleFavorite`, `getRecipeCount`, `seedSampleRecipes`, `clearAllRecipes`) and `RECIPE_QUERY_KEYS`.
- **Modify:** `src/app/(tabs)/index.tsx` — Complete `My Recipes` screen with header + `+` CTA, HeroUI `SearchField`, `CategoryChips`, `FlatList` of `RecipeCard`, haptics, pull-to-refresh, skeleton loading, error retry, and dual empty states.
- **Modify:** `TASK.md` — Check off Slice 1 items and update Slice 1 status.

---

### Task 1: Pure Recipe Domain Model, Row Mappers and Filter Logic (TDD)

**Files:**
- Create: `src/lib/recipeMappers.ts`
- Test: `src/lib/recipeMappers.test.ts`

**Interfaces:**
- Consumes: `RecipeRow` from `'@/db/schema'`, `IngredientItem`, `ingredientSchema` from `'@/lib/validation'`.
- Produces:
  - `export type RecipeSource = 'local' | 'themealdb'`
  - `export type Recipe = { id: number; title: string; category: string; area: string | null; cookingTime: number; servings: number; ingredients: IngredientItem[]; steps: string[]; imageUri: string | null; source: RecipeSource; externalId: string | null; sourceUrl: string | null; youtubeUrl: string | null; isFavorite: boolean; createdAt: number; updatedAt: number }`
  - `export type RecipeListFilters = { query?: string; category?: string; favoritesOnly?: boolean }`
  - `export function parseIngredientsJson(rawJson: string): IngredientItem[]`
  - `export function parseStepsJson(rawJson: string): string[]`
  - `export function toRecipe(row: RecipeRow): Recipe`
  - `export function filterRecipes(recipeList: readonly Recipe[], filters?: RecipeListFilters): Recipe[]`

- [ ] **Step 1: Create feature branch `feat/my-recipes` from `main`**

Run: `git checkout -b feat/my-recipes`
Expected: Switched to a new branch `'feat/my-recipes'`

- [ ] **Step 2: Write failing unit tests in `src/lib/recipeMappers.test.ts`**

```ts
import { describe, expect, test } from 'bun:test';
import {
  filterRecipes,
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
    expect(parseStepsJson(JSON.stringify([' Boil water ', '', 'Serve']))).toEqual([
      'Boil water',
      'Serve',
    ]);
    expect(parseStepsJson('not-json')).toEqual([]);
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
    expect(recipe.ingredients).toEqual([{ name: 'Garlic', measure: '3 cloves' }]);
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
      ingredients: JSON.stringify([{ name: 'Roasted Garlic', measure: '2 cloves' }]),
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

    expect(filterRecipes([pasta, icedTea], { query: '  garlic ' })).toEqual([pasta]);
    expect(filterRecipes([pasta, icedTea], { query: 'LEMON' })).toEqual([icedTea]);
    expect(filterRecipes([pasta, icedTea], { category: 'Drink' })).toEqual([icedTea]);
    expect(filterRecipes([pasta, icedTea], { category: 'Favorites' })).toEqual([pasta]);
    expect(filterRecipes([pasta, icedTea], { favoritesOnly: true })).toEqual([pasta]);
    expect(filterRecipes([pasta, icedTea], { category: 'All', query: '' })).toEqual([
      pasta,
      icedTea,
    ]);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `bun test src/lib/recipeMappers.test.ts`
Expected: FAIL (`Cannot find module './recipeMappers'`)

- [ ] **Step 4: Implement `src/lib/recipeMappers.ts`**

Implement `parseIngredientsJson` (using `JSON.parse` inside `try/catch` + `z.array(ingredientSchema)` or per-item `safeParse` filtering valid items), `parseStepsJson` (`try/catch` + string array trimming non-empty items), `toRecipe(row)`, and `filterRecipes(recipeList, filters)` supporting `All`, `Favorites` (or `favoritesOnly: true`), exact category match, and trimmed case-insensitive substring match against `recipe.title` OR any `ingredient.name`.

- [ ] **Step 5: Run tests and Quality Gates**

Run: `bun test src/lib/recipeMappers.test.ts && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 6: Commit Task 1**

```bash
git add src/lib/recipeMappers.ts src/lib/recipeMappers.test.ts
git commit -m "feat(recipes): add pure recipe mappers, JSON parsers, and filter logic"
```

---

### Task 2: Local SQLite CRUD and Seed Service (`src/services/recipeService.ts`)

**Files:**
- Modify: `src/services/recipeService.ts`

**Interfaces:**
- Consumes: `db` from `'@/db/client'`, `recipes` from `'@/db/schema'`, `count`, `desc`, `eq` from `'drizzle-orm'`, `recipeFormSchema`, `RecipeFormValues` from `'@/lib/validation'`, `Recipe`, `RecipeListFilters`, `RecipeSource`, `filterRecipes`, `toRecipe` from `'@/lib/recipeMappers'`, `deleteStoredImage` from `'@/services/imageStorage'`.
- Produces:
  - `export type CreateRecipeInput = RecipeFormValues & { source?: RecipeSource; externalId?: string | null; area?: string | null; sourceUrl?: string | null; youtubeUrl?: string | null; isFavorite?: boolean }`
  - `export const RECIPE_QUERY_KEYS = { all: ['recipes'] as const, list: (filters?: RecipeListFilters) => ['recipes', 'list', filters ?? {}] as const, detail: (recipeId: number) => ['recipes', 'detail', recipeId] as const, count: ['recipes', 'count'] as const }`
  - `export async function listRecipes(filters?: RecipeListFilters): Promise<Recipe[]>`
  - `export async function getRecipe(recipeId: number): Promise<Recipe | null>`
  - `export async function getRecipeByExternalId(externalId: string): Promise<Recipe | null>`
  - `export async function createRecipe(input: CreateRecipeInput): Promise<Recipe>`
  - `export async function updateRecipe(recipeId: number, input: RecipeFormValues): Promise<Recipe>`
  - `export async function deleteRecipe(recipeId: number): Promise<void>`
  - `export async function toggleFavorite(recipeId: number): Promise<boolean>`
  - `export async function getRecipeCount(): Promise<number>`
  - `export async function seedSampleRecipes(): Promise<number>`
  - `export async function clearAllRecipes(): Promise<void>`

- [ ] **Step 1: Implement full SQLite CRUD and seed helpers in `src/services/recipeService.ts`**

- `listRecipes(filters)`: query `db.select().from(recipes).orderBy(desc(recipes.updatedAt))`, map rows with `toRecipe`, apply `filterRecipes(mappedRecipes, filters)`.
- `getRecipe(recipeId)`: select by `eq(recipes.id, recipeId).limit(1)`, return `row ? toRecipe(row) : null`.
- `getRecipeByExternalId(externalId)`: select by `eq(recipes.externalId, externalId).limit(1)`, return `row ? toRecipe(row) : null`.
- `createRecipe(input)`: validate core fields with `recipeFormSchema.parse(input)`, serialize `ingredients` and `steps` with `JSON.stringify`, insert with `createdAt = now`, `updatedAt = now`, `.returning()`, return `toRecipe(insertedRow)`.
- `updateRecipe(recipeId, input)`: validate with `recipeFormSchema.parse(input)`, fetch existing row (throw `Error('Recipe not found')` if absent), update row with `updatedAt = Date.now()`, `.returning()`; if `existing.imageUri && existing.imageUri !== (parsed.imageUri ?? null)`, call `deleteStoredImage(existing.imageUri)`.
- `deleteRecipe(recipeId)`: fetch existing row, delete via `db.delete(recipes).where(eq(recipes.id, recipeId))`, then call `deleteStoredImage(existing?.imageUri)`.
- `toggleFavorite(recipeId)`: fetch existing row (throw `Error('Recipe not found')` if absent), compute `nextFavorite = !existing.isFavorite`, update `isFavorite` and `updatedAt`, return `nextFavorite`.
- `getRecipeCount()`: query `db.select({ total: count() }).from(recipes)` and return `result[0]?.total ?? 0`.
- `seedSampleRecipes()`: insert 4 realistic en-US starter recipes (`Garlic Butter Chicken Rice` in `Main Course`, `Crispy Banana Fritters` in `Snack`, `Warm Cinnamon Oatmeal Bowl` in `Breakfast`, `Honey Lemon Iced Tea` in `Drink`) via `createRecipe` and return the count inserted.
- `clearAllRecipes()`: fetch all `imageUri` values, delete all rows from `recipes`, then call `deleteStoredImage` for each stored URI.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 2**

```bash
git add src/services/recipeService.ts
git commit -m "feat(recipes): implement Drizzle SQLite CRUD, favorite toggle, and seed service"
```

---

### Task 3: Home / My Recipes Screen (`src/app/(tabs)/index.tsx`)

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `listRecipes`, `toggleFavorite`, `RECIPE_QUERY_KEYS` from `'@/services/recipeService'`, `RECIPE_CATEGORIES` from `'@/lib/validation'`, `useAppStore` from `'@/store/useAppStore'`, `RecipeCard` from `'@/components/RecipeCard'`, `CategoryChips` from `'@/components/CategoryChips'`, `EmptyState` from `'@/components/EmptyState'`, `SearchField`, `SkeletonGroup` from `'heroui-native'`, `Plus`, `Search`, `Soup`, `CircleAlert` from `'@sketchyicons/react-native'`, `impactAsync`, `ImpactFeedbackStyle` from `'expo-haptics'`, `router` from `'expo-router'`, `useCSSVariable` from `'uniwind'`, `useMutation`, `useQuery`, `useQueryClient` from `'@tanstack/react-query'`.
- Produces: Complete Screen 1 (`My Recipes`) fulfilling `PRODUCT.md` Section 4.1 and `DESIGN.md` Section 6.

- [ ] **Step 1: Implement `MyRecipesScreen` in `src/app/(tabs)/index.tsx`**

Build the screen with:
- Filter categories constant `FILTER_CATEGORIES = ['All', 'Favorites', ...RECIPE_CATEGORIES] as const`.
- Read `searchQuery`, `selectedCategory`, `setSearchQuery`, `setSelectedCategory` from `useAppStore`.
- Query all local recipes via `useQuery({ queryKey: RECIPE_QUERY_KEYS.all, queryFn: () => listRecipes() })`, then derive `filteredRecipes` with `useMemo(() => filterRecipes(allRecipes, { query: searchQuery, category: selectedCategory }), [allRecipes, searchQuery, selectedCategory])` so typing in the search bar is instant with zero SQLite flicker, and we always know `allRecipes.length` to distinguish truly empty vs filtered empty!
- Refetch on screen focus (`useFocusEffect` invalidating or calling `refetch()`) so newly created/edited/imported recipes from other screens appear immediately when returning to `My Recipes`.
- Favorite mutation (`useMutation({ mutationFn: toggleFavorite })`) triggering `void impactAsync(ImpactFeedbackStyle.Light)` and invalidating `RECIPE_QUERY_KEYS.all`.
- Top header (`flex-row items-center justify-between px-4 pt-4 pb-3`): `My Recipes` (`font-display text-2xl text-foreground`), count subtitle (`{allRecipes.length} saved` with `tabular-nums font-sans text-xs text-muted`), and `+` Add Recipe button (`min-h-11 min-w-11 items-center justify-center rounded-full bg-accent`, `accessibilityRole="button"`, `accessibilityLabel="Add recipe"`, `onPress={() => router.push('/recipe/form')}`, `<Plus size={20} color={accentForegroundColor} />`).
- Search bar (`px-4 pb-3`): HeroUI Native `<SearchField value={searchQuery} onChange={setSearchQuery}>` with `<SearchField.Group>`, `<SearchField.SearchIcon />`, `<SearchField.Input placeholder="Search recipes or ingredients..." />`, and `<SearchField.ClearButton />`.
- Category row (`pb-3`): `<CategoryChips categories={FILTER_CATEGORIES} selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />`.
- Content area:
  - When `isLoading`: 3 stacked `SkeletonGroup` (`isLoading`, `variant="none"`) card placeholders (`rounded-2xl border border-border bg-surface`).
  - When `isError`: `EmptyState` with `<CircleAlert size={40} color={dangerColor} />`, `"Could not load recipes"`, `"Something went wrong while reading your local recipes."`, and `primaryAction={{ label: 'Try Again', onPress: () => void refetch() }}`.
  - When `allRecipes.length === 0`: `EmptyState` directly on `bg-background` with `<Soup size={44} color={mutedColor} />`, `"No recipes yet"`, `"Save your favorite home dishes or discover meals online."`, `primaryAction={{ label: 'Add Recipe', onPress: () => router.push('/recipe/form') }}`, `secondaryAction={{ label: 'Explore Online', onPress: () => router.push('/(tabs)/explore') }}`.
  - When `filteredRecipes.length === 0`: `EmptyState` with `<Search size={40} color={mutedColor} />`, `"No matching recipes"`, `"Try a different keyword or clear your active filters."`, `primaryAction={{ label: 'Clear Filters', onPress: () => { setSearchQuery(''); setSelectedCategory('All'); } }}`.
  - Otherwise: `<FlatList>` rendering `<RecipeCard>` items with `contentContainerClassName="gap-4 px-4 pb-6"`, `refreshing={isRefetching}`, `onRefresh={() => void refetch()}`, `onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: String(recipe.id), source: 'local' } })}`, `onToggleFavorite={() => favoriteMutation.mutate(recipe.id)}`.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 3**

```bash
git add src/app/(tabs)/index.tsx
git commit -m "feat(my-recipes): build Home screen with search, filter chips, cards, and empty states"
```

---

### Task 4: Update `TASK.md` and Final Verification

**Files:**
- Modify: `TASK.md`

**Interfaces:**
- Consumes: Completed Tasks 1–3.
- Produces: Updated `TASK.md` reflecting Slice 1 completion.

- [ ] **Step 1: Tick all Slice 1 checkboxes in `TASK.md` and mark Slice 1 status as `Done`**

Update `TASK.md` under Vertical Feature Slice Ownership, Phase 1 Slice 1, and Phase 2 Slice 1.

- [ ] **Step 2: Run full verification suite**

Run: `bun test && bun run check && bun run status`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0, `bun run status` reports `expo go compatible`.

- [ ] **Step 3: Commit Task 4**

```bash
git add TASK.md
git commit -m "docs(task): mark Slice 1 (My Recipes) tasks complete"
```
