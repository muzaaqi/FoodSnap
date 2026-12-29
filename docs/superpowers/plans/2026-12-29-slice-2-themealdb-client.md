# Phase 1 Slice 2: TheMealDB V1 Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the resilient, type-safe TheMealDB V1 API client (`src/services/mealDbService.ts`) and pure ingredient/instruction/recipe mappers (`src/lib/mealDbMappers.ts`) with full Bun unit test coverage so Slice 2 (`Explore`) and Slice 4 (`Recipe Detail` + `Save to My Recipes`) can consume online recipes safely.

**Architecture:** Pure transformation logic (`extractIngredients`, `parseInstructions`, `buildMealThumbUrl`, `mapRawMealToSummary`, `mapRawMealToDetail`, `mapMealToRecipeInput`) lives in `src/lib/mealDbMappers.ts` with zero network or SQLite dependencies. `src/services/mealDbService.ts` wraps `fetch` with a 10-second `AbortController` timeout, URL encoding via `encodeURIComponent`, strict `Array.isArray(data.meals)` / `Array.isArray(data.categories)` guards, and injectable `fetchImpl` for deterministic Bun unit tests without hitting live servers.

**Tech Stack:** TypeScript (strict), Zod (`recipeFormSchema` validation compatibility), TheMealDB V1 Free API (`https://www.themealdb.com/api/json/v1/1/`), `bun test`, Biome.

**Spec:** `TASK.md` (Phase 1 Slice 2), `PRODUCT.md` (Section 5), `docs/themealdb/AGENTS.md`, `.agents/skills/themealdb/SKILL.md`, `AGENTS.md`.

## Global Constraints

- Develop on a dedicated branch `feat/explore-themealdb` branched from `main` (zero direct commits to `main`).
- Base URL is strictly `https://www.themealdb.com/api/json/v1/1/` (V1 free tier, dev key `1`). Never call paid V2 endpoints (`/api/json/v2/`, `popular.php`, `latest.php`, `randomselection.php`, or multi-ingredient filters).
- Always URL-encode user query parameters with `encodeURIComponent`.
- Always verify `Array.isArray(data.meals)` (and `Array.isArray(data.categories)`) before iterating — V1 can return `null`, a string message (`"no data found"`), or a non-array object.
- Pair `strIngredient1..20` with `strMeasure1..20` in exact order (`1` through `20`), trimming whitespace, dropping null/empty ingredients, and keeping ingredients whose measure is blank (`""`).
- Preserve `THEMEALDB_ATTRIBUTION` (`Recipe data and imagery: TheMealDB (https://www.themealdb.com/)`) and `buildMealDetailUrl(idMeal)` (`https://www.themealdb.com/meal/{idMeal}`).
- Zero `any`, zero code comments, zero emojis, zero single-letter identifiers (`i`, `e`, `t`, `p`, `r`) or lazy abbreviations (`err`, `tmp`).
- Every task must pass `bun test src` and `bun run check` (`tsc --noEmit` + `biome check .`) before committing.

## Review Focus

1. **TheMealDB V1 non-array `meals` responses (`null`, `"no data found"`, `{}`):** Legacy/empty V1 responses return `null` or strings instead of `[]`; every endpoint wrapper must return `[]` or `null` cleanly instead of throwing `TypeError: meals.map is not a function`. (Pinned in Task 2.)
2. **Ingredients with blank or whitespace-only measures:** Some TheMealDB records have a valid `strIngredientN` (e.g. `"Salt"`) with `strMeasureN: ""` or `"   "` or `null`; `extractIngredients` must retain the ingredient with `measure: ""` and preserve exact slot order `1..20`. (Pinned in Task 1.)
3. **Long or short online meal titles failing local `recipeFormSchema` (3–80 chars):** When saving an imported meal to local SQLite via `createRecipe(mapMealToRecipeInput(meal))`, a meal name longer than 80 characters would fail Zod validation unless `mapMealToRecipeInput` clamps it safely and ensures at least 1 ingredient and 1 step. (Pinned in Task 1.)
4. **`filter.php?c=` summaries omit `strCategory` and `strArea`:** `filter.php` returns only `{ idMeal, strMeal, strMealThumb }`; `filterMealsByCategory` must attach the requested `category` to each `MealSummary` so `RecipeCard` displays the category pill cleanly. (Pinned in Task 2.)
5. **Hanging mobile requests on poor networks:** A slow or dropped cellular connection must abort cleanly after `timeoutMs` (default `10000ms`) and throw a descriptive `MealDbError` rather than hanging indefinitely. (Pinned in Task 2.)

---

## File Structure

- **Create:** `src/lib/mealDbMappers.ts` — Pure types (`MealThumbSize`, `MealDbRawMeal`, `MealSummary`, `MealDetail`, `MealCategory`), `buildMealThumbUrl`, `extractIngredients`, `parseInstructions`, `mapRawMealToSummary`, `mapRawMealToDetail`, `mapMealToRecipeInput`.
- **Create:** `src/lib/mealDbMappers.test.ts` — Bun unit tests pinning ingredient extraction, instruction splitting, thumbnail URLs, and `recipeFormSchema` compatibility of `mapMealToRecipeInput`.
- **Modify:** `src/services/mealDbService.ts` — Keep `THEMEALDB_BASE_URL`, `THEMEALDB_ATTRIBUTION`, `buildMealDetailUrl`; add `MEALDB_QUERY_KEYS`, `MealDbError`, safe fetch helper with timeout & array guards, `searchMealsByName`, `filterMealsByCategory`, `lookupMealById`, `getRandomMeal`, and `listMealCategories`.
- **Create:** `src/services/mealDbService.test.ts` — Bun unit tests with injected `fetchImpl` testing URL encoding, `null`/string/object `meals` guards, `filter.php` category attachment, HTTP errors, and timeouts.
- **Modify:** `TASK.md` — Check off Phase 1 Slice 2 items and update Slice 2 status to `In Progress` (Phase 2 screen remains for the UI task).

---

### Task 1: Pure TheMealDB Mappers and Parsers (TDD)

**Files:**
- Create: `src/lib/mealDbMappers.ts`
- Test: `src/lib/mealDbMappers.test.ts`

**Interfaces:**
- Consumes: `IngredientItem` from `'@/lib/validation'`, `CreateRecipeInput` from `'@/services/recipeService'`.
- Produces:
  - `export type MealThumbSize = 'small' | 'medium' | 'large'`
  - `export type MealDbRawMeal = Record<string, string | null | undefined>`
  - `export type MealSummary = { idMeal: string; title: string; imageUri: string | null; category: string | null; area: string | null }`
  - `export type MealDetail = { idMeal: string; title: string; category: string; area: string | null; instructions: string; steps: string[]; ingredients: IngredientItem[]; imageUri: string | null; sourceUrl: string | null; youtubeUrl: string | null; mealDbUrl: string }`
  - `export type MealCategory = { id: string; name: string; imageUri: string | null; description: string }`
  - `export function buildMealThumbUrl(rawUrl: string | null | undefined, size?: MealThumbSize): string | null`
  - `export function extractIngredients(meal: MealDbRawMeal): IngredientItem[]`
  - `export function parseInstructions(rawInstructions: string | null | undefined): string[]`
  - `export function mapRawMealToSummary(meal: MealDbRawMeal, fallbackCategory?: string | null): MealSummary | null`
  - `export function mapRawMealToDetail(meal: MealDbRawMeal): MealDetail | null`
  - `export function mapMealToRecipeInput(meal: MealDetail): CreateRecipeInput`

- [ ] **Step 1: Create feature branch `feat/explore-themealdb` from `main`**

Run: `git checkout -b feat/explore-themealdb`
Expected: Switched to a new branch `'feat/explore-themealdb'`

- [ ] **Step 2: Write failing unit tests in `src/lib/mealDbMappers.test.ts`**

```ts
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `bun test src/lib/mealDbMappers.test.ts`
Expected: FAIL (`Cannot find module './mealDbMappers'`)

- [ ] **Step 4: Implement `src/lib/mealDbMappers.ts`**

Implement all exported types and functions:
- `buildMealThumbUrl`: trim URL, return `null` if empty, strip trailing `/`, append `/${size}` when `size` is provided.
- `extractIngredients`: loop `slot = 1..20`, read `meal[\`strIngredient\${slot}\`]` and `meal[\`strMeasure\${slot}\`]`, trim both, push `{ name, measure }` whenever `name.length > 0`.
- `parseInstructions`: split on `/\r?\n+/`, trim each line, filter non-empty lines.
- `mapRawMealToSummary`: require non-empty `idMeal` and `strMeal`; fallback category to `fallbackCategory ?? null`.
- `mapRawMealToDetail`: require non-empty `idMeal` and `strMeal`; populate `mealDbUrl = \`https://www.themealdb.com/meal/\${encodeURIComponent(idMeal)}\``, `ingredients`, `steps`, trimmed optional `area`, `sourceUrl`, `youtubeUrl`.
- `mapMealToRecipeInput`: clamp `title` to 80 chars (pad/fallback to `'Untitled Recipe'` if `<3`), preserve `category`, `area`, `imageUri`, `source: 'themealdb'`, `externalId: meal.idMeal`, `sourceUrl: meal.sourceUrl ?? meal.mealDbUrl`, `youtubeUrl: meal.youtubeUrl`, set `cookingTime: 30`, `servings: 2`, fallback `ingredients` to `[{ name: 'See recipe instructions', measure: '' }]` and `steps` to `['Follow the preparation notes from TheMealDB.']` only if the API record omitted them so `recipeFormSchema` never rejects a valid lookup.

- [ ] **Step 5: Run tests and Quality Gates**

Run: `bun test src/lib/mealDbMappers.test.ts && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 6: Commit Task 1**

```bash
git add src/lib/mealDbMappers.ts src/lib/mealDbMappers.test.ts
git commit -m "feat(themealdb): add pure meal mappers, ingredient extractor, and unit tests"
```

---

### Task 2: Safe TheMealDB V1 HTTP Client (`src/services/mealDbService.ts`, TDD)

**Files:**
- Modify: `src/services/mealDbService.ts`
- Test: `src/services/mealDbService.test.ts`

**Interfaces:**
- Consumes: `MealCategory`, `MealDbRawMeal`, `MealDetail`, `MealSummary`, `mapRawMealToDetail`, `mapRawMealToSummary` from `'@/lib/mealDbMappers'`.
- Produces:
  - `export const THEMEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1/'`
  - `export const THEMEALDB_ATTRIBUTION = 'Recipe data and imagery: TheMealDB (https://www.themealdb.com/)'`
  - `export function buildMealDetailUrl(idMeal: string): string`
  - `export const MEALDB_QUERY_KEYS = { categories: ['mealdb', 'categories'] as const, search: (query: string) => ['mealdb', 'search', query] as const, category: (category: string) => ['mealdb', 'category', category] as const, detail: (idMeal: string) => ['mealdb', 'detail', idMeal] as const, random: ['mealdb', 'random'] as const }`
  - `export type MealDbRequestOptions = { signal?: AbortSignal; timeoutMs?: number; fetchImpl?: typeof fetch }`
  - `export class MealDbError extends Error`
  - `export async function searchMealsByName(query: string, options?: MealDbRequestOptions): Promise<MealSummary[]>`
  - `export async function filterMealsByCategory(category: string, options?: MealDbRequestOptions): Promise<MealSummary[]>`
  - `export async function lookupMealById(idMeal: string, options?: MealDbRequestOptions): Promise<MealDetail | null>`
  - `export async function getRandomMeal(options?: MealDbRequestOptions): Promise<MealDetail | null>`
  - `export async function listMealCategories(options?: MealDbRequestOptions): Promise<MealCategory[]>`

- [ ] **Step 1: Write failing unit tests in `src/services/mealDbService.test.ts`**

Test with injected `fetchImpl`:
1. `searchMealsByName` URL-encodes spaces/special characters (`search.php?s=chicken%20%26%20rice`), maps array results, and returns `[]` on blank query without calling `fetch`.
2. Non-array V1 `meals` responses (`{ meals: null }`, `{ meals: 'no data found' }`, `{ meals: {} }`) safely return `[]` for `searchMealsByName`/`filterMealsByCategory` and `null` for `lookupMealById`/`getRandomMeal`.
3. `filterMealsByCategory` calls `filter.php?c=Seafood` and attaches `category: 'Seafood'` onto each `MealSummary`.
4. `lookupMealById` calls `lookup.php?i=52772` and returns a full `MealDetail` with extracted ingredients and steps.
5. `getRandomMeal` calls `random.php` and returns a `MealDetail`.
6. `listMealCategories` calls `categories.php`, guards `Array.isArray(data.categories)`, and maps `MealCategory[]`.
7. Non-2xx HTTP status (e.g. `500`) and aborted timeout throw `MealDbError`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/services/mealDbService.test.ts`
Expected: FAIL (missing exported functions)

- [ ] **Step 3: Implement `src/services/mealDbService.ts`**

Implement `MealDbError`, `MEALDB_QUERY_KEYS`, private `fetchMealDbJson(endpointPath, options)` using `AbortController` + `setTimeout(..., timeoutMs ?? 10000)` (forwarding optional external `signal` and clearing timer in `finally`), and all 5 endpoint functions (`searchMealsByName`, `filterMealsByCategory`, `lookupMealById`, `getRandomMeal`, `listMealCategories`). Re-export `extractIngredients`, `parseInstructions`, `mapMealToRecipeInput`, and `buildMealThumbUrl` from `@/lib/mealDbMappers` for convenient single-point imports by Slices 2 and 4.

- [ ] **Step 4: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/services/mealDbService.ts src/services/mealDbService.test.ts
git commit -m "feat(themealdb): implement safe V1 API client with timeout, guards, and tests"
```

---

### Task 3: Update `TASK.md` and Final Verification

**Files:**
- Modify: `TASK.md`

**Interfaces:**
- Consumes: Completed Tasks 1–2.
- Produces: Updated `TASK.md` with Phase 1 Slice 2 checkboxes ticked and Slice 2 status set to `In Progress` (screen UI remains in Phase 2).

- [ ] **Step 1: Tick Phase 1 Slice 2 checkboxes in `TASK.md` and set Slice 2 status to `In Progress`**

Update the 9 checkboxes under `### Slice 2 — TheMealDB V1 Client (src/services/mealDbService.ts)` in `TASK.md`.

- [ ] **Step 2: Run full verification suite**

Run: `bun test src && bun run check && bun run status`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0, `bun run status` reports `expo go compatible`.

- [ ] **Step 3: Commit Task 3**

```bash
git add TASK.md
git commit -m "docs(task): mark Phase 1 Slice 2 (TheMealDB V1 client) complete"
```
