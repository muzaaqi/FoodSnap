# Phase 1 Slice 3: Camera, Gallery and Permanent Image Storage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the complete camera capture, gallery picker, SDK 58 image compression/resizing, and permanent document-storage service (`src/services/imageStorage.ts`) with pure unit-tested helpers (`src/lib/imageHelpers.ts`) so Slice 3 (`Add / Edit Recipe`) can attach, replace, and remove dish photos reliably across app restarts.

**Architecture:** Pure URI, filename, and resize-threshold logic lives in `src/lib/imageHelpers.ts` (unit-tested directly with `bun test`). `src/services/imageStorage.ts` uses Expo SDK 58's modern class-based `expo-file-system` (`File`, `Directory`, `Paths.document`), `expo-image-picker` (`requestCameraPermissionsAsync`, `requestMediaLibraryPermissionsAsync`, `launchCameraAsync`, `launchImageLibraryAsync`), and the non-deprecated `expo-image-manipulator` context API (`ImageManipulator.manipulate(uri)` + `SaveFormat.JPEG`).

**Tech Stack:** Expo SDK 58, TypeScript (strict), `expo-file-system` (`File`, `Directory`, `Paths`), `expo-image-picker`, `expo-image-manipulator` (`ImageManipulator`, `SaveFormat`), `bun test`, Biome.

**Spec:** `TASK.md` (Phase 1 Slice 3), `PRODUCT.md` (Section 4.4 & Section 6), `AGENTS.md` (Architecture Rule 2 & Known Gotchas).

## Global Constraints

- Develop on a dedicated branch `feat/recipe-form-camera` branched from `main` (zero direct commits to `main`).
- Never store temporary cache URIs from `expo-image-picker` directly in SQLite; always copy into `Paths.document` via `src/services/imageStorage.ts`.
- Use Expo SDK 58 APIs only: `File`, `Directory`, `Paths` from `'expo-file-system'` (never legacy `FileSystem.documentDirectory`), and `ImageManipulator.manipulate(uri)` from `'expo-image-manipulator'` (never deprecated `manipulateAsync`).
- Return a structured discriminated union `ImagePickResult` (`'granted' | 'denied' | 'cancelled'`) so UI screens handle denied camera/gallery permissions calmly without crashing.
- Zero `any`, zero code comments, zero emojis, zero single-letter identifiers or lazy abbreviations (`err`, `tmp`).
- Every task must pass `bun test src` and `bun run check` (`tsc --noEmit` + `biome check .`) before committing.

## Review Focus

1. **Re-saving an already-permanent local photo or remote TheMealDB URL during Edit Recipe:** When editing a recipe whose `imageUri` is already inside `Paths.document` or is an `https://` TheMealDB URL, `saveImagePermanently` must return it as-is instead of attempting to copy a remote URL with `new File(...)` and crashing. (Pinned in Task 1 & Task 2.)
2. **Upscaling small gallery images:** Resizing blindly to `1400px` would bloat small photos; `shouldResizeImage(width, 1400)` ensures `.resize({ width: 1400 })` is applied only when `width > 1400`. (Pinned in Task 1 & Task 2.)
3. **Denied camera permission with `canAskAgain: false`:** Returning `{ status: 'denied', canAskAgain: permission.canAskAgain }` lets the form screen show a calm fallback notice + gallery button (and optionally guide the user to Settings). (Pinned in Task 2.)
4. **Deleting a missing or external image URI:** `deleteStoredImage` must be a safe no-op for `null`, `undefined`, remote `https://` URLs, or already-deleted files inside `Paths.document`. (Pinned in Task 1 & Task 2.)
5. **Cleanup of intermediate manipulated cache file:** When `ImageManipulator` writes a compressed JPEG to cache before copying to `Paths.document`, deleting the temporary manipulated file prevents cache bloat while never deleting the user's original source photo if manipulation failed and fell back. (Pinned in Task 2.)

---

## File Structure

- **Create:** `src/lib/imageHelpers.ts` — Pure `ImagePickResult` type, `isPermanentLocalImageUri`, `isRemoteImageUri`, `buildRecipeImageFilename`, and `shouldResizeImage`.
- **Create:** `src/lib/imageHelpers.test.ts` — Bun unit tests pinning all pure helper edge cases.
- **Modify:** `src/services/imageStorage.ts` — Implement `captureRecipePhoto`, `pickRecipePhotoFromGallery`, `prepareImageForStorage`, idempotent `saveImagePermanently`, and hardened `deleteStoredImage`.
- **Modify:** `TASK.md` — Check off all 4 Phase 1 Slice 3 items and set Slice 3 status to `In Progress`.

---

### Task 1: Pure Image Storage Helpers (TDD)

**Files:**
- Create: `src/lib/imageHelpers.ts`
- Test: `src/lib/imageHelpers.test.ts`

**Interfaces:**
- Consumes: none (pure TypeScript).
- Produces:
  - `export type ImagePickResult = { status: 'granted'; uri: string } | { status: 'denied'; canAskAgain: boolean } | { status: 'cancelled' }`
  - `export const MAX_RECIPE_IMAGE_WIDTH = 1400`
  - `export const RECIPE_IMAGE_QUALITY = 0.8`
  - `export function isRemoteImageUri(uri: string | null | undefined): boolean`
  - `export function isPermanentLocalImageUri(uri: string | null | undefined, documentRootUri: string): boolean`
  - `export function shouldResizeImage(width: number | null | undefined, maxWidth?: number): boolean`
  - `export function buildRecipeImageFilename(extension?: string, timestamp?: number, suffix?: string): string`

- [ ] **Step 1: Create feature branch `feat/recipe-form-camera` from `main`**

Run: `git checkout -b feat/recipe-form-camera`
Expected: Switched to a new branch `'feat/recipe-form-camera'`

- [ ] **Step 2: Write failing unit tests in `src/lib/imageHelpers.test.ts`**

```ts
import { describe, expect, test } from 'bun:test';
import {
  buildRecipeImageFilename,
  isPermanentLocalImageUri,
  isRemoteImageUri,
  shouldResizeImage,
} from './imageHelpers';

describe('imageHelpers', () => {
  test('isRemoteImageUri detects http and https URLs only', () => {
    expect(isRemoteImageUri('https://www.themealdb.com/images/meal.jpg')).toBe(
      true,
    );
    expect(isRemoteImageUri('http://example.com/photo.jpg')).toBe(true);
    expect(isRemoteImageUri('file:///data/user/0/app/files/a.jpg')).toBe(false);
    expect(isRemoteImageUri(null)).toBe(false);
  });

  test('isPermanentLocalImageUri matches only URIs inside documentRootUri', () => {
    const root = 'file:///data/user/0/com.group8.foodsnap/files/';
    expect(
      isPermanentLocalImageUri(`${root}recipe-images/recipe-1.jpg`, root),
    ).toBe(true);
    expect(
      isPermanentLocalImageUri(
        'file:///data/user/0/com.group8.foodsnap/cache/photo.jpg',
        root,
      ),
    ).toBe(false);
    expect(isPermanentLocalImageUri('https://example.com/a.jpg', root)).toBe(
      false,
    );
    expect(isPermanentLocalImageUri(undefined, root)).toBe(false);
  });

  test('shouldResizeImage only resizes images wider than maxWidth', () => {
    expect(shouldResizeImage(3024, 1400)).toBe(true);
    expect(shouldResizeImage(1400, 1400)).toBe(false);
    expect(shouldResizeImage(800, 1400)).toBe(false);
    expect(shouldResizeImage(null, 1400)).toBe(false);
  });

  test('buildRecipeImageFilename normalizes extension and produces clean name', () => {
    expect(buildRecipeImageFilename('.PNG', 1700000000000, 'abc123')).toBe(
      'recipe-1700000000000-abc123.png',
    );
    expect(buildRecipeImageFilename('webp', 1700000000000, 'xyz999')).toBe(
      'recipe-1700000000000-xyz999.webp',
    );
    expect(buildRecipeImageFilename('', 1700000000000, 'def456')).toBe(
      'recipe-1700000000000-def456.jpg',
    );
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `bun test src/lib/imageHelpers.test.ts`
Expected: FAIL (`Cannot find module './imageHelpers'`)

- [ ] **Step 4: Implement `src/lib/imageHelpers.ts`**

Implement all exported constants, types, and pure helper functions cleanly.

- [ ] **Step 5: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 6: Commit Task 1**

```bash
git add src/lib/imageHelpers.ts src/lib/imageHelpers.test.ts
git commit -m "feat(images): add pure image URI, resize, and filename helpers with unit tests"
```

---

### Task 2: Camera, Gallery, Compression and Permanent Storage (`src/services/imageStorage.ts`)

**Files:**
- Modify: `src/services/imageStorage.ts`

**Interfaces:**
- Consumes: `Directory`, `File`, `Paths` from `'expo-file-system'`, `ImageManipulator`, `SaveFormat` from `'expo-image-manipulator'`, `launchCameraAsync`, `launchImageLibraryAsync`, `requestCameraPermissionsAsync`, `requestMediaLibraryPermissionsAsync` from `'expo-image-picker'`, helpers & `ImagePickResult` from `'@/lib/imageHelpers'`.
- Produces:
  - `export type { ImagePickResult }`
  - `export function getRecipeImagesDirectory(): Directory`
  - `export async function prepareImageForStorage(sourceUri: string, width?: number | null): Promise<string>`
  - `export async function saveImagePermanently(sourceUri: string, width?: number | null): Promise<string>`
  - `export function deleteStoredImage(uri: string | null | undefined): void`
  - `export async function captureRecipePhoto(): Promise<ImagePickResult>`
  - `export async function pickRecipePhotoFromGallery(): Promise<ImagePickResult>`

- [ ] **Step 1: Implement `src/services/imageStorage.ts`**

- `prepareImageForStorage(sourceUri, width)`: creates `const context = ImageManipulator.manipulate(sourceUri)`; if `shouldResizeImage(width, MAX_RECIPE_IMAGE_WIDTH)`, calls `context.resize({ width: MAX_RECIPE_IMAGE_WIDTH })`; calls `const rendered = await context.renderAsync()`, `const saved = await rendered.saveAsync({ compress: RECIPE_IMAGE_QUALITY, format: SaveFormat.JPEG })`; releases native refs if available and returns `saved.uri`. Wrap in `try/catch` falling back to `sourceUri` if manipulation fails.
- `saveImagePermanently(sourceUri, width)`: if `isRemoteImageUri(sourceUri)` or `isPermanentLocalImageUri(sourceUri, Paths.document.uri)`, return `sourceUri` directly. Otherwise call `preparedUri = await prepareImageForStorage(sourceUri, width)`, copy `new File(preparedUri)` into `new File(getRecipeImagesDirectory(), buildRecipeImageFilename(sourceFile.extension))`, clean up `preparedUri` if `preparedUri !== sourceUri`, and return `destinationFile.uri`.
- `deleteStoredImage(uri)`: return early if `!isPermanentLocalImageUri(uri, Paths.document.uri)`; check `file.exists` inside `try/catch` and call `file.delete()`.
- `captureRecipePhoto()`: call `requestCameraPermissionsAsync()`; if `!permission.granted`, return `{ status: 'denied', canAskAgain: permission.canAskAgain }`; call `launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: RECIPE_IMAGE_QUALITY })`; if `result.canceled || !result.assets?.[0]?.uri`, return `{ status: 'cancelled' }`; persist via `saveImagePermanently(asset.uri, asset.width)` and return `{ status: 'granted', uri }`.
- `pickRecipePhotoFromGallery()`: call `requestMediaLibraryPermissionsAsync()`; if `!permission.granted`, return `{ status: 'denied', canAskAgain: permission.canAskAgain }`; call `launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: RECIPE_IMAGE_QUALITY })`; if `result.canceled || !result.assets?.[0]?.uri`, return `{ status: 'cancelled' }`; persist via `saveImagePermanently(asset.uri, asset.width)` and return `{ status: 'granted', uri }`.

- [ ] **Step 2: Run tests and Quality Gates**

Run: `bun test src && bun run check`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0.

- [ ] **Step 3: Commit Task 2**

```bash
git add src/services/imageStorage.ts
git commit -m "feat(images): implement camera, gallery, SDK 58 compression, and permanent storage"
```

---

### Task 3: Update `TASK.md` and Final Verification

**Files:**
- Modify: `TASK.md`

**Interfaces:**
- Consumes: Completed Tasks 1–2.
- Produces: Updated `TASK.md` with all 4 Phase 1 Slice 3 checkboxes ticked and Slice 3 status set to `In Progress`.

- [ ] **Step 1: Tick Phase 1 Slice 3 checkboxes in `TASK.md` and set Slice 3 status to `In Progress`**

Update `### Slice 3 — Camera, Gallery and Permanent Image Storage (src/services/imageStorage.ts)` in `TASK.md`.

- [ ] **Step 2: Run full verification suite**

Run: `bun test src && bun run check && bun run status`
Expected: All tests PASS, `tsc --noEmit` exits 0, `biome check .` exits 0, `bun run status` reports `expo go compatible`.

- [ ] **Step 3: Commit Task 3**

```bash
git add TASK.md
git commit -m "docs(task): mark Phase 1 Slice 3 (image storage) complete"
```
