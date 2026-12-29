import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  requestMediaLibraryPermissionsAsync,
} from 'expo-image-picker';
import {
  buildRecipeImageFilename,
  type ImagePickResult,
  isPermanentLocalImageUri,
  isRemoteImageUri,
  MAX_RECIPE_IMAGE_WIDTH,
  RECIPE_IMAGE_QUALITY,
  shouldResizeImage,
} from '@/lib/imageHelpers';

export type { ImagePickResult };

const RECIPE_IMAGES_FOLDER = 'recipe-images';

export function getRecipeImagesDirectory(): Directory {
  const directory = new Directory(Paths.document, RECIPE_IMAGES_FOLDER);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

export async function prepareImageForStorage(
  sourceUri: string,
  width?: number | null,
): Promise<string> {
  try {
    const context = ImageManipulator.manipulate(sourceUri);
    if (shouldResizeImage(width, MAX_RECIPE_IMAGE_WIDTH)) {
      context.resize({ width: MAX_RECIPE_IMAGE_WIDTH });
    }
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress: RECIPE_IMAGE_QUALITY,
      format: SaveFormat.JPEG,
    });
    rendered.release();
    context.release();
    return saved.uri;
  } catch {
    return sourceUri;
  }
}

export async function saveImagePermanently(
  sourceUri: string,
  width?: number | null,
): Promise<string> {
  if (
    isRemoteImageUri(sourceUri) ||
    isPermanentLocalImageUri(sourceUri, Paths.document.uri)
  ) {
    return sourceUri;
  }

  const directory = getRecipeImagesDirectory();
  const preparedUri = await prepareImageForStorage(sourceUri, width);
  const sourceFile = new File(preparedUri);
  const filename = buildRecipeImageFilename(sourceFile.extension);
  const destinationFile = new File(directory, filename);

  await sourceFile.copy(destinationFile);

  if (preparedUri !== sourceUri) {
    try {
      if (sourceFile.exists) {
        sourceFile.delete();
      }
    } catch {
      return destinationFile.uri;
    }
  }

  return destinationFile.uri;
}

export function deleteStoredImage(uri: string | null | undefined): void {
  if (!isPermanentLocalImageUri(uri, Paths.document.uri) || !uri) {
    return;
  }

  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    return;
  }
}

export async function captureRecipePhoto(): Promise<ImagePickResult> {
  const permission = await requestCameraPermissionsAsync();
  if (!permission.granted) {
    return {
      status: 'denied',
      canAskAgain: permission.canAskAgain,
    };
  }

  const result = await launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: RECIPE_IMAGE_QUALITY,
  });

  const asset = result.assets?.[0];
  if (result.canceled || !asset?.uri) {
    return { status: 'cancelled' };
  }

  const permanentUri = await saveImagePermanently(asset.uri, asset.width);
  return { status: 'granted', uri: permanentUri };
}

export async function pickRecipePhotoFromGallery(): Promise<ImagePickResult> {
  const permission = await requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return {
      status: 'denied',
      canAskAgain: permission.canAskAgain,
    };
  }

  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: RECIPE_IMAGE_QUALITY,
  });

  const asset = result.assets?.[0];
  if (result.canceled || !asset?.uri) {
    return { status: 'cancelled' };
  }

  const permanentUri = await saveImagePermanently(asset.uri, asset.width);
  return { status: 'granted', uri: permanentUri };
}
