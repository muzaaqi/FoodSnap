import {
  ArrowLeft,
  CircleAlert,
  Clock,
  Heart,
  WifiOff,
} from '@sketchyicons/react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { Image } from 'expo-image';
import { useNetworkState } from 'expo-network';
import { router, useLocalSearchParams } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { Button, SkeletonGroup } from 'heroui-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import recipePlaceholder from '@/assets/images/recipe-placeholder.png';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { TheMealDbAttribution } from '@/components/TheMealDbAttribution';
import { normalizeRecipeSteps } from '@/lib/recipeMappers';

import {
  buildMealDetailUrl,
  lookupMealById,
  MEALDB_QUERY_KEYS,
  type MealDetail,
  mapMealToRecipeInput,
} from '@/services/mealDbService';

import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  getRecipeByExternalId,
  RECIPE_QUERY_KEYS,
  toggleFavorite,
} from '@/services/recipeService';

const LOADING_ROWS = ['row-1', 'row-2', 'row-3'] as const;

export default function RecipeDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    idMeal?: string | string[];
    source?: string | string[];
  }>();

  const queryClient = useQueryClient();
  const networkState = useNetworkState();

  const isOffline =
    networkState.isConnected === false ||
    networkState.isInternetReachable === false;

  const getParam = (value?: string | string[]) =>
    Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

  const source = getParam(params.source);
  const id = getParam(params.id);
  const idMeal = getParam(params.idMeal);

  const isOnlinePreview = source === 'themealdb';

  const recipeIdentifier = isOnlinePreview ? idMeal || id : id;

  const parsedRecipeId = Number(recipeIdentifier);

  const recipeId =
    !isOnlinePreview &&
    Number.isSafeInteger(parsedRecipeId) &&
    parsedRecipeId > 0
      ? parsedRecipeId
      : null;

  const isInvalidIdentifier =
    recipeIdentifier.trim().length === 0 ||
    (!isOnlinePreview && recipeId === null);

  const [foregroundValue, mutedValue, dangerValue] = useCSSVariable([
    '--color-foreground',
    '--color-muted',
    '--color-danger',
  ]);

  const foregroundColor =
    typeof foregroundValue === 'string' ? foregroundValue : undefined;

  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;

  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;

  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(
    () => new Set(),
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [savedRecipeId, setSavedRecipeId] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const recipeRouteKey = `${source}:${recipeIdentifier}`;
  const previousRecipeRouteKey = useRef(recipeRouteKey);

  useEffect(() => {
    if (previousRecipeRouteKey.current === recipeRouteKey) {
      return;
    }

    previousRecipeRouteKey.current = recipeRouteKey;
    setCheckedIngredients(new Set());
    setActionError(null);
    setSavedMessage(null);
    setSavedRecipeId(null);
  }, [recipeRouteKey]);

  const getRequiredRecipeId = () => {
    if (recipeId === null) {
      throw new Error('Recipe ID is required');
    }

    return recipeId;
  };

  // Mengambil resep lokal dari SQLite
  const localRecipeQuery = useQuery({
    queryKey: RECIPE_QUERY_KEYS.detail(recipeId ?? 0),
    queryFn: () => getRecipe(getRequiredRecipeId()),
    enabled: !isOnlinePreview && recipeId !== null,
  });

  // Mengambil detail resep lengkap dari TheMealDB
  const onlineRecipeQuery = useQuery({
    queryKey: MEALDB_QUERY_KEYS.detail(recipeIdentifier),
    queryFn: ({ signal }) => lookupMealById(recipeIdentifier, { signal }),
    enabled:
      isOnlinePreview && recipeIdentifier.trim().length > 0 && !isOffline,
    retry: 1,
  });

  const localRecipe = localRecipeQuery.data ?? null;
  const onlineRecipe = onlineRecipeQuery.data ?? null;

  const recipeTitle = onlineRecipe?.title ?? localRecipe?.title ?? '';
  const recipeCategory = onlineRecipe?.category ?? localRecipe?.category ?? '';
  const recipeArea = onlineRecipe?.area ?? localRecipe?.area ?? null;

  const recipeImageUri =
    onlineRecipe?.imageUri ?? localRecipe?.imageUri ?? null;

  const ingredients =
    onlineRecipe?.ingredients ?? localRecipe?.ingredients ?? [];

  const steps = onlineRecipe?.steps ?? localRecipe?.steps ?? [];

  const sourceUrl = onlineRecipe?.sourceUrl ?? localRecipe?.sourceUrl ?? null;

  const youtubeUrl =
    onlineRecipe?.youtubeUrl ?? localRecipe?.youtubeUrl ?? null;

  const mealDbUrl = isOnlinePreview
    ? buildMealDetailUrl(recipeIdentifier)
    : localRecipe?.externalId
      ? buildMealDetailUrl(localRecipe.externalId)
      : null;

  const isTheMealDbRecipe =
    isOnlinePreview || localRecipe?.source === 'themealdb';

  const ingredientRows = ingredients.map((ingredient, index) => ({
    ingredient,
    key: `${ingredient.name}-${ingredient.measure}-${index}`,
  }));
  const stepRows = normalizeRecipeSteps(steps).map((step, index) => ({
    key: `${index}-${step}`,
    number: index + 1,
    step,
  }));

  // Mengubah status favorite
  const favoriteMutation = useMutation({
    mutationFn: () => toggleFavorite(getRequiredRecipeId()),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.all,
      });

      if (recipeId !== null) {
        await queryClient.invalidateQueries({
          queryKey: RECIPE_QUERY_KEYS.detail(recipeId),
        });
      }
    },

    onError: () => {
      setActionError('Could not update the favorite. Please try again.');
    },
  });

  // Menghapus resep
  const deleteMutation = useMutation({
    mutationFn: () => deleteRecipe(getRequiredRecipeId()),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.all,
      });

      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.count,
      });

      if (recipeId !== null) {
        queryClient.removeQueries({
          queryKey: RECIPE_QUERY_KEYS.detail(recipeId),
        });
      }

      setIsDeleteDialogOpen(false);
      router.replace('/(tabs)');
    },

    onError: () => {
      setIsDeleteDialogOpen(false);
      setActionError('Could not delete this recipe. Please try again.');
    },
  });

  // Menyimpan resep online ke SQLite
  const saveMutation = useMutation({
    mutationFn: async (meal: MealDetail) => {
      const existingRecipe = await getRecipeByExternalId(meal.idMeal);

      if (existingRecipe) {
        return {
          recipe: existingRecipe,
          wasAlreadySaved: true,
        };
      }

      const mappedRecipe = mapMealToRecipeInput(meal);
      const createdRecipe = await createRecipe(mappedRecipe);

      return {
        recipe: createdRecipe,
        wasAlreadySaved: false,
      };
    },

    onSuccess: async ({ recipe, wasAlreadySaved }) => {
      setSavedRecipeId(recipe.id);

      setSavedMessage(
        wasAlreadySaved
          ? 'This recipe is already saved to My Recipes.'
          : 'Recipe saved to My Recipes.',
      );

      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.all,
      });

      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.count,
      });

      await queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.detail(recipe.id),
      });
    },

    onError: () => {
      setActionError('Could not save this recipe. Please try again.');
    },
  });

  // Membuka tautan eksternal
  const openExternalLink = async (url: string) => {
    setActionError(null);

    try {
      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        throw new Error('Unsupported link protocol');
      }

      await openBrowserAsync(parsedUrl.toString());
    } catch {
      setActionError('Could not open this link. Please try again.');
    }
  };

  // Memuat ulang resep online
  const retryOnlineRecipe = () => {
    if (!isOffline) {
      void onlineRecipeQuery.refetch();
    }
  };

  // Tampilan loading
  const renderLoadingState = (
    <ScrollView contentContainerClassName="gap-4 pb-8">
      <SkeletonGroup isLoading variant="none" className="gap-4">
        <SkeletonGroup.Item className="aspect-[4/3] w-full bg-surface-secondary" />

        <View className="gap-3 px-4 pt-2">
          <SkeletonGroup.Item className="h-8 w-4/5 rounded-lg bg-surface-secondary" />
          <SkeletonGroup.Item className="h-6 w-2/5 rounded-full bg-surface-secondary" />

          {LOADING_ROWS.map((row) => (
            <SkeletonGroup.Item
              key={row}
              className="h-12 w-full rounded-xl bg-surface-secondary"
            />
          ))}
        </View>
      </SkeletonGroup>
    </ScrollView>
  );

  // Konten detail resep
  const renderRecipeContent = (
    <ScrollView contentContainerClassName="pb-8">
      {/* Foto resep */}
      <View className="aspect-[4/3] w-full bg-surface-secondary">
        <Image
          source={recipeImageUri ? { uri: recipeImageUri } : recipePlaceholder}
          placeholder={recipePlaceholder}
          contentFit="cover"
          transition={180}
          style={{ width: '100%', height: '100%' }}
        />
      </View>

      <View className="gap-6 px-4 pt-5">
        {/* Informasi offline */}
        {isOnlinePreview && isOffline && (
          <View
            accessibilityRole="alert"
            className="rounded-2xl bg-warning-soft px-4 py-3"
          >
            <Text className="font-sans-medium text-sm text-warning-soft-foreground">
              You are offline. Showing previously loaded recipe details.
            </Text>
          </View>
        )}

        {onlineRecipeQuery.isError && onlineRecipe && (
          <View
            accessibilityRole="alert"
            className="rounded-2xl bg-warning-soft px-4 py-3"
          >
            <Text className="font-sans-medium text-sm text-warning-soft-foreground">
              Could not refresh this preview. Showing the recipe already loaded.
            </Text>

            <Pressable
              onPress={retryOnlineRecipe}
              disabled={isOffline}
              className="mt-2"
            >
              <Text className="font-sans-bold text-sm text-warning-soft-foreground underline">
                Try Again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Pesan error */}
        {actionError && (
          <View
            accessibilityRole="alert"
            className="rounded-2xl bg-danger-soft px-4 py-3"
          >
            <Text className="font-sans-medium text-sm text-danger">
              {actionError}
            </Text>
          </View>
        )}

        {/* Informasi resep */}
        <View className="gap-3">
          <Text
            accessibilityRole="header"
            className="font-display text-2xl text-foreground"
          >
            {recipeTitle}
          </Text>

          <View className="flex-row flex-wrap items-center gap-2">
            {recipeCategory.length > 0 && (
              <View className="rounded-full bg-surface-secondary px-3 py-1.5">
                <Text className="font-sans-semibold text-sm text-foreground">
                  {recipeCategory}
                </Text>
              </View>
            )}

            {recipeArea && (
              <View className="rounded-full bg-surface-secondary px-3 py-1.5">
                <Text className="font-sans-medium text-sm text-muted">
                  {recipeArea}
                </Text>
              </View>
            )}

            {!isOnlinePreview && localRecipe && (
              <>
                <View className="flex-row items-center gap-1.5 rounded-full bg-surface-secondary px-3 py-1.5">
                  <Clock size={14} color={mutedColor} />
                  <Text className="font-sans-medium text-sm text-muted tabular-nums">
                    {localRecipe.cookingTime} min
                  </Text>
                </View>

                <View className="rounded-full bg-surface-secondary px-3 py-1.5">
                  <Text className="font-sans-medium text-sm text-muted tabular-nums">
                    {localRecipe.servings}{' '}
                    {localRecipe.servings === 1 ? 'serving' : 'servings'}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Ingredients */}
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="font-display-medium text-lg text-foreground">
              Ingredients
            </Text>

            <Text className="font-sans-medium text-sm text-muted tabular-nums">
              {ingredients.length}
            </Text>
          </View>

          {ingredients.length === 0 ? (
            <Text className="py-3 font-sans text-base text-muted">
              No ingredient details were provided.
            </Text>
          ) : (
            ingredientRows.map(({ ingredient, key }) => {
              const isChecked = checkedIngredients.has(key);

              return (
                <Pressable
                  key={key}
                  accessibilityRole="checkbox"
                  accessibilityLabel={
                    ingredient.measure
                      ? `${ingredient.measure} ${ingredient.name}`
                      : ingredient.name
                  }
                  accessibilityState={{ checked: isChecked }}
                  onPress={() => {
                    setCheckedIngredients((current) => {
                      const next = new Set(current);

                      if (next.has(key)) {
                        next.delete(key);
                      } else {
                        next.add(key);
                      }

                      return next;
                    });
                  }}
                  className="min-h-12 flex-row items-center gap-3 border-b border-separator py-3"
                >
                  <View
                    className={`h-5 w-5 rounded-full border ${
                      isChecked
                        ? 'border-accent bg-accent'
                        : 'border-muted bg-surface'
                    }`}
                  />

                  <Text
                    className={`flex-1 font-sans-medium text-base ${
                      isChecked ? 'text-muted line-through' : 'text-foreground'
                    }`}
                  >
                    {ingredient.measure
                      ? `${ingredient.measure} ${ingredient.name}`
                      : ingredient.name}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Cooking Steps: nomor saja di sebelah kiri */}
        <View className="gap-3">
          <Text className="font-display-medium text-lg text-foreground">
            Cooking Steps
          </Text>

          {stepRows.length === 0 ? (
            <Text className="py-3 font-sans text-base text-muted">
              Instructions are not available.
            </Text>
          ) : (
            <View className="gap-4">
              {stepRows.map((stepRow) => (
                <View key={stepRow.key} className="flex-row items-start gap-3">
                  <Text className="w-6 font-sans-bold text-base leading-7 text-foreground tabular-nums">
                    {stepRow.number}.
                  </Text>

                  <Text className="flex-1 font-sans text-base leading-7 text-foreground">
                    {stepRow.step}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Aksi resep online */}
        {isOnlinePreview ? (
          <View className="gap-3">
            {savedMessage && (
              <Text className="font-sans-semibold text-sm text-success">
                {savedMessage}
              </Text>
            )}

            <Button
              variant="primary"
              isDisabled={saveMutation.isPending || !onlineRecipe}
              onPress={() => {
                if (savedRecipeId !== null) {
                  router.replace({
                    pathname: '/recipe/[id]',
                    params: {
                      id: String(savedRecipeId),
                      source: 'local',
                    },
                  });
                  return;
                }

                if (onlineRecipe) {
                  setActionError(null);
                  saveMutation.mutate(onlineRecipe);
                }
              }}
              className="min-h-12 w-full rounded-2xl"
            >
              <Button.Label>
                {saveMutation.isPending
                  ? 'Saving...'
                  : savedRecipeId !== null
                    ? 'View Saved Recipe'
                    : 'Save to My Recipes'}
              </Button.Label>
            </Button>

            {mealDbUrl && (
              <Pressable
                onPress={() => void openExternalLink(mealDbUrl)}
                className="min-h-11 justify-center"
              >
                <Text className="font-sans-semibold text-sm text-link underline">
                  View recipe on TheMealDB
                </Text>
              </Pressable>
            )}

            {sourceUrl && (
              <Pressable
                onPress={() => void openExternalLink(sourceUrl)}
                className="min-h-11 justify-center"
              >
                <Text className="font-sans-semibold text-sm text-link underline">
                  Open recipe source
                </Text>
              </Pressable>
            )}

            {youtubeUrl && (
              <Pressable
                onPress={() => void openExternalLink(youtubeUrl)}
                className="min-h-11 justify-center"
              >
                <Text className="font-sans-semibold text-sm text-link underline">
                  Watch on YouTube
                </Text>
              </Pressable>
            )}

            <TheMealDbAttribution />
          </View>
        ) : (
          /* Aksi resep lokal */
          <View className="gap-3">
            <Pressable
              disabled={favoriteMutation.isPending || !localRecipe}
              onPress={() => {
                if (!localRecipe) return;

                setActionError(null);
                void impactAsync(ImpactFeedbackStyle.Light);
                favoriteMutation.mutate();
              }}
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface active:opacity-80"
            >
              <Heart
                size={18}
                color={localRecipe?.isFavorite ? dangerColor : mutedColor}
                fill={localRecipe?.isFavorite ? dangerColor : 'none'}
              />

              <Text className="font-sans-bold text-base text-foreground">
                {localRecipe?.isFavorite
                  ? 'Remove from Favorites'
                  : 'Add to Favorites'}
              </Text>
            </Pressable>

            <Button
              variant="secondary"
              onPress={() => {
                if (recipeId !== null) {
                  router.push({
                    pathname: '/recipe/form',
                    params: {
                      recipeId: String(recipeId),
                    },
                  });
                }
              }}
              className="min-h-12 w-full rounded-2xl"
            >
              <Button.Label>Edit Recipe</Button.Label>
            </Button>

            <Button
              variant="danger-soft"
              onPress={() => setIsDeleteDialogOpen(true)}
              className="min-h-12 w-full rounded-2xl"
            >
              <Button.Label>Delete Recipe</Button.Label>
            </Button>

            {isTheMealDbRecipe && (
              <>
                {mealDbUrl && (
                  <Pressable
                    onPress={() => void openExternalLink(mealDbUrl)}
                    className="min-h-11 justify-center"
                  >
                    <Text className="font-sans-semibold text-sm text-link underline">
                      View recipe on TheMealDB
                    </Text>
                  </Pressable>
                )}

                {sourceUrl && (
                  <Pressable
                    onPress={() => void openExternalLink(sourceUrl)}
                    className="min-h-11 justify-center"
                  >
                    <Text className="font-sans-semibold text-sm text-link underline">
                      Open recipe source
                    </Text>
                  </Pressable>
                )}

                {youtubeUrl && (
                  <Pressable
                    onPress={() => void openExternalLink(youtubeUrl)}
                    className="min-h-11 justify-center"
                  >
                    <Text className="font-sans-semibold text-sm text-link underline">
                      Watch on YouTube
                    </Text>
                  </Pressable>
                )}

                <TheMealDbAttribution />
              </>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        {/* Header */}
        <View className="flex-row items-center gap-3 border-b border-border px-4 py-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface active:opacity-80"
          >
            <ArrowLeft size={20} color={foregroundColor} />
          </Pressable>

          <Text
            accessibilityRole="header"
            className="flex-1 font-display text-xl text-foreground"
          >
            Recipe Detail
          </Text>
        </View>

        <View className="flex-1">
          {isInvalidIdentifier ? (
            <EmptyState
              icon={<CircleAlert size={40} color={dangerColor} />}
              title="Recipe not found"
              description="This recipe link does not include a valid recipe ID."
              primaryAction={{
                label: 'Go Back',
                onPress: () => router.back(),
              }}
            />
          ) : isOnlinePreview ? (
            onlineRecipe ? (
              renderRecipeContent
            ) : isOffline ? (
              <EmptyState
                icon={<WifiOff size={40} color={mutedColor} />}
                title="You are offline"
                description="Connect to the internet to load this online recipe. Your saved recipes are still available in My Recipes."
                primaryAction={{
                  label: 'Try Again',
                  onPress: retryOnlineRecipe,
                }}
                secondaryAction={{
                  label: 'Go to My Recipes',
                  onPress: () => router.replace('/(tabs)'),
                }}
              />
            ) : onlineRecipeQuery.isLoading || onlineRecipeQuery.isFetching ? (
              renderLoadingState
            ) : onlineRecipeQuery.isError ? (
              <EmptyState
                icon={<CircleAlert size={40} color={dangerColor} />}
                title="Could not load this recipe"
                description="Check your internet connection, then try again."
                primaryAction={{
                  label: 'Try Again',
                  onPress: retryOnlineRecipe,
                }}
                secondaryAction={{
                  label: 'Go to My Recipes',
                  onPress: () => router.replace('/(tabs)'),
                }}
              />
            ) : (
              <EmptyState
                icon={<CircleAlert size={40} color={mutedColor} />}
                title="Recipe not found"
                description="TheMealDB could not find a full recipe for this ID."
                primaryAction={{
                  label: 'Go Back',
                  onPress: () => router.back(),
                }}
              />
            )
          ) : localRecipeQuery.isLoading ? (
            renderLoadingState
          ) : localRecipeQuery.isError ? (
            <EmptyState
              icon={<CircleAlert size={40} color={dangerColor} />}
              title="Could not load this recipe"
              description="Your saved recipe could not be loaded. Please try again."
              primaryAction={{
                label: 'Try Again',
                onPress: () => void localRecipeQuery.refetch(),
              }}
              secondaryAction={{
                label: 'Go to My Recipes',
                onPress: () => router.replace('/(tabs)'),
              }}
            />
          ) : localRecipe ? (
            renderRecipeContent
          ) : (
            <EmptyState
              icon={<CircleAlert size={40} color={mutedColor} />}
              title="Recipe not found"
              description="This recipe may have been deleted."
              primaryAction={{
                label: 'Go to My Recipes',
                onPress: () => router.replace('/(tabs)'),
              }}
            />
          )}
        </View>

        {/* Konfirmasi penghapusan */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete recipe?"
          description="This recipe and its saved photo will be permanently deleted."
          confirmLabel="Delete Recipe"
          isDestructive
          isLoading={deleteMutation.isPending}
          onConfirm={() => {
            setActionError(null);
            deleteMutation.mutate();
          }}
          onClose={() => setIsDeleteDialogOpen(false)}
        />
      </SafeAreaView>
    </View>
  );
}
