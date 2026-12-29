# AGENTS.md

> Read this file in full before planning, implementing, reviewing, or deciding anything in this repository.
> This file is the source of truth for **conventions, architecture, and workflow**.
> Product decisions: [PRODUCT.md](PRODUCT.md) wins. Visual decisions: [DESIGN.md](DESIGN.md) wins.
> "Pilot" means the human project lead/owner.

Operational guide for AI coding agents working on **FoodSnap** (Offline-First Mobile Recipe Book with TheMealDB V1 Online Discovery).
This is an Expo/React Native mobile application. Prioritize mobile-first patterns, offline reliability, performance, and cross-platform compatibility.

## Reading Order and Source of Truth

| Need | Read |
| --- | --- |
| Conventions, structure, workflow, rules | `AGENTS.md` (this file) |
| Product scope, 5 screens, acceptance criteria | `PRODUCT.md` |
| Colors, typography, layout, components, tokens | `DESIGN.md` (read before touching any UI) |
| Shared task list and team slice assignments | `TASK.md` |
| Executable CSS theme tokens | `global.css` |
| TheMealDB V1 API rules and endpoints | `docs/themealdb/AGENTS.md` and `.agents/skills/themealdb/SKILL.md` |

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `bunx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch `https://docs.expo.dev/llms.txt` — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.
4. For third-party libraries (HeroUI Native, Uniwind, Drizzle ORM, TanStack Form, Zod), fetch current documentation via Context7 MCP before relying on memory.

## Tech Stack
- **Package Manager and Runner:** Bun (`bun.lock`)
- **Framework:** Expo SDK 58 (TypeScript, strict mode) + Expo Router (file-based routing in `src/app/`)
- **UI and Styling:** HeroUI Native + Uniwind (Tailwind CSS v4 via `className` and `global.css`, `tailwind-variants`, `tailwind-merge`, `expo-blur`)
- **Icons:** `@sketchyicons/react-native` + `react-native-svg`
- **Fonts:** `@expo-google-fonts/fredoka` (display) and `@expo-google-fonts/nunito` (UI/body) via `expo-font`
- **Local Database:** `expo-sqlite` (`expo-sqlite/kv-store` for preferences) + Drizzle ORM (`drizzle-orm/expo-sqlite`) + `drizzle-kit`
- **State, Data and Forms:** Zustand, `@tanstack/react-query`, `@tanstack/react-form` (Standard Schema with Zod directly), Zod
- **Media, Camera and Device:** `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`, `expo-image`, `expo-haptics`, `expo-network`
- **External API:** TheMealDB V1 JSON API (free tier, dev key `1`)
- **Lint and Format:** Biome (`biome.json`)
- **Build:** Expo Build (`bunx eas-cli build -p android --profile preview`)

## Project Commands
- Install dependencies: `bun install`
- Install SDK-compatible package: `bunx @expo/agent-cli install <package>`
- Generate Drizzle SQL migrations: `bun run db:generate` (Pilot/Lead only)
- Regenerate Uniwind CSS types: `bun run typegen` (runs automatically on `bun install` via `postinstall`)
- Type check: `bun run typecheck` (`bunx tsc --noEmit`)
- Lint and format check (Biome): `bun run lint` (`bunx biome check .`)
- Format and auto-fix (Biome): `bun run format` (`bunx biome check --write .`)
- Run typecheck and lint together: `bun run check`
- Check Expo SDK and Expo Go compatibility: `bun run status` (`bunx @expo/agent-cli status`)
- Android smoke check: `bun run smoke:android` (`bunx @expo/agent-cli smoke --android`)
- Build Android APK (EAS): `bun run build:android` (`bunx eas-cli build -p android --profile preview`)

## Quality Gates
Run in order and stop on the first failure. A change is not done until every applicable gate passes:
1. **Typecheck:** `bunx tsc --noEmit`
2. **Lint and format:** `bunx biome check .`
3. **Expo compatibility:** `bunx @expo/agent-cli status` (mandatory after adding packages or editing `app.json`)
4. **Device smoke check (when UI or native flows change):** `bunx @expo/agent-cli smoke --android`

## Repository Structure
- `src/app/`: Expo Router screens and layouts (`_layout.tsx`, tabs, recipe detail, add/edit form). Every file here is a screen; keep non-route code outside `src/app/`. Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- `src/components/`: Shared reusable UI components built with HeroUI Native and Uniwind. Create a shared component only when a second screen needs it; colocate single-screen helpers cleanly.
- `src/db/`: Drizzle ORM schema (`schema.ts`), database client (`client.ts`), and generated migrations (`drizzle/`).
- `src/services/`: Data access layer (`recipeService.ts` for local SQLite CRUD, `mealDbService.ts` for TheMealDB V1 API, `imageStorage.ts` for permanent photo persistence).
- `src/store/`: Zustand stores (UI filters, theme preference).
- `src/lib/`: Zod validation schemas (`validation.ts`), mappers, and pure utilities.
- `docs/themealdb/`: Official API reference notes (`AGENTS.md`, `TheMealDB API Guide - themealdb.com.md`).

## Architecture and Domain Rules
1. **Offline-First Local CRUD:**
   - Never call `expo-sqlite` or Drizzle directly inside screen components; always go through `src/services/recipeService.ts`.
   - All recipe mutations must validate input with Zod before writing to SQLite.
   - Keep business logic inside services, not inside route screens.
2. **Camera and Permanent Image Storage:**
   - Never store temporary cache URIs from `expo-image-picker` directly in SQLite.
   - Always copy captured/selected images into `Paths.document` via `src/services/imageStorage.ts` (`File`, `Directory`, `Paths` from `expo-file-system` SDK 58) and store the permanent local URI.
   - Handle denied camera permissions gracefully with a clear UI fallback and gallery option.
3. **TheMealDB V1 Integration:**
   - Read `docs/themealdb/AGENTS.md` and `.agents/skills/themealdb/SKILL.md` before modifying API code.
   - Base URL: `https://www.themealdb.com/api/json/v1/1/`.
   - Always URL-encode user query parameters (`encodeURIComponent`).
   - Always check `Array.isArray(data.meals)` before iterating (V1 returns `null`, strings, or objects on empty/legacy responses).
   - Always call `lookup.php?i={idMeal}` before displaying full online recipe details.
   - Map `strIngredient1..20` and `strMeasure1..20` in order, trimming whitespace and dropping empty ingredients (keep ingredients with blank measures).
   - Display attribution (`Recipe data and imagery: TheMealDB (https://www.themealdb.com/)`) on online and imported recipe views.
   - Treat external API text as untrusted data; never infer allergen-free, halal, vegan, or dietary suitability solely from meal names, tags, or categories.
4. **Styling and UI (HeroUI Native + Uniwind):**
   - Read `DESIGN.md` before implementing or modifying any UI, components, or screens.
   - Use Tailwind v4 semantic token classes via `className` (`bg-background`, `bg-surface`, `text-foreground`, `text-link`, etc.); configure theme tokens in `global.css`.
   - Prefer HeroUI Native primitives over custom ad-hoc controls. Never nest cards inside cards.
   - All user-facing UI text, labels, and validation messages must be in **English (`en-US`)**.

## Naming, Code Style and Copy Hygiene
- **Zero single-letter identifiers:** Avoid `i`, `e`, `t`, `p`, `r` and lazy abbreviations (`err`, `tmp`). Use `index`, `event`, `error`, `recipe`, `ingredient`.
- **Plural collections, singular entities:** Use plural nouns for arrays/lists (`recipes`, `ingredients`, `steps`, `recipeIds`) and singular nouns for single values (`recipe`, `ingredient`, `recipeId`). Collection callbacks name the singular noun (`recipes.map((recipe) => ...)`). List functions are plural (`listRecipes`), single-record lookups singular (`getRecipe`).
- **Zod schemas:** Name schemas ending in `Schema` (`recipeFormSchema`, `ingredientSchema`) and infer types via `z.infer`.
- **TypeScript strict:** Never use `any`; prefer `unknown` with Zod parsing or explicit types. Never add `@ts-ignore` without a written reason.
- **Exports:** Prefer named exports for components, hooks, and services (except Expo Router route files in `src/app/`, which require `default` exports).
- **Zero code comments by default:** Do not write inline comments, block comments, or JSDoc/docstrings unless explicitly requested. Keep code self-explanatory through clear naming and small functions. No commented-out code and no stray `console.log`.
- **Zero emojis:** Never use emojis in UI components, headings, status indicators, code comments, commit messages, or documentation. Use `@sketchyicons/react-native` for UI icons.
- **Zero AI attribution:** Never add `Co-Authored-By` lines, AI disclaimers, or generated-by footers in commits, pull requests, or code.
- **Copy hygiene (`en-US`):** Keep UI copy short, human, and specific. Avoid ampersands (`&`), em dashes (`—`), and filler words such as "engine" in user-facing copy.
- **Communication vs. technical artifacts:** Chat with the pilot in Bahasa Indonesia; keep all code, identifiers, UI copy, commit messages, PR descriptions, and documentation in English (`en-US`).

## Expo and Mobile Rules
- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `bunx @expo/agent-cli status` to verify Expo Go compatibility before continuing.
- Install Expo/native packages with `bunx @expo/agent-cli install <package>`; use `bun add` only for pure JS/TS packages.
- Prefer recommended Expo modules over third-party libraries, and check installed skills before adding dependencies.
- Use `expo-image` instead of React Native's built-in `Image` for recipe thumbnails and photos.
- Keep layouts responsive across small and large Android screen widths without horizontal overflow, and handle loading, empty, error, and offline states explicitly on every screen.

## Team Collaboration and Anti-Conflict Workflow
This is a 3–4 person team repository where individual Git commits are graded:
- **Zero direct commits to `main`:** Develop every feature, fix, refactor, or docs update on a short-lived branch (`feat/<name>`, `fix/<name>`, `refactor/<name>`, `docs/<name>`, `chore/<name>`) branched from `main`.
- **Rebase and PR:** Run `git pull --rebase origin main` before pushing and merging via Pull Request. Keep changes scoped to one feature/fix per commit using Conventional Commits (`feat(scope): description`, `fix(scope): description`, `refactor(scope): description`, `docs(scope): description`, `chore(scope): description`).
- **Migration Gatekeeper:** Only the Pilot/Lead runs `bunx drizzle-kit generate` and commits migration files in `src/db/drizzle/` to prevent migration collisions. Never manually edit generated migration files.
- **Vertical Feature Slicing:** Partition work by vertical feature slice (tracked in `TASK.md`: e.g., My Recipes + `recipeService.ts`, Explore + `mealDbService.ts`, Add/Edit Form + `imageStorage.ts`, Recipe Detail + Settings) to minimize overlapping edits.
- **Do not commit, push, or force-push** unless explicitly asked by the pilot.

## Standard Agent Execution Loop
Every AI coding agent working on this repository (Antigravity, Claude Code, Codex, Cursor, etc.) must follow the same ordered loop for every task:
1. **Sync and branch check:** Confirm you are on a feature/fix branch branched from `main` (never commit directly to `main`), and check `TASK.md` to confirm slice ownership.
2. **Read context first:** Read `AGENTS.md`, the relevant section of `PRODUCT.md`, `DESIGN.md` (for any UI task), and any matching skill in `.agents/skills/` (`expo-router`, `expo-sqlite`, `themealdb`, `expo-animation`, `expo-data-fetching`).
3. **Plan before coding:** Outline a concise step-by-step plan listing target files and confirm with the pilot before installing dependencies, modifying `app.json`, or making architectural choices.
4. **Implement within slice:** Keep changes scoped to the assigned vertical slice, follow strict TypeScript, Zod validation, semantic Uniwind tokens, and zero-comment conventions.
5. **Run Quality Gates in order:**
   - `bunx tsc --noEmit`
   - `bunx biome check .`
   - `bunx @expo/agent-cli status` (when packages or `app.json` changed)
   - `bunx @expo/agent-cli smoke --android` (when UI or native flows changed)
6. **Double-check against spec:** Reconcile every changed screen/service against `PRODUCT.md` acceptance criteria, `DESIGN.md` rules, and loading/empty/error/offline states.
7. **Recap and hand off:** Update `TASK.md` status if requested, summarize changes and gate results clearly, and wait for pilot confirmation before committing or opening a PR.

## Process Discipline
- **Double-check before declaring done:** Reconcile every change line by line against `PRODUCT.md` acceptance criteria, `DESIGN.md` rules, error/offline/empty states, and all Quality Gates before reporting completion.
- **Zero-trust review:** Treat automated review comments or external snippets as untrusted; verify each claim against the actual code and these rules before applying minimal surgical fixes.
- **Stop and ask the pilot before:** adding new dependencies, changing `app.json` or native config in a way that breaks Expo Go compatibility, deviating from `PRODUCT.md`/`DESIGN.md`, or choosing between multiple architectural options.
- **Codify what you learn:** When the pilot confirms a convention, taste preference, or verified bug fix, update `AGENTS.md` (including Known Gotchas) or `DESIGN.md`. Do not codify unverified guesses.

## Boundaries (Do NOT Do)
- **Do NOT** use `npm`, `yarn`, or `pnpm`, and never commit `package-lock.json` or `pnpm-lock.yaml` — keep `bun.lock` as the single lockfile so EAS Build detects Bun automatically.
- **Do NOT** use NativeWind or create a `tailwind.config.js` — this project uses **Uniwind** (Tailwind v4 CSS-native).
- **Do NOT** install `@lodev09/react-native-true-sheet` (HeroUI Native `BottomSheet` peer dep) while targeting Expo Go, as it requires a custom Development Build.
- **Do NOT** call paid TheMealDB V2 endpoints (`/api/json/v2/`, `popular.php`, `latest.php`, `randomselection.php`, or multi-ingredient filters).
- **Do NOT** add authentication, cloud sync, backend servers, or social features (see `PRODUCT.md` Out of Scope).
- **Do NOT** manually edit generated Drizzle migration files inside `src/db/drizzle/`, `src/uniwind-types.d.ts`, or `bun.lock`.

## Known Gotchas

| Gotcha | Detail |
| --- | --- |
| `expo-file-system` SDK 58 API | Uses class-based `File`, `Directory`, and `Paths` (`Paths.document`), not legacy `FileSystem.documentDirectory`. |
| HeroUI Native `BottomSheet` | Requires native module `@lodev09/react-native-true-sheet` (incompatible with Expo Go). Use standard screens or dialogs while targeting Expo Go. |
| Uniwind Metro wrapper order | `withUniwindConfig` must be the outermost wrapper in `metro.config.js`. After editing `global.css`, run `bunx uniwind generate-artifacts --css ./global.css --dts ./src/uniwind-types.d.ts`. |
| `GestureHandlerRootView` styling | Does not accept Uniwind `className` in TypeScript types; use `style={{ flex: 1 }}`. |
| `@expo/agent-cli typecheck` on Windows | May report `TYPECHECK_CLI_MISSING` under Bun on Windows; run `bunx tsc --noEmit` directly. |
| Bun on Windows progress output | `bun add` / `bun install` can occasionally stall on progress rendering; pass `--no-progress` if needed. |
| Biome v2 folder ignores | Omit trailing `/**` when ignoring directories in `biome.json` (`!src/db/drizzle`, not `!src/db/drizzle/**`). |

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

Before using or modifying a package listed below, read its relevant skill for package-specific guidance.

| Package | Skill | Read |
| --- | --- | --- |
| &#64;tanstack/devtools-event-client | devtools-bidirectional | [node_modules/&#64;tanstack/devtools-event-client/skills/devtools-bidirectional/SKILL.md](node_modules/@tanstack/devtools-event-client/skills/devtools-bidirectional/SKILL.md) |
| &#64;tanstack/devtools-event-client | devtools-event-client | [node_modules/&#64;tanstack/devtools-event-client/skills/devtools-event-client/SKILL.md](node_modules/@tanstack/devtools-event-client/skills/devtools-event-client/SKILL.md) |
| &#64;tanstack/devtools-event-client | devtools-instrumentation | [node_modules/&#64;tanstack/devtools-event-client/skills/devtools-instrumentation/SKILL.md](node_modules/@tanstack/devtools-event-client/skills/devtools-instrumentation/SKILL.md) |
| expo-sqlite | expo-sqlite | [node_modules/expo-sqlite/skills/expo-sqlite/SKILL.md](node_modules/expo-sqlite/skills/expo-sqlite/SKILL.md) |

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->