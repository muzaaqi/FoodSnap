# Phase 2 Slice 2: Explore Online Recipes Screen (2-Column Grid) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and refine Screen 2 (`Explore` in `src/app/(tabs)/explore.tsx`) as a clean **2-column discovery grid** backed by `src/services/mealDbService.ts` and `@tanstack/react-query`, with a reusable `variant="grid"` mode on `RecipeCard`, `/medium` thumbnails via `expo-image`, zero text overlaid on photos, no repeated `TheMealDB` badge per card, proactive offline detection (`expo-network`), and persistent `TheMealDbAttribution`.

**Architecture:** `src/components/RecipeCard.tsx` gains an optional `variant?: 'list' | 'grid'` prop (default `'list'` so `My Recipes` remains single-column with full metadata and `>=44px` favorite button). `src/app/(tabs)/explore.tsx` renders a 2-column `FlatList` (`numColumns={2}`) of `RecipeCard` (`variant="grid"`) with `columnWrapperClassName="gap-3"` and a half-width filler slot when the meal count is odd so the last card never stretches across both columns. `useNetworkState()` gates online queries proactively so offline users see a calm `bg-warning-soft` notice with a shortcut back to `My Recipes`.

**Tech Stack:** Expo SDK 58, Expo Router, TypeScript (strict), `@tanstack/react-query`, `expo-network`, `expo-haptics`, HeroUI Native (`SearchField`, `SkeletonGroup`), Uniwind, `@sketchyicons/react-native`, Biome.

**Spec:** `TASK.md` (Phase 2 Slice 2), `PRODUCT.md` (Section 4.2 & Section 5), `DESIGN.md` (Sections 2, 3, 5, 6, 8, 9), `AGENTS.md`.

## Global Constraints

- Continue on the active `feat/explore-themealdb` branch (zero direct commits to `main`).
- Never use paid TheMealDB V2 endpoints; use only `src/services/mealDbService.ts`.
- Wrap screen root with `<View className="flex-1 bg-background"><SafeAreaView edges={['top']} style={{ flex: 1 }}>` (never put Uniwind `className` directly on `SafeAreaView`).
- Maintain `pb-4` (`16px`) vertical rhythm between header, search bar, category chips, and grid content matching `My Recipes`.
- **Contrast safety (DESIGN.md):** Never place title/metadata text directly over dish photography on grid cards; keep photo on top (`aspect-[4/3]`) and text on `bg-surface` below.
- **No redundant source badges on `Explore`:** Omit the per-card `TheMealDB` badge in `Explore` because the entire screen is online discovery; display attribution via the persistent `TheMealDbAttribution` footer.
- Use `/medium` thumbnail variant (`buildMealThumbUrl(meal.imageUri, 'medium')`) for meal cards.
- Tapping any meal card or `Surprise Me` result navigates to `/recipe/[id]` with `{ id: meal.idMeal, source: 'themealdb' }` so full details are always fetched via `lookup.php?i={idMeal}`.
- Zero raw hex colors, zero emojis, zero code comments, zero single-letter identifiers, `SkeletonGroup` `variant="none"`, `>=44px` touch targets, `accessibilityLabel` on icon/action controls.
- Every task must pass `bun test src` and `bun run check` (`tsc --noEmit` + `biome check .`) before committing.

## Review Focus

1. **Odd number of meals in a 2-column `FlatList`:** Without a width constraint or trailing spacer, React Native stretches the final single card to 100% width; wrapping each card in `flex-1` (with `flexBasis: 0` / invisible trailing spacer for odd counts) keeps every card strictly half-width. (Pinned in Task 2.)
2. **Tapping a category chip while a search term is typed:** Clearing `searchText` and `debouncedQuery` inside `handleSelectCategory` ensures the newly selected category renders immediately instead of staying masked by the old search query. (Pinned in Task 2.)
3. **Proactive offline detection vs unknown initial `useNetworkState()`:** Treat offline strictly as `networkState.isConnected === false || networkState.isInternetReachable === false` so initial mount does not flash a false offline error. (Pinned in Task 2.)
4. **Long titles at `1.3x` font scale inside narrow 2-column cards:** Using `numberOfLines={2}` with `text-sm font-display-medium` and compact `p-3` card body prevents clipping or misaligned rows across narrow Android screens. (Pinned in Task 1.)
5. **Attribution visibility in all states:** `TheMealDbAttribution` must remain visible as `ListFooterComponent` in the 2-column grid and below empty/offline/error states. (Pinned in Task 2.)

---

## File Structure

- **Modify:** `src/components/RecipeCard.tsx` — Add optional `variant?: 'list' | 'grid'` (default `'list'`) supporting compact 2-column grid layout with `aspect-[4/3]` photo on top, `bg-surface` body below, `numberOfLines={2}` title, and single category pill (no repeated source badge when `source` is omitted).
- **Modify:** `src/app/(tabs)/explore.tsx` — Switch `Explore` meal list and loading skeletons to a balanced 2-column grid (`numColumns={2}`), pass `variant="grid"`, and omit per-card `source` prop so `TheMealDB` is not repeated on every card.
- **Modify:** `DESIGN.md` — Briefly record the layout split decision (`Explore`: 2-column grid without text overlay on photos; `My Recipes`: 1-column list with full metadata).
- **Modify:** `TASK.md` — Keep Phase 2 Slice 2 checked off and up to date.

---

### Task 1: Add `variant="grid"` Mode to `src/components/RecipeCard.tsx`

**Files:**
- Modify: `src/components/RecipeCard.tsx`

**Interfaces:**
- Consumes: Existing `RecipeCardProps` fields + `Image` from `'expo-image'`, `Clock`, `Heart` from `'@sketchyicons/react-native'`, `useCSSVariable` from `'uniwind'`.
- Produces:
  - `export type RecipeCardVariant = 'list' | 'grid'`
  - `export type RecipeCardProps = { ...existingProps; variant?: RecipeCardVariant }`
  - `export function RecipeCard(props: RecipeCardProps)`

- [ ] **Step 1: Add `variant?: 'list' | 'grid'` support to `src/components/RecipeCard.tsx`**

- Default `variant = 'list'`, preserving exact existing single-column rendering for `My Recipes`.
- When `variant === 'grid'`:
  - Card container: `flex-1 overflow-hidden rounded-2xl border border-border bg-surface`.
  - Image wrapper: `relative aspect-[4/3] w-full bg-surface-secondary` (no text overlaid on image).
  - Body: `gap-1.5 p-3`.
  - Title: `font-display-medium text-sm leading-5 text-foreground`, `numberOfLines={2}`.
  - Metadata row: render a single compact category pill (`rounded-full bg-surface-secondary px-2 py-0.5`, `font-sans-semibold text-xs text-foreground`, `numberOfLines={1}`) and omit the `source` badge when `source` is not passed.
  - Keep `accessibilityRole="button"` and `accessibilityLabel={\`Open recipe \${title}\`}`.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 1**

```bash
git add src/components/RecipeCard.tsx
git commit -m "feat(ui): add compact grid variant to RecipeCard for 2-column discovery"
```

---

### Task 2: Switch Explore Screen to a Balanced 2-Column Grid (`src/app/(tabs)/explore.tsx`)

**Files:**
- Modify: `src/app/(tabs)/explore.tsx`

**Interfaces:**
- Consumes: `RecipeCard` with `variant="grid"`, `buildMealThumbUrl`, `MEALDB_QUERY_KEYS`, `useNetworkState`, `TheMealDbAttribution`.
- Produces: Updated `ExploreScreen` rendering 2-column balanced grid cards and 2-column loading skeletons.

- [ ] **Step 1: Update `src/app/(tabs)/explore.tsx` to 2-column grid**

- Replace stacked single-column loading skeletons with 3 rows of 2-column `SkeletonGroup` (`variant="none"`) cards (`flex-row gap-3`, each card `flex-1 overflow-hidden rounded-2xl border border-border bg-surface` with `aspect-[4/3]` image item + 2 short text items).
- Update `FlatList` to `numColumns={2}`, `columnWrapperClassName="gap-3"`, `contentContainerClassName="gap-3 px-4 pt-1 pb-6"`.
- Build a typed display array so odd meal counts append one `{ kind: 'spacer'; id: '__spacer__' }` item (or check `meal.idMeal` sentinel) rendered as `<View className="flex-1" />`, ensuring the final odd card stays strictly half-width.
- Render `<RecipeCard variant="grid" title={meal.title} category={meal.category ?? selectedCategory} imageUri={buildMealThumbUrl(meal.imageUri, 'medium')} onPress={...} />` — omitting `source="themealdb"` so the badge is not repeated on every card.
- Add `ListFooterComponent={<View className="pt-2"><TheMealDbAttribution /></View>}`.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 2**

```bash
git add "src/app/(tabs)/explore.tsx"
git commit -m "feat(explore): render online meals in a 2-column grid without redundant badges"
```

---

### Task 3: Document Grid vs List Pattern in `DESIGN.md` and Verify

**Files:**
- Modify: `DESIGN.md`

**Interfaces:**
- Consumes: Finalized layout decision from Tasks 1–2.
- Produces: Updated `DESIGN.md` Section 6 noting 1-column `My Recipes` vs 2-column `Explore` grid.

- [ ] **Step 1: Update Section 6 (`Explore` and `My Recipes`) in `DESIGN.md`**

Note that `My Recipes` uses single-column cards for full metadata and one-handed favorite actions while cooking, whereas `Explore` uses a balanced 2-column discovery grid (`variant="grid"`, `aspect-[4/3]` photo on top, title and single category pill below on `bg-surface`, zero text overlaid on photos, no repeated `TheMealDB` badge per card).

- [ ] **Step 2: Run full verification suite**

Run: `bun test src && bun run check && bun run status`
Expected: All unit tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0, `bun run status` reports `expo go compatible`.

- [ ] **Step 3: Commit Task 3**

```bash
git add DESIGN.md
git commit -m "docs(design): document 2-column Explore grid vs 1-column My Recipes list"
```
