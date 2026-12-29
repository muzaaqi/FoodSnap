# PRODUCT.md

## 1. Product Overview
- **Product Name:** FoodSnap
- **One-Liner:** An offline-first personal mobile recipe book with online recipe discovery that lets users capture, browse, save, and manage cooking recipes with dish photos.
- **Context:** Mobile Application Development Final Project (Group 8, 3–4 developers).
- **Target Platform:** Android (installable APK deliverable) with responsive layouts across mobile screen sizes.

## 2. Problem & Target Users
- **Target Users:** Home cooks and university students who want a fast, private, zero-account place to store personal recipes, discover meal inspiration online, and save recipes locally for offline cooking.
- **Core Problem:** Personal recipes are often scattered across chat apps, notes, and screenshots, making them hard to search, edit, or read while cooking.

## 3. Core Value & Product Principles
- **Offline-First by Default:** Personal recipes and saved online recipes must work without internet access. All local recipe data and captured dish photos persist after the app is closed or restarted.
- **Online Discovery -> Save to Local:** Users can browse and search recipes from **TheMealDB V1 API** when online and save any discovered recipe directly into their local SQLite collection for full offline CRUD (editing, adding personal camera photos, deleting).
- **Camera-First Capture:** Capturing a dish photo directly from the device camera is a primary flow when creating or updating a recipe.
- **Fast & Readable UI:** Clean hierarchy, generous touch targets, and distraction-free reading while cooking.

## 4. Functional Requirements & Screen Map
The application consists of **5 primary screens** with clear navigation:

### 4.1 Home / My Recipes Screen (`My Recipes`)
- Displays all locally saved recipes (both user-created and saved from TheMealDB) as cards showing dish thumbnail, title, category badge, cooking time, source badge (Local / TheMealDB), and favorite status.
- Real-time search bar filtering local recipes by title or ingredient.
- Quick filter chips (e.g., All, Favorites, Main Course, Snack, Dessert, Drink).
- Clear empty state with CTAs to either create a new recipe or explore online recipes.

### 4.2 Explore Online Recipes Screen (`Explore`)
- Powered by **TheMealDB V1 API** (`https://www.themealdb.com/api/json/v1/1/`) using development test key `1`.
- Supports searching meals by name (`search.php?s={query}`), filtering by category (`filter.php?c={category}`), and discovering a random meal (`random.php`).
- Gracefully handles offline/network errors with a clear message guiding users back to `My Recipes` without crashing.
- Clearly displays TheMealDB attribution: `Recipe data and imagery: TheMealDB (https://www.themealdb.com/)`.

### 4.3 Recipe Detail Screen
- Unified detail view supporting both **local recipes** and **online preview recipes** from TheMealDB.
- Displays full-width dish photo (or clean placeholder if missing), title, category, area/cuisine (if from TheMealDB), cooking time & servings (for local recipes), structured **Ingredients** list, and **Cooking Steps / Instructions**.
- **For Online Preview Recipes:**
  - Always performs `lookup.php?i={idMeal}` before rendering full recipe details (never relying solely on `filter.php` summaries).
  - Primary action: **Save to My Recipes** (copies mapped data into local SQLite database).
  - Displays source link (`https://www.themealdb.com/meal/{idMeal}`), optional YouTube/source links, and TheMealDB attribution.
- **For Local Recipes:**
  - Actions: Toggle favorite, Edit Recipe (including replacing the photo with the device camera), and Delete Recipe (with confirmation dialog).

### 4.4 Add / Edit Recipe Screen (Form + Camera)
- Shared form supporting both Create and Update operations for local recipes.
- **Camera Integration:** Button to take a photo directly using the device camera, with an optional fallback to pick from the device gallery.
- Captured images must be copied from temporary cache to permanent local app storage so photos never break across app restarts.
- **Form Fields & Validation Rules:**
  - `title`: Required, 3–80 characters.
  - `category`: Required, selected from predefined categories.
  - `cookingTime`: Required, positive integer in minutes (1–1440).
  - `servings`: Optional, positive integer (default: 1).
  - `ingredients`: Required, at least 1 non-empty item (dynamic add/remove rows).
  - `steps`: Required, at least 1 non-empty instruction step (dynamic add/remove rows).
  - `imageUri`: Optional; user can capture, replace, or remove the dish photo.
- Inline validation error messages must appear before submission; invalid forms cannot be saved.

### 4.5 Settings / About Screen
- Theme switcher (Light / Dark / System) persisted locally.
- Local storage summary (total recipes saved) and optional "Reset / Seed Sample Recipes" utility for demo purposes.
- App version, Group 8 member credits, and TheMealDB API attribution.

## 5. Third-Party API Integration (TheMealDB V1)
- **Base URL:** `https://www.themealdb.com/api/json/v1/1/` (V1 free tier for educational/development use; **do not** use paid V2 endpoints).
- **Safe Response Parsing:** Always check `Array.isArray(response.meals)` before iterating, because TheMealDB V1 may return `null`, a string message, or an object on empty/legacy responses.
- **Ingredient Mapping Rule:** Pair `strIngredientN` with `strMeasureN` for `N` from `1` to `20`, preserve order, trim whitespace, omit null/empty ingredient slots, and keep an ingredient even if its measure is blank.
- **URL Encoding:** Always URL-encode user search queries and filter values.
- **Images:** Prefer `strMealThumb` returned by the API (supporting `/small`, `/medium`, `/large` variants).
- **Attribution & Safety:** Credit `TheMealDB (https://www.themealdb.com/)` on displayed/saved API recipes, preserve `idMeal` source links, and never infer allergen-free, halal, vegan, or dietary suitability solely from meal names, tags, or categories.

## 6. Non-Functional Requirements
- **Local Persistence (CRUD):** Full Create, Read, Update, and Delete stored in local SQLite (`expo-sqlite` + Drizzle ORM).
- **Responsiveness:** Layouts must adapt cleanly across small phones, standard phones, and large displays without clipping or overflow.
- **Permission Handling:** Gracefully request camera permission and display a clear fallback message if permission is denied.
- **Performance:** Smooth scrolling on recipe lists using cached image rendering (`expo-image`).
- **UI Language:** English (`en-US`) for all user-facing labels, validation messages, codebase, and documentation.

## 7. Out of Scope (Non-Goals)
- User authentication, accounts, login, or registration.
- Custom backend server, cloud database, or cross-device sync.
- Social features (public feed, likes, comments, following users).
- Paid TheMealDB V2 API endpoints (`popular.php`, `latest.php`, `randomselection.php`, multi-ingredient filters).
- AI recipe generation, nutrition/calorie calculators, or push notifications.

## 8. Acceptance Criteria (Definition of Done)
- [ ] User can create a new recipe with a photo taken directly from the camera and see it immediately on `My Recipes`.
- [ ] User can search/filter online recipes via TheMealDB V1, view full details via `lookup.php`, and save a recipe into local SQLite.
- [ ] Online errors or offline mode are handled gracefully without crashing the app.
- [ ] Submitting an incomplete or invalid recipe form is blocked with clear inline validation errors.
- [ ] User can edit any local recipe (including recipes imported from TheMealDB and replacing the photo via camera) and delete with confirmation.
- [ ] Force-closing and reopening the app preserves all saved recipes, favorite states, theme preferences, and dish photos.
- [ ] Attribution to TheMealDB is displayed on online/imported recipe views.
- [ ] Navigation works cleanly across all 5 screens without dead ends or layout overflow.
- [ ] Final build compiles into an installable Android APK (via EAS Build) ready for the <=10-minute demo video.

## 9. Related Context Files
- `AGENTS.md` — Coding conventions, commands, Git commit workflow, and agent guardrails.
- `DESIGN.md` — Visual identity, color/typography/spacing tokens, iconography, and UI patterns synced with `global.css`.
- `docs/themealdb/` — Reference files (`SKILL.md`, `AGENTS.md`, `openapi-v1.yaml`).