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

1. Enter the cloned `FoodSnap` directory:

   ```bash
   cd FoodSnap
   ```

2. Install dependencies with Bun (automatically runs `postinstall` to generate `src/uniwind-types.d.ts`):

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
├── assets/                 App icons, splash image, and static assets
├── docs/themealdb/         TheMealDB V1 API reference notes
├── src/
│   ├── app/                Expo Router screens and layouts (_layout.tsx, index.tsx)
│   ├── components/         Shared reusable UI components
│   ├── db/                 Drizzle schema (schema.ts), SQLite client (client.ts), migrations (drizzle/)
│   ├── lib/                Zod validation schemas (validation.ts) and pure utilities
│   ├── services/           Data access layer (recipeService.ts, mealDbService.ts, imageStorage.ts)
│   └── store/              Zustand state store (useAppStore.ts)
├── AGENTS.md               Engineering rules, Quality Gates, and Standard Agent Execution Loop
├── CLAUDE.md               Agent entry pointer to AGENTS.md
├── DESIGN.md               Design system, color tokens, WCAG contrast report, and UI patterns
├── PRODUCT.md              Product scope, 5 primary screens, and acceptance criteria
├── TASK.md                 Shared team task board and vertical feature slice ownership
├── app.json                Expo configuration and config plugins
├── babel.config.js         Babel config (expo preset + .sql inline import)
├── biome.json              Biome linter and formatter rules
├── drizzle.config.ts       Drizzle Kit SQLite/Expo configuration
├── eas.json                EAS Build profiles (development, preview APK, production)
├── global.css              Tailwind v4, Uniwind, and HeroUI Native theme tokens
└── metro.config.js         Metro config (withUniwindConfig + .sql source extension)
```

## Attribution

Recipe data and imagery for online discovery and imported meals are provided by [TheMealDB](https://www.themealdb.com/).

## Contributing

This repository is developed by Group 8 (3–4 developers) using vertical feature slicing:

1. Read [AGENTS.md](AGENTS.md), [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), and claim a slice in [TASK.md](TASK.md).
2. Create a short-lived branch from `main` (`feat/<name>`, `fix/<name>`, `refactor/<name>`, `docs/<name>`, `chore/<name>`). Never commit directly to `main`.
3. Only the Pilot/Lead runs `bunx drizzle-kit generate` to prevent migration collisions.
4. Run `bunx tsc --noEmit` and `bunx biome check .`, rebase onto `origin/main`, and open a Pull Request.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
