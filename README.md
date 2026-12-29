<p align="center">
  <img src="assets/images/icon.png" width="96" height="96" alt="FoodSnap icon" />
</p>

<h1 align="center">FoodSnap</h1>

<p align="center">
  An offline-first personal mobile recipe book with online recipe discovery. FoodSnap keeps home cooks and students from losing personal recipes across scattered chats, notes, and screenshots by storing recipes and camera-captured dish photos locally in SQLite while letting them discover and import meals from TheMealDB V1.
</p>

<p align="center">
  <a href="https://expo.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Expo-SDK_58.svg?logo=expo&variant=secondary&size=sm&mode=dark" /><img src="https://shieldcn.dev/badge/Expo-SDK_58.svg?logo=expo&variant=secondary&size=sm&mode=light" alt="Expo SDK 58" /></picture></a>
  <a href="https://bun.sh"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Runtime-Bun.svg?logo=bun&variant=secondary&size=sm&mode=dark" /><img src="https://shieldcn.dev/badge/Runtime-Bun.svg?logo=bun&variant=secondary&size=sm&mode=light" alt="Bun" /></picture></a>
  <a href="https://sqlite.org"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/DB-SQLite.svg?logo=sqlite&variant=secondary&size=sm&mode=dark" /><img src="https://shieldcn.dev/badge/DB-SQLite.svg?logo=sqlite&variant=secondary&size=sm&mode=light" alt="SQLite" /></picture></a>
  <a href="https://orm.drizzle.team"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/ORM-Drizzle.svg?logo=drizzle&variant=secondary&size=sm&mode=dark" /><img src="https://shieldcn.dev/badge/ORM-Drizzle.svg?logo=drizzle&variant=secondary&size=sm&mode=light" alt="Drizzle ORM" /></picture></a>
  <a href="https://developer.android.com"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Target-Android.svg?logo=android&variant=secondary&size=sm&mode=dark" /><img src="https://shieldcn.dev/badge/Target-Android.svg?logo=android&variant=secondary&size=sm&mode=light" alt="Android" /></picture></a>
</p>

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [Running the Project](#running-the-project)
- [Directory Structure](#directory-structure)
- [Attribution](#attribution)
- [Contributing](#contributing)
- [License](#license)

## Key Features

- **Offline-first personal recipe book:** Store, search, filter, favorite, edit, and delete recipes locally in SQLite without requiring an account or internet connection.
- **Camera-first dish capture:** Capture dish photos with the device camera (with gallery fallback) and copy them into permanent app document storage (`Paths.document`) so images persist across app restarts.
- **Online recipe discovery (TheMealDB V1):** Search meals by name, filter by category, discover random meals, view full recipe details via `lookup.php`, and save any online recipe to the local collection for offline editing.
- **Validated recipe editor:** Create and update recipes with dynamic ingredient and instruction rows backed by `@tanstack/react-form` and Zod.
- **Warm light and dark themes:** Cozy cream-and-sage notebook theme (`Light`, `Dark`, `System`) built with HeroUI Native and Uniwind, persisted locally via `expo-sqlite/kv-store`.

## Tech Stack

- **Package Manager and Runtime:** Bun (`bun.lock` only)
- **Framework and Routing:** Expo SDK 58, React 19, React Native 0.88, Expo Router (`src/app/`)
- **UI and Styling:** HeroUI Native, Uniwind (Tailwind CSS v4 via `global.css`), `tailwind-variants`, `tailwind-merge`, `expo-blur`
- **Icons and Fonts:** `@sketchyicons/react-native`, `react-native-svg`, `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito`
- **Local Storage and ORM:** `expo-sqlite`, `expo-sqlite/kv-store`, Drizzle ORM, `drizzle-kit`
- **State, Data and Forms:** Zustand, `@tanstack/react-query`, `@tanstack/react-form`, Zod
- **Media and Device:** `expo-image`, `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`, `expo-haptics`, `expo-network`
- **Linting and Formatting:** Biome (`biome.json`)
- **External API:** TheMealDB V1 JSON API (free tier, development key `1`)

## Prerequisites

- [Bun](https://bun.sh) (`v1.5+`)
- Android device with **Expo Go** (SDK 58) or an Android Emulator (Android Studio)
- Git

## Installation

1. Clone the repository and enter the directory:

   ```bash
   git clone https://github.com/muzaaqi/FoodSnap.git
   cd FoodSnap
   ```

2. Install dependencies with Bun (automatically runs `postinstall` to execute `bun run typegen` and `bun run sync:skills`):

   ```bash
   bun install
   ```

> Do not use `npm`, `yarn`, or `pnpm`. Keep `bun.lock` as the single lockfile.

## Environment Configuration

No `.env` file or secret keys are required for local development. FoodSnap stores all user data locally in `expo-sqlite` and queries the public TheMealDB V1 free development endpoint (`https://www.themealdb.com/api/json/v1/1/`).

## Running the Project

```bash
# Start Metro dev server (scan QR with Expo Go)
bun start

# Launch directly on Android emulator/device
bun run android

# Regenerate Uniwind CSS TypeScript definitions after editing global.css
bun run typegen

# Sync shared skills from .agents/skills/ to .claude/skills/
bun run sync:skills

# Generate Drizzle SQL migrations (Pilot/Lead only)
bun run db:generate

# Quality gates
bun run typecheck
bun run lint
bun run format
bun run check
bun run status
bun run smoke:android

# Build installable Android APK (EAS)
bun run build:android
```

## Directory Structure

```text
FoodSnap/
├── .agents/
│   └── skills/                           Shared agent skills (expo-*, heroui-native, themealdb)
├── .claude/
│   └── settings.json                     Claude Code plugin settings (skills/ synced via postinstall)
├── .vscode/
│   ├── extensions.json                   Recommended editor extensions
│   └── settings.json                     Workspace editor settings
├── assets/
│   ├── expo.icon/                        iOS icon configuration
│   └── images/
│       ├── android-icon-background.png   Android adaptive icon background (#FAF5EC)
│       ├── android-icon-foreground.png   Android adaptive icon foreground (Sketchy Soup)
│       ├── android-icon-monochrome.png   Android 13+ themed icon monochrome mark
│       ├── favicon.png                   Web preview favicon
│       ├── icon.png                      Main app icon (1024x1024)
│       ├── recipe-placeholder.png        Warm placeholder for recipes without photos
│       └── splash-icon.png               Splash screen mark
├── docs/
│   ├── superpowers/
│   │   └── plans/
│   │       └── 2026-12-29-foundation-shell-and-shared-ui.md
│   └── themealdb/
│       ├── AGENTS.md                     TheMealDB V1 agent integration guide
│       └── TheMealDB API Guide - themealdb.com.md
├── scripts/
│   └── sync-skills.mjs                   Cross-platform skill sync (.agents/skills to .claude/skills)
├── src/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx               3-tab bottom navigation (My Recipes, Explore, Settings)
│   │   │   ├── index.tsx                 Screen 1: Home / My Recipes
│   │   │   ├── explore.tsx               Screen 2: Explore Online Recipes (TheMealDB V1)
│   │   │   └── settings.tsx              Screen 5: Settings / About
│   │   ├── recipe/
│   │   │   ├── [id].tsx                  Screen 3: Recipe Detail (local and online preview)
│   │   │   └── form.tsx                  Screen 4: Add / Edit Recipe (form and camera)
│   │   └── _layout.tsx                   Root layout (fonts, migrations, QueryClient, HeroUI provider)
│   ├── components/
│   │   ├── CategoryChips.tsx             Horizontal filter chip bar
│   │   ├── ConfirmDialog.tsx             HeroUI Native confirmation modal
│   │   ├── EmptyState.tsx                Centered empty state with actions
│   │   ├── RecipeCard.tsx                Recipe card with expo-image and favorite toggle
│   │   └── TheMealDbAttribution.tsx      Clickable TheMealDB attribution banner
│   ├── db/
│   │   ├── drizzle/
│   │   │   ├── 0000_soft_gorgon.sql      Initial SQLite migration
│   │   │   ├── meta/                     Drizzle journal and snapshot metadata
│   │   │   └── migrations.js             Bundled migration registry
│   │   ├── client.ts                     expo-sqlite and Drizzle client
│   │   └── schema.ts                     SQLite recipes table schema
│   ├── lib/
│   │   ├── queryClient.ts                TanStack Query client configuration
│   │   └── validation.ts                 Zod validation schemas and category constants
│   ├── services/
│   │   ├── imageStorage.ts               Permanent local photo storage (expo-file-system SDK 58)
│   │   ├── mealDbService.ts              TheMealDB V1 API client and constants
│   │   └── recipeService.ts              Local SQLite recipe CRUD service
│   ├── store/
│   │   └── useAppStore.ts                Zustand store with kv-store theme persistence
│   └── css.d.ts                          Type declarations for .css, .sql, and .png imports
├── .gitignore                            Git ignore rules (including generated and local files)
├── .mcp.json                             HeroUI Native MCP server configuration
├── AGENTS.md                             Engineering rules, Quality Gates, and execution loop
├── CLAUDE.md                             Agent entry pointer to AGENTS.md
├── DESIGN.md                             Design system, tokens, WCAG contrast report, and UI rules
├── LICENSE                               MIT License
├── PRODUCT.md                            Product scope, 5 primary screens, and acceptance criteria
├── README.md                             Project documentation
├── TASK.md                               Team task board and vertical feature slice ownership
├── app.json                              Expo app configuration and config plugins
├── babel.config.js                       Babel config (expo preset and .sql inline import)
├── biome.json                            Biome linter and formatter rules
├── bun.lock                              Single lockfile for Bun
├── drizzle.config.ts                     Drizzle Kit SQLite/Expo configuration
├── eas.json                              EAS Build profiles (development, preview APK, production)
├── global.css                            Tailwind v4, Uniwind, and HeroUI Native theme tokens
├── metro.config.js                       Metro config (withUniwindConfig and .sql support)
├── package.json                          Dependencies and project scripts
├── skills-lock.json                      Installed agent skills lockfile
└── tsconfig.json                         TypeScript strict configuration
```

## Attribution

Recipe data and imagery for online discovery and imported meals are provided by [TheMealDB](https://www.themealdb.com/).

## Contributing

This repository is developed by Group 8 (3–4 developers) using vertical feature slicing:

1. Read [AGENTS.md](AGENTS.md), [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), and claim a slice in [TASK.md](TASK.md).
2. Create a short-lived branch from `main` (`feat/<name>`, `fix/<name>`, `refactor/<name>`, `docs/<name>`, `chore/<name>`). Never commit directly to `main`.
3. Only the Pilot/Lead runs `bun run db:generate` to prevent migration collisions.
4. Run `bun run check`, rebase onto `origin/main`, and open a Pull Request.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
