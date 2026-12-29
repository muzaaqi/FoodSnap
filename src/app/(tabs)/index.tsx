import { CircleAlert, Plus, Search, Soup } from '@sketchyicons/react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { SearchField, SkeletonGroup } from 'heroui-native';
import { useCallback, useMemo } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { CategoryChips } from '@/components/CategoryChips';
import { EmptyState } from '@/components/EmptyState';
import { RecipeCard } from '@/components/RecipeCard';
import { filterRecipes, type Recipe } from '@/lib/recipeMappers';
import { RECIPE_CATEGORIES } from '@/lib/validation';
import {
  listRecipes,
  RECIPE_QUERY_KEYS,
  toggleFavorite,
} from '@/services/recipeService';
import { useAppStore } from '@/store/useAppStore';

const SKELETON_ROWS = ['row-1', 'row-2', 'row-3'] as const;

type RecipeGridItem =
  | { kind: 'recipe'; key: string; recipe: Recipe }
  | { kind: 'spacer'; key: string };

export default function MyRecipesScreen() {
  const queryClient = useQueryClient();
  const searchQuery = useAppStore((state) => state.searchQuery);
  const selectedCategory = useAppStore((state) => state.selectedCategory);
  const setSearchQuery = useAppStore((state) => state.setSearchQuery);
  const setSelectedCategory = useAppStore((state) => state.setSelectedCategory);

  const [accentForegroundValue, dangerValue, mutedValue] = useCSSVariable([
    '--color-accent-foreground',
    '--color-danger',
    '--color-muted',
  ]);
  const accentForegroundColor =
    typeof accentForegroundValue === 'string'
      ? accentForegroundValue
      : undefined;
  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;
  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;

  const {
    data: allRecipes = [],
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: RECIPE_QUERY_KEYS.all,
    queryFn: () => listRecipes(),
  });

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const favoriteMutation = useMutation({
    mutationFn: (recipeId: number) => toggleFavorite(recipeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECIPE_QUERY_KEYS.all });
    },
  });

  const filterCategories = useMemo(() => {
    const categories: string[] = ['All', 'Favorites', ...RECIPE_CATEGORIES];
    const seen = new Set(categories);
    for (const recipe of allRecipes) {
      const trimmed = recipe.category.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        categories.push(trimmed);
      }
    }
    return categories;
  }, [allRecipes]);

  const filteredRecipes = useMemo(
    () =>
      filterRecipes(allRecipes, {
        query: searchQuery,
        category: selectedCategory,
      }),
    [allRecipes, searchQuery, selectedCategory],
  );

  const gridItems = useMemo<RecipeGridItem[]>(() => {
    const mapped: RecipeGridItem[] = filteredRecipes.map((recipe) => ({
      kind: 'recipe',
      key: String(recipe.id),
      recipe,
    }));
    if (mapped.length % 2 === 1) {
      mapped.push({ kind: 'spacer', key: '__grid-spacer__' });
    }
    return mapped;
  }, [filteredRecipes]);

  const handleToggleFavorite = (recipeId: number) => {
    void impactAsync(ImpactFeedbackStyle.Light);
    favoriteMutation.mutate(recipeId);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-row items-center justify-between px-4 pt-4 pb-4">
          <View className="gap-0.5">
            <Text
              accessibilityRole="header"
              className="font-display text-2xl text-foreground"
            >
              My Recipes
            </Text>
            <Text className="font-sans text-sm text-muted tabular-nums">
              {allRecipes.length}{' '}
              {allRecipes.length === 1 ? 'recipe' : 'recipes'} saved
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add recipe"
            onPress={() => router.push('/recipe/form')}
            className="min-h-11 min-w-11 items-center justify-center rounded-full bg-accent active:opacity-80"
          >
            <Plus size={20} color={accentForegroundColor} />
          </Pressable>
        </View>

        <View className="px-4 pb-4">
          <SearchField value={searchQuery} onChange={setSearchQuery}>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search recipes or ingredients..." />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </View>

        <View className="pb-4">
          <CategoryChips
            categories={filterCategories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        </View>

        {isLoading ? (
          <View className="flex-1 gap-3 px-4 pt-1">
            {SKELETON_ROWS.map((rowKey) => (
              <View key={rowKey} className="flex-row gap-3">
                {['left', 'right'].map((slot) => (
                  <SkeletonGroup
                    key={`${rowKey}-${slot}`}
                    isLoading
                    variant="none"
                    className="flex-1 overflow-hidden rounded-2xl border border-border bg-surface"
                  >
                    <SkeletonGroup.Item className="aspect-square w-full bg-surface-secondary" />
                    <View className="gap-1.5 p-3">
                      <SkeletonGroup.Item className="h-4 w-4/5 rounded-lg bg-surface-secondary" />
                      <SkeletonGroup.Item className="h-4 w-1/2 rounded-full bg-surface-secondary" />
                    </View>
                  </SkeletonGroup>
                ))}
              </View>
            ))}
          </View>
        ) : isError ? (
          <EmptyState
            icon={<CircleAlert size={40} color={dangerColor} />}
            title="Could not load recipes"
            description="Something went wrong while reading your local recipes."
            primaryAction={{
              label: 'Try Again',
              onPress: () => {
                void refetch();
              },
            }}
          />
        ) : allRecipes.length === 0 ? (
          <EmptyState
            icon={<Soup size={44} color={mutedColor} />}
            title="No recipes yet"
            description="Save your favorite home dishes or discover meals online."
            primaryAction={{
              label: 'Add Recipe',
              onPress: () => router.push('/recipe/form'),
            }}
            secondaryAction={{
              label: 'Explore Online',
              onPress: () => router.push('/(tabs)/explore'),
            }}
          />
        ) : filteredRecipes.length === 0 ? (
          <EmptyState
            icon={<Search size={40} color={mutedColor} />}
            title="No matching recipes"
            description="Try a different keyword or clear your active filters."
            primaryAction={{
              label: 'Clear Filters',
              onPress: handleClearFilters,
            }}
          />
        ) : (
          <FlatList
            data={gridItems}
            numColumns={2}
            keyExtractor={(item) => item.key}
            columnWrapperClassName="gap-3"
            contentContainerClassName="gap-3 px-4 pt-1 pb-6"
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            renderItem={({ item }) =>
              item.kind === 'spacer' ? (
                <View className="flex-1" />
              ) : (
                <RecipeCard
                  variant="grid"
                  title={item.recipe.title}
                  category={item.recipe.category}
                  imageUri={item.recipe.imageUri}
                  cookingTime={item.recipe.cookingTime}
                  isFavorite={item.recipe.isFavorite}
                  onPress={() =>
                    router.push({
                      pathname: '/recipe/[id]',
                      params: { id: String(item.recipe.id), source: 'local' },
                    })
                  }
                  onToggleFavorite={() => handleToggleFavorite(item.recipe.id)}
                />
              )
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}
