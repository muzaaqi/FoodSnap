export type ImagePickResult =
  | { status: 'granted'; uri: string }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'cancelled' };

export const MAX_RECIPE_IMAGE_WIDTH = 1400;
export const RECIPE_IMAGE_QUALITY = 0.8;

export function isRemoteImageUri(uri: string | null | undefined): boolean {
  if (typeof uri !== 'string') {
    return false;
  }
  return /^https?:\/\//i.test(uri.trim());
}

export function isPermanentLocalImageUri(
  uri: string | null | undefined,
  documentRootUri: string,
): boolean {
  if (typeof uri !== 'string' || documentRootUri.length === 0) {
    return false;
  }
  return uri.startsWith(documentRootUri);
}

export function shouldResizeImage(
  width: number | null | undefined,
  maxWidth = MAX_RECIPE_IMAGE_WIDTH,
): boolean {
  return (
    typeof width === 'number' && Number.isFinite(width) && width > maxWidth
  );
}

export function buildRecipeImageFilename(
  extension = '.jpg',
  timestamp = Date.now(),
  suffix = Math.random().toString(36).slice(2, 8),
): string {
  const cleaned = extension.trim().toLowerCase().replace(/^\.+/, '');
  const normalizedExtension = cleaned.length > 0 ? `.${cleaned}` : '.jpg';
  return `recipe-${timestamp}-${suffix}${normalizedExtension}`;
}
