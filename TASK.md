# TASK.md

End-to-end task board and vertical feature slice tracker for **FoodSnap** (Offline-First Personal Recipe Book with TheMealDB V1 Online Discovery, Group 8, 3–4 developers).

## How to Use This File
- Read [AGENTS.md](AGENTS.md), [PRODUCT.md](PRODUCT.md), and [DESIGN.md](DESIGN.md) before claiming or starting any task.
- Follow the **Standard Agent Execution Loop** in `AGENTS.md` on every task.
- **Branching:** Never commit directly to `main`. Use `feat/<slice-task>`, `fix/<issue>`, `refactor/<area>`, or `docs/<topic>` branched from `main`, rebase before pushing, and merge via Pull Request.
- **Migration Gatekeeper:** Only the Pilot/Lead runs `bunx drizzle-kit generate` and commits files in `src/db/drizzle/`.
- **Progress tracking:** Tick completed checkboxes (`[x]`) and log major completed milestones in the **Done Log** at the bottom with the date (`YYYY-MM-DD`).

---

## Vertical Feature Slice Ownership

Complete **Phase 0 (Foundation)** first so all teammates branch from a working navigation, database, and theme shell. Then execute Slices 1–4 in parallel to minimize merge conflicts.

| Slice | Scope | Primary Files | Suggested Branch | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| **Foundation** | Setup, tokens, DB migration wiring, theme persistence, tab/stack shell, shared UI primitives | `global.css`, `src/db/`, `src/store/`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/components/` | `feat/foundation-shell` | Pilot | Done |
| **Slice 1: My Recipes** | Local SQLite CRUD service, sample seed data, Home screen (`My Recipes`) | `src/services/recipeService.ts`, `src/app/(tabs)/index.tsx` | `feat/my-recipes` | Member 1 | Done |
| **Slice 2: Explore** | TheMealDB V1 API client, ingredient mapper, Explore screen (`Explore`) with offline handling | `src/services/mealDbService.ts`, `src/app/(tabs)/explore.tsx` | `feat/explore-themealdb` | Member 2 | Done |
| **Slice 3: Add / Edit Recipe** | Camera/gallery picker, image compression & permanent storage, TanStack Form + Zod recipe editor | `src/services/imageStorage.ts`, `src/lib/validation.ts`, `src/app/recipe/form.tsx` | `feat/recipe-form-camera` | Member 3 | Done |
| **Slice 4: Detail + Settings** | Unified Recipe Detail screen (local + online `lookup.php` preview + Save to My Recipes), Settings / About screen | `src/app/recipe/[id].tsx`, `src/app/(tabs)/settings.tsx` | `feat/detail-and-settings` | Member 4 / Pilot | Todo |

---

## Phase 0: Project Foundation (Pilot / Lead)

### 0.1 Workspace, Tooling and Docs (Completed)
- [x] Initialize Expo SDK 58 + Bun (`bun.lock`) + TypeScript strict mode workspace
- [x] Install and verify Expo Go compatible stack (`heroui-native`, `uniwind`, `tailwindcss` v4, `@sketchyicons/react-native`, `react-native-svg`, Fredoka & Nunito fonts, `expo-sqlite`, `drizzle-orm`, `drizzle-kit`, `zustand`, `@tanstack/react-query`, `@tanstack/react-form`, `zod`, `expo-image`, `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`, `expo-haptics`, `expo-network`, `expo-blur`, `@biomejs/biome`)
- [x] Configure `global.css`, `metro.config.js`, `babel.config.js`, `drizzle.config.ts`, `eas.json`, `biome.json`, `app.json`, and `.gitignore` (`postinstall` -> `bun run typegen`)
- [x] Generate initial Drizzle SQL migration (`src/db/drizzle/0000_soft_gorgon.sql`)
- [x] Author and synchronize `PRODUCT.md`, `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `TASK.md`, and `README.md`
- [x] Generate FoodSnap Sketchy Soup icon suite (`icon.png`, Android adaptive & monochrome icons, `splash-icon.png`, `favicon.png`) and `recipe-placeholder.png`

### 0.2 App Shell, Providers and Persistence (Blocking Slices 1–4)
- [x] **Database migration gate in `src/app/_layout.tsx`:** Wire `useMigrations(db, migrations)` with a clean loading/error fallback before rendering screens
- [x] **React Query provider in `src/app/_layout.tsx`:** Wrap app with `QueryClientProvider` configured for mobile/offline-friendly retry and stale-time defaults
- [x] **Persisted theme preference in `src/store/useAppStore.ts`:** Persist `themePreference` (`system` | `light` | `dark`) via `expo-sqlite/kv-store` and sync active theme with Uniwind (`Uniwind.setTheme`) on startup and toggle
- [x] **Navigation shell (`src/app/(tabs)/_layout.tsx`):** Create 3-tab bottom navigation (`My Recipes`, `Explore`, `Settings`) using `@sketchyicons/react-native` icons, semantic Uniwind colors, and accessible tab labels; register stack routes for `recipe/[id]` and `recipe/form`

### 0.3 Shared UI Primitives (`src/components/`)
Create only shared components needed by two or more screens, following `DESIGN.md`:
- [x] `src/components/RecipeCard.tsx`: `bg-surface` + `border-border` + `rounded-2xl` card with `expo-image` thumbnail (and warm placeholder), title (`font-display-medium`, `numberOfLines={2}`), category pill, cooking time (`tabular-nums`), source badge (`Local` / `TheMealDB`), and favorite toggle button (`44px+` target)
- [x] `src/components/CategoryChips.tsx`: Horizontal scrollable chip row with active `bg-accent text-accent-foreground` and inactive `bg-surface-secondary border-border` styling
- [x] `src/components/EmptyState.tsx`: Rendered directly on `bg-background` (no bordered card container), vertically and horizontally centered, sketchy icon above `font-display` title, concise helper line, and primary/secondary CTA buttons
- [x] `src/components/TheMealDbAttribution.tsx`: Subtle `bg-surface-secondary` attribution row displaying `Recipe data and imagery: TheMealDB (https://www.themealdb.com/)` with clickable `text-link` (paired with underline/icon)
- [x] `src/components/ConfirmDialog.tsx`: HeroUI Native `Dialog` confirmation modal for destructive actions (Delete Recipe, Reset Sample Data) — Expo Go compatible (no `BottomSheet`)

---

## Phase 1: Data and Service Layer

### Slice 1 — Local SQLite CRUD (`src/services/recipeService.ts`)
- [x] Define domain `Recipe` TypeScript type (parsed `ingredients: IngredientItem[]` and `steps: string[]`) and row mapper (`toRecipe`)
- [x] Implement `listRecipes(filters?: { query?: string; category?: string; favoritesOnly?: boolean })` querying Drizzle/SQLite ordered by `updatedAt DESC`
- [x] Implement `getRecipe(recipeId: number)` returning `Recipe | null`
- [x] Implement `createRecipe(input: RecipeFormValues & { source?; externalId?; area?; sourceUrl?; youtubeUrl? })` validating with `recipeFormSchema` before inserting
- [x] Implement `updateRecipe(recipeId: number, input: RecipeFormValues)` validating with `recipeFormSchema`, updating `updatedAt`, and cleaning up replaced permanent image files
- [x] Implement `deleteRecipe(recipeId: number)` removing the SQLite row and deleting its local stored image via `deleteStoredImage`
- [x] Implement `toggleFavorite(recipeId: number)` returning the updated favorite state
- [x] Implement `getRecipeCount()`, `seedSampleRecipes()`, and `clearAllRecipes()` (for Settings storage summary and demo reset utility)

### Slice 2 — TheMealDB V1 Client (`src/services/mealDbService.ts`)
- [x] Implement safe fetch helper against `https://www.themealdb.com/api/json/v1/1/` with timeout, `encodeURIComponent`, and `Array.isArray(data.meals)` guard (never using paid V2 endpoints)
- [x] Implement `searchMealsByName(query: string)` (`search.php?s=`)
- [x] Implement `filterMealsByCategory(category: string)` (`filter.php?c=`)
- [x] Implement `lookupMealById(idMeal: string)` (`lookup.php?i=`)
- [x] Implement `getRandomMeal()` (`random.php`)
- [x] Implement `listMealCategories()` (`categories.php` or `list.php?c=list`)
- [x] Implement `extractIngredients(meal)` pairing `strIngredient1..20` with `strMeasure1..20` in order, trimming whitespace, dropping empty ingredients, keeping ingredients with blank measures
- [x] Implement `parseInstructions(rawInstructions)` splitting raw text into clean non-empty cooking steps
- [x] Implement `mapMealToRecipeInput(meal)` converting a full `lookup.php` response into a valid `createRecipe` payload preserving `idMeal`, `strMealThumb`, `strArea`, `strSource`, and `strYoutube`

### Slice 3 — Camera, Gallery and Permanent Image Storage (`src/services/imageStorage.ts`)
- [x] Implement `captureRecipePhoto()` requesting camera permission via `expo-image-picker`, returning structured status (`granted` | `denied` | `cancelled`) so the UI shows a calm fallback when denied
- [x] Implement `pickRecipePhotoFromGallery()` using `expo-image-picker` media library
- [x] Optionally resize/compress large camera photos via `expo-image-manipulator` (max width ~1400px, JPEG quality ~0.8) before copying to `Paths.document`
- [x] Verify `saveImagePermanently(tempUri)` and `deleteStoredImage(uri)` work reliably across app restarts using `expo-file-system` SDK 58 (`File`, `Directory`, `Paths`)

---

## Phase 2: 5 Primary Screens (Parallel Vertical Slices)

### Slice 1 — Screen 1: Home / My Recipes (`src/app/(tabs)/index.tsx`)
- [x] Header with `My Recipes` (`font-display text-2xl`) and `+` Add Recipe button (`accessibilityLabel="Add recipe"`)
- [x] Real-time search input filtering local recipes by title or ingredient
- [x] Horizontal quick filter chips (`All`, `Favorites`, `Main Course`, `Snack`, `Dessert`, `Drink`, `Breakfast`, `Other`)
- [x] FlatList of `RecipeCard` items with pull-to-refresh, favorite toggle (with subtle `expo-haptics` feedback), and tap-to-open `Recipe Detail`
- [x] `EmptyState` (direct on `bg-background`) with two CTAs: `Add Recipe` (primary `bg-accent`) and `Explore Online` (secondary `bg-default`), plus a distinct filtered-empty state (`Clear Filters`)
- [x] Loading skeleton / state and error state with retry

### Slice 2 — Screen 2: Explore Online Recipes (`src/app/(tabs)/explore.tsx`)
- [x] Header with `Explore` title and `Surprise Me` (`random.php`) button
- [x] Search bar with debounced or submit-triggered `search.php?s=` query via `@tanstack/react-query`
- [x] Horizontal category filter chips powered by `listMealCategories()` + `filter.php?c=`
- [x] Meal cards displaying `strMealThumb` (`/medium` variant via `expo-image`), title, and category/area badge; tapping opens `Recipe Detail` in online preview mode (passing `idMeal`)
- [x] Proactive offline detection via `expo-network` + network error boundary displaying a calm `bg-warning-soft` notice, `Try Again` button, and shortcut CTA back to `My Recipes`
- [x] Persistent `TheMealDbAttribution` footer (`Recipe data and imagery: TheMealDB (https://www.themealdb.com/)`)

### Slice 3 — Screen 4: Add / Edit Recipe (`src/app/recipe/form.tsx`)
- [x] Support both Create mode (no `recipeId` param) and Edit mode (`recipeId` param pre-populating all fields from `getRecipe`)
- [x] Photo capture zone at top: `Take Photo` (camera primary), `Choose from Gallery` fallback, `expo-image` preview with `Replace` / `Remove` actions, and calm `bg-warning-soft` notice when camera permission is denied
- [x] Explicitly labeled full-width form fields using `@tanstack/react-form` + `recipeFormSchema` (Zod Standard Schema):
  - `Title` (required, 3–80 chars)
  - `Category` (required, predefined category chip/selector)
  - `Cooking Time (minutes)` (required, integer 1–1440)
  - `Servings` (optional, positive integer, default 1)
  - `Ingredients` (required, >=1 non-empty item, dynamic add/remove rows with name + measure)
  - `Cooking Steps` (required, >=1 non-empty step, dynamic add/remove rows)
- [x] Inline `text-danger` validation errors directly under invalid fields; block submission while invalid
- [x] Persist photo permanently via `saveImagePermanently` before writing to SQLite; trigger `expo-haptics` success feedback and navigate back cleanly
- [x] Keyboard-safe scrolling (`KeyboardAvoidingView` + `ScrollView`) across small and large Android screens

### Slice 4 — Screen 3: Recipe Detail (`src/app/recipe/[id].tsx`)
- [x] Support both **Local Recipe** (`source=local` / numeric `id`) and **Online Preview** (`source=themealdb` / `idMeal`)
- [x] For Online Previews: always fetch full details via `lookup.php?i={idMeal}` (never render partial `filter.php` summaries), show loading skeleton and offline/error retry fallback
- [x] Full-width dish photo (`expo-image`, `contentFit="cover"`) with warm `bg-surface-secondary` placeholder if missing
- [x] Header metadata: title (`font-display text-2xl`), category pill, cuisine/area badge (when present), cooking time & servings (`tabular-nums`, for local recipes)
- [x] Structured **Ingredients** section (interactive tap-to-check while cooking, `border-separator` dividers) and numbered **Cooking Steps / Instructions**
- [x] **Online Preview Actions:** Primary `Save to My Recipes` CTA (imports full mapped data into SQLite, shows saved confirmation / prevents duplicate or navigates to saved local copy), clickable TheMealDB source link (`https://www.themealdb.com/meal/{idMeal}`), optional YouTube/source links via `expo-web-browser` or `Linking`, and `TheMealDbAttribution`
- [x] **Local Recipe Actions:** Toggle Favorite (with `expo-haptics`), `Edit Recipe` (navigates to `recipe/form?recipeId=...`), `Delete Recipe` (gated by `ConfirmDialog`, deletes row + stored image, returns to `My Recipes`), plus `TheMealDbAttribution` when `recipe.source === 'themealdb'`

### Slice 4 — Screen 5: Settings / About (`src/app/(tabs)/settings.tsx`)
- [ ] Grouped settings cards (`bg-surface`, `border-border`, `border-separator` dividers)
- [ ] **Appearance:** Theme switcher (`Light` / `Dark` / `System`) persisted via `useAppStore` + `expo-sqlite/kv-store`
- [ ] **Local Storage:** Display total saved recipes count (`tabular-nums`) and `Reset / Seed Sample Recipes` utility gated by `ConfirmDialog`
- [ ] **About:** App version (from `expo-constants`), Group 8 member credits, and `TheMealDbAttribution`

---

## Phase 3: Integration, Offline and Edge-Case Hardening

- [ ] **Offline & Airplane Mode Audit:** Enable airplane mode on Android; verify `My Recipes`, `Recipe Detail` (local & saved online recipes), `Add / Edit Recipe`, and `Settings` work 100% offline, while `Explore` displays the calm offline notice without crashing
- [ ] **Force-Close Persistence Audit:** Create a recipe with a camera photo, favorite a recipe, import an online recipe, change theme to Dark, force-close the app completely, reopen, and verify all data, favorites, theme, and local dish photos remain intact
- [ ] **Camera Permission Denial Audit:** Deny camera permission in Android OS settings, tap `Take Photo`, and verify clear fallback message + working gallery picker without crash
- [ ] **Visual & Accessibility Audit (`DESIGN.md`):**
  - Verify both Light and Dark modes on all 5 screens
  - Test at `1.3x` Android system font scale across narrow and wide screens (zero clipped text or horizontal overflow)
  - Verify every icon-only button has `accessibilityLabel` and `>=44px` touch target
  - Verify zero emojis, zero raw hex colors in components, and zero nested cards

---

## Phase 4: Quality Gates and Android APK Release

- [ ] Run Quality Gate 1: `bunx tsc --noEmit` (0 errors)
- [ ] Run Quality Gate 2: `bunx biome check .` (0 errors, 0 warnings)
- [ ] Run Quality Gate 3: `bunx @expo/agent-cli status` (confirm Expo Go compatibility & clean config)
- [ ] Run Quality Gate 4: `bunx @expo/agent-cli smoke --android` (confirm bundle, launch, and screenshot)
- [ ] Link EAS project (`bunx eas-cli init`) and verify `app.json` (`android.package: "com.group8.foodsnap"`) + `eas.json` (`preview` APK profile)
- [ ] Build installable Android APK: `bunx eas-cli build -p android --profile preview`
- [ ] Download, install, and smoke-test the built APK on a physical Android phone

---

## Phase 5: Final Review and Demo Deliverable

- [ ] Reconcile all 9 Acceptance Criteria in [PRODUCT.md](PRODUCT.md) line by line
- [ ] Verify Git commit history on `main`: every Group 8 member has scoped Conventional Commits merged via Pull Request, zero AI attribution, zero non-Bun lockfiles
- [ ] Prepare and record <=10-minute demo video covering:
  1. Creating a recipe with a live camera photo -> appears immediately on `My Recipes`
  2. Inline form validation blocking incomplete submission
  3. Discovering a recipe on `Explore` (search, category filter, random) -> `lookup.php` detail -> `Save to My Recipes` + TheMealDB attribution
  4. Offline mode graceful handling on `Explore` + full local access on `My Recipes`
  5. Editing an imported recipe (including replacing photo via camera) and deleting with confirmation
  6. Theme switch (`Light` / `Dark`) + force-close & reopen persistence check

---

## Done Log

- **2026-12-30:** Completed Slice 4 Screen 3 — unified local and TheMealDB recipe details, including import deduplication, cooking checklist, local actions, source links, and loading/offline/error states.
- **2026-12-29:** Completed Phase 0.1 — Expo SDK 58 + Bun setup, Expo Go compatible dependencies, Uniwind + HeroUI Native Light/Dark theme tokens in `global.css`, Drizzle SQLite initial migration (`0000_soft_gorgon.sql`), Biome v2 setup, EAS APK config (`eas.json`), `.gitignore` team guardrails, and full documentation suite (`PRODUCT.md`, `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `TASK.md`, `README.md`).
