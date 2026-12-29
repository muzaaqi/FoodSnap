import { Directory, File, Paths } from 'expo-file-system';

const RECIPE_IMAGES_FOLDER = 'recipe-images';

export function getRecipeImagesDirectory(): Directory {
  const directory = new Directory(Paths.document, RECIPE_IMAGES_FOLDER);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

export async function saveImagePermanently(tempUri: string): Promise<string> {
  const directory = getRecipeImagesDirectory();
  const sourceFile = new File(tempUri);
  const rawExtension = sourceFile.extension.toLowerCase();
  const extension = rawExtension.length > 0 ? rawExtension : '.jpg';
  const filename = `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`;
  const destinationFile = new File(directory, filename);
  await sourceFile.copy(destinationFile);
  return destinationFile.uri;
}

export function deleteStoredImage(uri: string | null | undefined): void {
  if (!uri?.startsWith(Paths.document.uri)) {
    return;
  }
  const file = new File(uri);
  if (file.exists) {
    file.delete();
  }
}
