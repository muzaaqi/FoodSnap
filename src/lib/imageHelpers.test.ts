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
