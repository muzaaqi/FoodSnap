# Foundation Shell and Shared UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire the FoodSnap app foundation (Drizzle SQLite migrations, TanStack Query client, persisted Light/Dark/System theme sync with Uniwind, 3-tab + stack Expo Router shell, and 5 shared UI primitives) so Slices 1–4 can be developed in parallel without conflicts.

**Architecture:** Root providers (`GestureHandlerRootView`, `HeroUINativeProvider`, `QueryClientProvider`) and `useMigrations` live in `src/app/_layout.tsx` with a dedicated `src/lib/queryClient.ts` factory. Theme preference is persisted synchronously via `expo-sqlite/kv-store` inside Zustand (`src/store/useAppStore.ts`) and synchronized imperatively with `Uniwind.setTheme(...)`. Navigation separates a 3-tab group (`src/app/(tabs)/`) from stack detail/form routes (`src/app/recipe/[id].tsx`, `src/app/recipe/form.tsx`), and shared UI primitives live under `src/components/` consuming semantic Uniwind tokens and `@sketchyicons/react-native` icons.

**Tech Stack:** Expo SDK 58, Expo Router, React 19, TypeScript (strict), HeroUI Native, Uniwind (Tailwind CSS v4), `@sketchyicons/react-native`, `expo-sqlite` (`expo-sqlite/kv-store`), Drizzle ORM (`drizzle-orm/expo-sqlite/migrator`), Zustand (`persist`), `@tanstack/react-query`, `expo-image`, `expo-web-browser`, Biome.

**Spec:** `TASK.md` (Phase 0.2 and Phase 0.3), `PRODUCT.md`, `DESIGN.md`, `AGENTS.md`.

## Global Constraints

- Work on a dedicated feature branch `feat/foundation-shell` branched from `main` (zero direct commits to `main`).
- Package manager is Bun only (`bun.lock`); do not add new dependencies in this plan.
- Zero raw hex color literals in screens or components; use semantic Uniwind classes (`bg-background`, `bg-surface`, `text-foreground`, `text-link`, `border-border`) or `useCSSVariable(...)` for native props and SVG icon `color`.
- Zero emojis in UI copy, labels, or docs; use `@sketchyicons/react-native` icons with full opacity (no `opacity-*` or slash-opacity on icons).
- Zero code comments (no inline, block, or JSDoc comments) and zero single-letter identifiers (`i`, `e`, `t`, `p`, `r`) or lazy abbreviations (`err`, `tmp`).
- Plural collections (`recipes`, `categories`), singular entities (`recipe`, `category`), named exports everywhere except Expo Router route files in `src/app/` (which require `default` exports).
- English (`en-US`) for all UI copy, labels, and accessibility labels; avoid ampersands (`&`), em dashes (`—`), and filler words such as "engine".
- HeroUI Native Expo Go guardrail: use `Dialog`, `Button`, `Chip`, `Card`; never import `BottomSheet` or `presentation="bottom-sheet"`.
- Minimum touch target `44px x 44px` (`min-h-11 min-w-11`), `tabular-nums` on numeric metadata, and zero nested cards.
- Every task must pass `bun run check` (`tsc --noEmit` + `biome check .`) before committing; final verification also runs `bun run status`.

## Review Focus

1. **Splash screen deadlock on SQLite migration failure:** If `useMigrations(db, migrations)` returns an `error`, hiding the splash screen only on `fontsLoaded` without rendering a migration error view would leave users stuck on the splash screen or crash downstream screens. (Pinned in Task 2.)
2. **Corrupted or unrecognized theme value in `expo-sqlite/kv-store`:** If persisted storage contains an invalid string (not `'system' | 'light' | 'dark'`), `Uniwind.setTheme` must never be called with garbage; sanitize to `'system'`. (Pinned in Task 1.)
3. **Tab bar and icon colors falling out of sync on Light/Dark switch:** Hardcoding tab bar or SVG icon colors breaks theme parity; reading tokens reactively via `useCSSVariable` ensures native tab bar and SketchyIcons repaint immediately on theme change. (Pinned in Task 3.)
4. **Missing or broken local image URI on `RecipeCard`:** A recipe without `imageUri` or with a deleted local image file must gracefully display `assets/images/recipe-placeholder.png` via `expo-image` `placeholder` / fallback source without collapsing card geometry. (Pinned in Task 5.)
5. **External attribution URL failing to open cleanly:** Tapping the TheMealDB link in `TheMealDbAttribution` must open `https://www.themealdb.com/` via `expo-web-browser` (`openBrowserAsync`) with an accessible link role and underline/icon affordance so it never relies on color alone. (Pinned in Task 4.)

---

## File Structure

- **Modify:** `src/store/useAppStore.ts` — Add Zustand `persist` backed by `expo-sqlite/kv-store`, theme validation helper `parseThemePreference`, and `Uniwind.setTheme` sync.
- **Modify:** `src/css.d.ts` — Add `declare module '*.sql'` so Drizzle's generated `src/db/drizzle/migrations.js` compiles cleanly under strict TypeScript.
- **Create:** `src/lib/queryClient.ts` — Shared `QueryClient` singleton configured for offline-friendly mobile defaults.
- **Modify:** `src/app/_layout.tsx` — Wire `useMigrations(db, migrations)`, `QueryClientProvider`, `StatusBar` theme sync, and root `Stack` routes (`(tabs)`, `recipe/[id]`, `recipe/form`).
- **Delete:** `src/app/index.tsx` — Replaced by `src/app/(tabs)/index.tsx` as the initial tab route.
- **Create:** `src/app/(tabs)/_layout.tsx` — 3-tab bottom navigation (`My Recipes`, `Explore`, `Settings`) with SketchyIcons and reactive Uniwind theme colors.
- **Create:** `src/app/(tabs)/index.tsx`, `src/app/(tabs)/explore.tsx`, `src/app/(tabs)/settings.tsx`, `src/app/recipe/[id].tsx`, `src/app/recipe/form.tsx` — Thin, themed placeholder screens defining route params and contracts for Slices 1–4.
- **Create:** `src/components/EmptyState.tsx` — Centered empty state directly on `bg-background` (no card border) with sketchy icon, title, message, and primary/secondary actions.
- **Create:** `src/components/CategoryChips.tsx` — Horizontal scrollable filter chip bar with `>=44px` touch targets and active/inactive semantic styles.
- **Create:** `src/components/TheMealDbAttribution.tsx` — Standard TheMealDB attribution banner with clickable link (`openBrowserAsync`) and `ExternalLink` icon.
- **Create:** `src/components/RecipeCard.tsx` — Shared recipe list card with `expo-image` + `recipe-placeholder.png`, category/source badges, `tabular-nums` cooking time, and `44px+` favorite toggle.
- **Create:** `src/components/ConfirmDialog.tsx` — HeroUI Native `Dialog` confirmation modal for destructive actions (Expo Go compatible).
- **Delete:** `src/components/.gitkeep` — Replaced by real shared components.
- **Modify:** `TASK.md` — Check off Phase 0.2 and Phase 0.3 items upon completion.

---

### Task 1: Persisted Theme Store and Uniwind Sync

**Files:**
- Modify: `src/store/useAppStore.ts`

**Interfaces:**
- Consumes: `Storage` from `'expo-sqlite/kv-store'`, `Uniwind` from `'uniwind'`, `persist` and `createJSONStorage` from `'zustand/middleware'`.
- Produces:
  - `export type ThemePreference = 'system' | 'light' | 'dark'`
  - `export function parseThemePreference(value: unknown): ThemePreference`
  - `export function applyThemePreference(themePreference: ThemePreference): void`
  - `export const useAppStore` (persists `themePreference` under key `'foodsnap-app-preferences'`; `searchQuery` and `selectedCategory` remain ephemeral via `partialize`)

- [ ] **Step 1: Create feature branch `feat/foundation-shell` from `main`**

Run: `git checkout -b feat/foundation-shell`
Expected: Switched to a new branch `'feat/foundation-shell'`

- [ ] **Step 2: Implement persisted theme state and Uniwind sync in `src/store/useAppStore.ts`**

Add a `StateStorage` adapter wrapping `Storage.getItemSync`, `Storage.setItemSync`, and `Storage.removeItemSync` from `'expo-sqlite/kv-store'`. Export `parseThemePreference(value: unknown): ThemePreference` returning `'system'` for any value not in `['system', 'light', 'dark']`. Export `applyThemePreference(themePreference: ThemePreference): void` calling `Uniwind.setTheme(themePreference)`. In `useAppStore`, wrap state with `persist` using `name: 'foodsnap-app-preferences'`, `storage: createJSONStorage(() => kvStateStorage)`, `partialize: (state) => ({ themePreference: state.themePreference })`, and `onRehydrateStorage` calling `applyThemePreference(parseThemePreference(state?.themePreference))`. Inside `setThemePreference`, normalize via `parseThemePreference`, call `applyThemePreference`, and update store state.

- [ ] **Step 3: Run Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` reports 0 errors and 0 warnings.

- [ ] **Step 4: Commit Task 1**

```bash
git add src/store/useAppStore.ts
git commit -m "feat(store): persist theme preference with expo-sqlite kv-store and Uniwind sync"
```

---

### Task 2: Root Layout Providers, Drizzle Migrations and SQL Module Typing

**Files:**
- Modify: `src/css.d.ts`
- Create: `src/lib/queryClient.ts`
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Consumes: `db` from `'@/db/client'`, `migrations` from `'@/db/drizzle/migrations'`, `useMigrations` from `'drizzle-orm/expo-sqlite/migrator'`, `useUniwind` from `'uniwind'`, `StatusBar` from `'expo-status-bar'`.
- Produces:
  - `export const queryClient: QueryClient` in `src/lib/queryClient.ts`
  - Root layout in `src/app/_layout.tsx` rendering `<Stack>` with routes `(tabs)`, `recipe/[id]`, and `recipe/form` only after fonts load and SQLite migrations succeed (or rendering a warm themed migration error fallback if migrations fail)

- [ ] **Step 1: Add `.sql` module declaration to `src/css.d.ts`**

Add `declare module '*.sql' { const sql: string; export default sql; }` alongside `declare module '*.css';` so importing `src/db/drizzle/migrations` compiles cleanly under strict TypeScript.

- [ ] **Step 2: Create `src/lib/queryClient.ts`**

Export `queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000, retry: 1, refetchOnWindowFocus: false } } })`.

- [ ] **Step 3: Wire migrations, `QueryClientProvider`, `StatusBar`, and root `Stack` in `src/app/_layout.tsx`**

In `RootLayout`:
- Call `useMigrations(db, migrations)` to get `{ success: migrationsReady, error: migrationError }`.
- Call `useUniwind()` to derive `StatusBar` `style={theme === 'dark' ? 'light' : 'dark'}`.
- Hide splash screen inside `useEffect` once `(fontsLoaded || Boolean(fontError)) && (migrationsReady || Boolean(migrationError))` so a migration failure never deadlocks the splash screen.
- While `!fontsLoaded && !fontError` or `(!migrationsReady && !migrationError)`, return `null`.
- If `migrationError`, render a centered `bg-background` error view displaying `"Database setup failed"` (`font-display text-xl text-foreground`) and `migrationError.message` (`font-sans text-sm text-muted`).
- Otherwise wrap `<StatusBar />` and `<Stack screenOptions={{ headerShown: false }}>` inside `<GestureHandlerRootView style={{ flex: 1 }}>`, `<QueryClientProvider client={queryClient}>`, and `<HeroUINativeProvider>`, registering `<Stack.Screen name="(tabs)" />`, `<Stack.Screen name="recipe/[id]" />`, and `<Stack.Screen name="recipe/form" />`.

- [ ] **Step 4: Run Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` reports 0 errors and 0 warnings.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/css.d.ts src/lib/queryClient.ts src/app/_layout.tsx
git commit -m "feat(app): wire Drizzle migrations, QueryClientProvider, and root stack routes"
```

---

### Task 3: 3-Tab Navigation Shell and Slice Route Placeholders

**Files:**
- Delete: `src/app/index.tsx`
- Create: `src/app/(tabs)/_layout.tsx`
- Create: `src/app/(tabs)/index.tsx`
- Create: `src/app/(tabs)/explore.tsx`
- Create: `src/app/(tabs)/settings.tsx`
- Create: `src/app/recipe/[id].tsx`
- Create: `src/app/recipe/form.tsx`

**Interfaces:**
- Consumes: `Tabs` from `'expo-router'`, `useLocalSearchParams` from `'expo-router'`, `useCSSVariable` from `'uniwind'`, `BookOpen`, `Compass`, `Settings` from `'@sketchyicons/react-native'`, `SafeAreaView` from `'react-native-safe-area-context'`.
- Produces:
  - Tab routes: `/(tabs)` (`My Recipes`), `/(tabs)/explore` (`Explore`), `/(tabs)/settings` (`Settings`)
  - Stack routes with typed param contracts:
    - `/recipe/[id]` accepting `{ id: string; source?: 'local' | 'themealdb' }`
    - `/recipe/form` accepting `{ recipeId?: string }`

- [ ] **Step 1: Remove legacy root entry `src/app/index.tsx`**

Delete `src/app/index.tsx` so `src/app/(tabs)/index.tsx` serves as the app's home route.

- [ ] **Step 2: Create 3-tab navigator in `src/app/(tabs)/_layout.tsx`**

Read reactive CSS variables via `useCSSVariable(['--color-surface', '--color-border', '--color-accent', '--color-muted'])` (typed cleanly with string fallbacks). Configure `<Tabs>` with `headerShown: false`, `tabBarActiveTintColor: accentColor`, `tabBarInactiveTintColor: mutedColor`, `tabBarStyle: { backgroundColor: surfaceColor, borderTopColor: borderColor, borderTopWidth: 1 }`, and `tabBarLabelStyle: { fontFamily: 'Nunito_600SemiBold', fontSize: 12 }`. Define 3 screens:
- `index`: `title: 'My Recipes'`, `tabBarIcon` rendering `<BookOpen size={22} color={color} />`
- `explore`: `title: 'Explore'`, `tabBarIcon` rendering `<Compass size={22} color={color} />`
- `settings`: `title: 'Settings'`, `tabBarIcon` rendering `<Settings size={22} color={color} />`

- [ ] **Step 3: Create thin themed placeholder screens for all 5 routes**

Create `src/app/(tabs)/index.tsx`, `src/app/(tabs)/explore.tsx`, `src/app/(tabs)/settings.tsx`, `src/app/recipe/[id].tsx` (reading `useLocalSearchParams<{ id: string; source?: 'local' | 'themealdb' }>()`), and `src/app/recipe/form.tsx` (reading `useLocalSearchParams<{ recipeId?: string }>()`). Wrap each in `<SafeAreaView className="flex-1 bg-background px-4 pt-4">` with a `font-display text-2xl text-foreground` heading and short `font-sans text-sm text-muted` subtitle so teammates can verify navigation immediately.

- [ ] **Step 4: Run Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` reports 0 errors and 0 warnings.

- [ ] **Step 5: Commit Task 3**

```bash
git add -A src/app
git commit -m "feat(nav): add 3-tab navigation shell and route placeholders for all 5 screens"
```

---

### Task 4: Shared Display Primitives (`EmptyState`, `CategoryChips`, `TheMealDbAttribution`)

**Files:**
- Create: `src/components/EmptyState.tsx`
- Create: `src/components/CategoryChips.tsx`
- Create: `src/components/TheMealDbAttribution.tsx`

**Interfaces:**
- Consumes: `Button` from `'heroui-native'`, `ExternalLink` from `'@sketchyicons/react-native'`, `useCSSVariable` from `'uniwind'`, `openBrowserAsync` from `'expo-web-browser'`, `THEMEALDB_ATTRIBUTION` from `'@/services/mealDbService'`.
- Produces:
  - `export type EmptyStateProps = { icon: ReactNode; title: string; description: string; primaryAction?: { label: string; onPress: () => void }; secondaryAction?: { label: string; onPress: () => void } }`
  - `export function EmptyState(props: EmptyStateProps)`
  - `export type CategoryChipsProps = { categories: readonly string[]; selectedCategory: string; onSelectCategory: (category: string) => void }`
  - `export function CategoryChips(props: CategoryChipsProps)`
  - `export function TheMealDbAttribution()`

- [ ] **Step 1: Create `src/components/EmptyState.tsx`**

Render directly on `bg-background` with **no** card background or border container (`flex-1 items-center justify-center px-6 py-10`), displaying `icon` above `title` (`font-display text-xl text-center text-foreground`), `description` (`mt-2 font-sans text-sm text-center text-muted`), and optional `primaryAction` (HeroUI `Button` `variant="primary"` `min-h-12`) + `secondaryAction` (`variant="secondary"` `min-h-12`) stacked or side-by-side cleanly.

- [ ] **Step 2: Create `src/components/CategoryChips.tsx`**

Render a horizontal `<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">` mapping `categories` to `<Pressable>` pills with `min-h-11 justify-center rounded-full px-4`, `accessibilityRole="button"`, and `accessibilityState={{ selected: isSelected }}`. Active chip uses `bg-accent` + `text-accent-foreground font-sans-bold text-sm`; inactive chip uses `bg-surface-secondary border border-border` + `text-foreground font-sans-semibold text-sm`.

- [ ] **Step 3: Create `src/components/TheMealDbAttribution.tsx`**

Render a `bg-surface-secondary rounded-2xl px-4 py-3` container showing `THEMEALDB_ATTRIBUTION` (`font-sans text-xs text-muted`) with a pressable `https://www.themealdb.com/` link styled in `text-link underline font-sans-semibold text-xs` paired with `<ExternalLink size={14} color={linkColor} />`, `accessibilityRole="link"`, `accessibilityLabel="Open TheMealDB website"`, calling `void openBrowserAsync('https://www.themealdb.com/')`.

- [ ] **Step 4: Run Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` reports 0 errors and 0 warnings.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/components/EmptyState.tsx src/components/CategoryChips.tsx src/components/TheMealDbAttribution.tsx
git commit -m "feat(ui): add shared EmptyState, CategoryChips, and TheMealDbAttribution components"
```

---

### Task 5: Shared `RecipeCard` Component

**Files:**
- Create: `src/components/RecipeCard.tsx`

**Interfaces:**
- Consumes: `Image` from `'expo-image'`, `Clock`, `Heart` from `'@sketchyicons/react-native'`, `useCSSVariable` from `'uniwind'`, `@/assets/images/recipe-placeholder.png`.
- Produces:
  - `export type RecipeCardProps = { title: string; category: string; imageUri?: string | null; cookingTime?: number | null; source?: 'local' | 'themealdb'; area?: string | null; isFavorite?: boolean; onPress: () => void; onToggleFavorite?: () => void }`
  - `export function RecipeCard(props: RecipeCardProps)`

- [ ] **Step 1: Create `src/components/RecipeCard.tsx`**

Render a flat `bg-surface border border-border rounded-2xl overflow-hidden` pressable card (zero nested cards):
- Top thumbnail (`h-44 w-full bg-surface-secondary`) rendered via `expo-image` with `source={imageUri ? { uri: imageUri } : recipePlaceholder}`, `placeholder={recipePlaceholder}`, `contentFit="cover"`, `transition={180}`.
- Optional top-right favorite toggle button (when `onToggleFavorite` is provided) with `min-h-11 min-w-11 items-center justify-center rounded-full bg-surface border border-border`, `accessibilityRole="button"`, `accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}`, rendering `<Heart size={20} color={isFavorite ? dangerColor : mutedColor} />` (full opacity, zero slash-opacity).
- Body (`p-4 gap-2`): `title` (`font-display-medium text-lg text-foreground`, `numberOfLines={2}`), metadata row with category badge (`bg-surface-secondary rounded-full px-2.5 py-1 text-xs font-sans-semibold text-foreground`), optional source badge (`Local` or `TheMealDB`) or `area` pill, and optional cooking time (`<Clock size={14} color={mutedColor} />` + `{cookingTime} min` with `tabular-nums font-sans-medium text-xs text-muted`).

- [ ] **Step 2: Run Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` reports 0 errors and 0 warnings.

- [ ] **Step 3: Commit Task 5**

```bash
git add src/components/RecipeCard.tsx
git commit -m "feat(ui): add shared RecipeCard component with placeholder and favorite toggle"
```

---

### Task 6: Shared `ConfirmDialog` Component, Cleanup and Final Verification

**Files:**
- Create: `src/components/ConfirmDialog.tsx`
- Delete: `src/components/.gitkeep`
- Modify: `TASK.md`

**Interfaces:**
- Consumes: `Button`, `Dialog` from `'heroui-native'`.
- Produces:
  - `export type ConfirmDialogProps = { isOpen: boolean; title: string; description: string; confirmLabel: string; cancelLabel?: string; isDestructive?: boolean; isLoading?: boolean; onConfirm: () => void; onClose: () => void }`
  - `export function ConfirmDialog(props: ConfirmDialogProps)`

- [ ] **Step 1: Create `src/components/ConfirmDialog.tsx`**

Wrap HeroUI Native controlled `<Dialog isOpen={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>` with `<Dialog.Portal>`, `<Dialog.Overlay />`, `<Dialog.Content className="rounded-2xl bg-overlay border border-border p-5">`, `<Dialog.Title className="font-display-medium text-lg text-foreground">`, `<Dialog.Description className="mt-1 font-sans text-sm text-muted">`, and footer actions row with Cancel (`Button` `variant="secondary"`) and Confirm (`Button` `variant={isDestructive ? 'danger' : 'primary'}` `isDisabled={isLoading}`).

- [ ] **Step 2: Remove `src/components/.gitkeep` and tick Phase 0.2 & 0.3 in `TASK.md`**

Delete `src/components/.gitkeep`. Update Phase 0.2 and Phase 0.3 checkboxes in `TASK.md` to `[x]` and update the Foundation slice status to `Done`.

- [ ] **Step 3: Run full Quality Gates**

Run: `bun run check`
Expected: `tsc --noEmit` exits 0 and `biome check .` exits 0 with 0 errors and 0 warnings.

Run: `bun run status`
Expected: `expo go compatible`, SDK `58.1.5`, clean config.

- [ ] **Step 4: Commit Task 6**

```bash
git add -A src/components TASK.md
git commit -m "feat(ui): add ConfirmDialog and mark foundation shell tasks complete"
```
