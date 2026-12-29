# DESIGN.md

Design system specification for **FoodSnap** (Offline-First Personal Recipe Book with TheMealDB V1 Online Discovery).
Product scope lives in [PRODUCT.md](PRODUCT.md); engineering rules live in [AGENTS.md](AGENTS.md).
`global.css` is the single executable source of truth for all CSS tokens; this document defines how those tokens, layouts, and components are applied consistently across all 5 screens.

## 1. Visual Identity and Core Principles
- **Aesthetic:** Cozy, warm, hand-drawn personal recipe notebook. Soft cream paper surfaces, deep cocoa text, muted sage green accents, and gentle rounded corners.
- **Styling Engine:** HeroUI Native + Uniwind (Tailwind CSS v4 CSS-native via `className` and `global.css`). Do not use NativeWind or `tailwind.config.js`.
- **Language:** English (`en-US`) for all UI copy, labels, buttons, empty states, and validation messages.

### Core Principles
1. **Warm and calm over loud:** Quiet surfaces let dish photography and cooking steps stand out. Color carries meaning, not decoration.
2. **One clear highlight per screen:** Keep cards on neutral `--surface` with subtle `--border` outlines; reserve `--accent` for the primary CTA, active filter chip, or active navigation tab.
3. **Kitchen-first readability:** Generous spacing, clear visual hierarchy, and comfortable touch targets designed for reading while cooking.
4. **Status never by color alone:** Every status badge, favorite state, source indicator, or offline notice pairs color with a clear text label or sketchy icon.
5. **Light and dark as equal citizens:** Both modes are tuned and tested together using semantic Uniwind classes only.

## 2. Color Tokens, Usage Rules and Contrast Report
All color tokens are defined under `@layer theme` in `global.css` and switch automatically across `@variant light` and `@variant dark`.

### 2.1 Semantic Token Reference

| Token | Light | Dark | Usage Rule |
| --- | --- | --- | --- |
| `--background` | `#faf5ec` | `#1f1916` | Main screen canvas (`bg-background`). |
| `--surface` | `#fffdf9` | `#2a221e` | Primary cards, list rows, input surfaces (`bg-surface`). |
| `--surface-secondary` | `#f4ede2` | `#312823` | Recessed panels, inactive chips, image placeholders (`bg-surface-secondary`). |
| `--surface-tertiary` | `#ece2d3` | `#3a302a` | Pressed states, nested subtle containers (`bg-surface-tertiary`). |
| `--overlay` | `#fffdf9` | `#2a221e` | Dialogs, confirmation sheets, menus (`bg-overlay`). |
| `--foreground` | `#4a3b32` | `#f4ebe1` | Primary headings, body text, strong labels (`text-foreground`). |
| `--muted` | `#756256` | `#b3a396` | Secondary metadata, subtitles, placeholders, attribution (`text-muted`). |
| `--default` | `#f0e7d8` | `#352b26` | Neutral secondary buttons and chips (`bg-default`). |
| `--default-foreground` | `#4a3b32` | `#f4ebe1` | Text and icons on `--default`. |
| `--accent` | `#537254` | `#86a687` | Primary CTAs, active filter chips, active tab state, focus rings (`bg-accent`, `text-accent`). |
| `--accent-foreground` | `#fffdf9` | `#1f1916` | Text and icons on `--accent`. |
| `--success` | `#5e8b62` | `#7da980` | Saved recipe feedback, completed actions (`bg-success`, `text-success`). |
| `--success-foreground` | `#fffdf9` | `#1f1916` | Text and icons on `--success`. |
| `--warning` | `#c88a3b` | `#dda45a` | Offline notice banners, camera permission warnings (`bg-warning`, `text-warning`). |
| `--warning-foreground` | `#fffdf9` | `#1f1916` | Text and icons on `--warning`. |
| `--danger` | `#b44436` | `#df7364` | Delete recipe actions, inline form validation errors (`bg-danger`, `text-danger`). |
| `--danger-foreground` | `#fffdf9` | `#1f1916` | Text and icons on `--danger`. |
| `--border` | `#e6dac7` | `#40352f` | Card outlines, input borders (`border-border`). |
| `--separator` | `#d9cbb6` | `#52453e` | Horizontal dividers between ingredients, steps, or settings rows (`border-separator`). |
| `--focus` | `#537254` | `#86a687` | Active input focus rings and accessibility focus. |
| `--link` | `#537254` | `#86a687` | Clickable external links (TheMealDB recipe source, YouTube, attribution URL). |

### 2.2 Computed WCAG Contrast Report

| Pair (foreground on background) | Light | Dark | Guidance |
| --- | --- | --- | --- |
| `foreground` on `background` | 9.9:1 | 14.7:1 | Passes AAA in both modes. |
| `foreground` on `surface` | 10.5:1 | 13.2:1 | Passes AAA in both modes. |
| `muted` on `surface` | 5.7:1 | 6.4:1 | Passes AA; preferred surface for muted captions. |
| `muted` on `background` | 5.3:1 | 7.1:1 | Passes AA for small captions and metadata on both modes. |
| `default-foreground` on `default` | 8.7:1 | 11.7:1 | Passes AAA in both modes. |
| `accent-foreground` on `accent` | 5.3:1 | 6.5:1 | Passes AA in both modes; bold labels (`font-sans-bold`) remain recommended for buttons and active chips. |
| `success-foreground` on `success` | 3.9:1 | 6.5:1 | Prefer `bg-success-soft text-success-soft-foreground` for small status pills in light mode. |
| `warning-foreground` on `warning` | 2.9:1 | 7.9:1 | Known light-mode trade-off: use `bg-warning-soft text-warning-soft-foreground` for light banners and chips rather than small white text on solid `--warning`. |
| `danger-foreground` on `danger` | 5.4:1 | 5.6:1 | Passes AA in both modes for solid `--danger` buttons and inline `text-danger` form errors (`5.1:1` on `--background`). |
| `link` on `surface` | 5.3:1 | 5.8:1 | Passes AA in both modes (`4.6:1` on light `--surface-secondary`); still pair with underline or icon. |
| `border` on `background` | 1.3:1 | 1.5:1 | Intentionally soft notebook outlines; inputs rely on `--surface` fill contrast and `--focus` rings. |

## 3. Typography Scale
Fonts are bundled via `@expo-google-fonts/fredoka` and `@expo-google-fonts/nunito` and loaded in `src/app/_layout.tsx` before hiding the splash screen.

| Utility Class | Font Family | Primary Use |
| --- | --- | --- |
| `font-display` | `Fredoka_600SemiBold` | Screen headers, recipe detail titles, empty-state titles. |
| `font-display-regular` | `Fredoka_400Regular` | Soft decorative display labels. |
| `font-display-medium` | `Fredoka_500Medium` | Card titles, dialog titles, section headings. |
| `font-display-semibold` | `Fredoka_600SemiBold` | Primary headings and prominent callouts. |
| `font-display-bold` | `Fredoka_700Bold` | Wordmark emphasis. |
| `font-sans` | `Nunito_400Regular` | Body copy, cooking instructions, descriptions. |
| `font-sans-medium` | `Nunito_500Medium` | Ingredient items, metadata values, helper text. |
| `font-sans-semibold` | `Nunito_600SemiBold` | Chip labels, badges, secondary buttons, form field labels. |
| `font-sans-bold` | `Nunito_700Bold` | Primary button labels, emphasis inside body copy. |
| `font-sans-extrabold` | `Nunito_800ExtraBold` | Compact numeric badges or step index markers. |

### Type Hierarchy and Scaling
- **Screen Title:** `text-2xl` (24px) to `text-3xl` (30px), `font-display`, `text-foreground`.
- **Section Heading:** `text-lg` (18px), `font-display-medium`, `text-foreground`.
- **Recipe Card Title:** `text-base` (16px) to `text-lg` (18px), `font-display-medium`, `numberOfLines={2}`.
- **Body and Instructions:** `text-base` (16px), `font-sans`, relaxed line height (`leading-6`) for kitchen readability.
- **Metadata, Badges and Captions:** `text-xs` (12px) to `text-sm` (14px), `font-sans-medium` or `font-sans-semibold`.
- **Tabular Numbers:** Apply `tabular-nums` to cooking times, servings, recipe counts, and numbered step markers so numbers align cleanly.
- **System Font Scaling:** Respect device font scaling; all layouts must hold up cleanly at `1.3x` without clipping or horizontal overflow.

## 4. Shape, Spacing and Elevation
- **Spacing Grid:** 4px base grid (`gap-2` = 8px, `gap-3` = 12px, `gap-4` = 16px).
- **Screen Horizontal Padding:** `px-4` (16px) on standard phones, up to `px-5` (20px) on wider displays. Never stack duplicate container padding inside child cards.
- **Base Radius (`--radius`):** `0.5rem` (8px).
- **Card and Container Radius:** `rounded-2xl` (`16px` = `calc(var(--radius) * 2)`).
- **Form Field Radius (`--field-radius`):** `1rem` (`16px`), `--field-border-width: 1px`.
- **Chips and Pills:** `rounded-full`.
- **Touch Targets:** Minimum `44px x 44px` (`min-h-11 min-w-11`), with primary buttons at `48px` (`min-h-12`).
- **Elevation:** Flat by default using `1px` `border-border` outlines on `bg-surface` to preserve the warm hand-drawn notebook look. Use subtle shadow only on floating action buttons or overlays.

## 5. Iconography
- **Library:** `@sketchyicons/react-native` backed by `react-native-svg`.
- **Sizing:** `20px–22px` for buttons, navigation tabs, and header actions; `14px–16px` for inline metadata (clock, servings, source badge); `36px–48px` for empty-state illustrations.
- **Stroke Integrity:** Never apply slash-opacity (`opacity-*` or `text-.../50`) to sketchy icons; use full-opacity semantic colors (`foreground`, `muted`, `accent`, `danger`, `warning`) so hand-drawn strokes remain crisp.
- **Zero Emojis:** Never use emojis as icons, bullet points, status indicators, or headings.

## 6. Layout Patterns (5 Primary Screens)
- **Home / My Recipes (`My Recipes`):**
  - Top header with screen title and quick `+` add action.
  - Real-time search input and horizontal scrollable filter chip row (`All`, `Favorites`, `Main Course`, `Snack`, `Dessert`, `Drink`).
  - Balanced 2-column recipe grid (`RecipeCard` `variant="grid"`, matching `Explore`) with `aspect-square` (`1:1`) `expo-image` photo, title (`numberOfLines={2}`), category pill, cooking time, and one-handed favorite toggle (no redundant `Local` source badge).
  - Empty state renders directly on `--background` (no card or border container), centered vertically and horizontally, with a sketchy icon above the `font-display` title, one concise helper line, and primary/secondary CTAs (`Add Recipe` and `Explore Online`).
- **Explore Online Recipes (`Explore`):**
  - Search bar (`search.php?s=`), horizontal category filter chips (`filter.php?c=`), and a `Surprise Me` (`random.php`) action.
  - Balanced 2-column discovery grid (`RecipeCard` `variant="grid"`) with `aspect-square` (`1:1`) photo on top, title (`numberOfLines={2}`), category pill, and optional cuisine/area label below on `bg-surface` (never overlay text on dish photography, and omit repeated per-card `TheMealDB` badges).
  - Offline/network error state renders a calm `bg-warning-soft` notice with a retry action and direct shortcut back to `My Recipes`.
  - Subtle `bg-surface-secondary` attribution footer displaying `Recipe data and imagery: TheMealDB (https://www.themealdb.com/)` with clickable `text-link`.
- **Recipe Detail Screen:**
  - Full-width dish photo (`expo-image`, `contentFit="cover"`) with a warm `bg-surface-secondary` placeholder if missing.
  - Title (`font-display text-2xl`), metadata pills (category, cuisine/area, cooking time, servings), structured **Ingredients** checklist/list with `border-separator` dividers, and numbered **Instructions**.
  - Online previews show a sticky or bottom `Save to My Recipes` CTA plus source/YouTube links and TheMealDB attribution; local recipes show Favorite, Edit, and Delete (gated by confirmation dialog).
- **Add / Edit Recipe Screen:**
  - Photo capture zone at top with prominent `Take Photo` (camera) primary option, `Choose from Gallery` fallback, photo preview with replace/remove controls, and a calm `bg-warning-soft` notice if camera permission is denied.
  - Every input and selector group carries an **explicit visible label** (`font-sans-semibold text-sm text-foreground`) above the control.
  - Full-width form controls (`w-full`) with dynamic add/remove rows for `Ingredients` and `Cooking Steps`, and inline `text-danger` validation errors directly under invalid fields.
- **Settings / About Screen:**
  - Grouped settings rows inside `bg-surface` containers with `border-separator` dividers: Theme selector (`Light`, `Dark`, `System`), local storage count + `Reset / Seed Sample Recipes` utility (with confirmation), and App version, Group 8 credits, and TheMealDB attribution.

## 7. Component Patterns and Design Approach
- **Primitive First, Custom Last:** Check HeroUI Native primitives before building custom controls. Keep custom components thin and composed from tokens.
- **No Cards Inside Cards:** Use `border-separator` dividers or `bg-surface-secondary` insets instead of nesting bordered cards inside cards.
- **Button Hierarchy:** Max one solid `bg-accent` primary CTA per screen/section; use `bg-default` for secondary actions, `bg-danger` for destructive actions (always behind a confirmation dialog), and icon-only buttons with `accessibilityLabel` for headers/toolbars.
- **HeroUI Native Expo Go Guardrail:** Avoid `BottomSheet` and `presentation="bottom-sheet"` modes while targeting Expo Go (do not install `@lodev09/react-native-true-sheet`). Use standard navigation routes or modal dialogs instead.

## 8. Motion, Feedback and Accessibility
- **Transitions:** `150–250 ms` ease-out transitions. Animate `transform` and `opacity` only.
- **No Decorative Animation:** Zero synthetic pulse/shimmer gimmicks on status badges or idle cards. Respect system Reduce Motion.
- **Accessibility:**
  - Every icon-only control (back, favorite, camera, remove row, delete) must include `accessibilityLabel` and `accessibilityRole="button"`.
  - Maintain readable contrast across Light and Dark modes (see section 2.2) and test interactive flows at `1.3x` font scale.

## 9. Microcopy Guidelines
- **Tone:** Warm, direct, concise, and helpful (`en-US`).
- **Action Labels:** Verb-first and unambiguous (`Add Recipe`, `Save to My Recipes`, `Take Photo`, `Choose from Gallery`, `Delete Recipe`, `Try Again`).
- **Validation Messages:** State the exact fix calmly (`Title must be at least 3 characters`, `Add at least one ingredient`).
- **Offline Copy:** Reassure users that local data remains available (`You are offline. Your saved recipes are still available in My Recipes.`).
- **Clean Prose:** Avoid ampersands (`&` in labels/copy), em dashes (`—`), and AI filler words such as "engine".

## 10. Zero-Tolerance Prohibitions (Do's and Don'ts)
- **Do:** Use semantic Uniwind classes (`bg-background`, `bg-surface`, `text-foreground`, `text-link`) so Light and Dark modes stay balanced automatically.
- **Do:** Use `expo-image` for all recipe photos and thumbnails.
- **Do:** Provide explicit loading, empty, error, and offline states on every screen.
- **Don't:** Hardcode raw hex colors in screens or components when a semantic token exists in `global.css`.
- **Don't:** Use decorative gradients, synthetic pulse animations, or emojis anywhere in the UI.
- **Don't:** Mix geometric icon packs with `@sketchyicons/react-native` or apply opacity modifiers to icon strokes.
- **Don't:** Create a `tailwind.config.js` or import NativeWind utilities.
- **Don't:** Render empty states inside bordered cards; render them directly on `--background`.
