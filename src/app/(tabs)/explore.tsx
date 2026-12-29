import {
  CircleAlert,
  Search,
  Shuffle,
  WifiOff,
} from '@sketchyicons/react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { useNetworkState } from 'expo-network';
import { router } from 'expo-router';
import { SearchField, SkeletonGroup } from 'heroui-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { CategoryChips } from '@/components/CategoryChips';
import { EmptyState } from '@/components/EmptyState';
import { RecipeCard } from '@/components/RecipeCard';
import { TheMealDbAttribution } from '@/components/TheMealDbAttribution';
import {
  buildMealThumbUrl,
  filterMealsByCategory,
  getRandomMeal,
  listExploreMeals,
  listMealCategories,
  MEALDB_QUERY_KEYS,
  type MealSummary,
  searchMealsByName,
} from '@/services/mealDbService';

const DEFAULT_CATEGORY = 'All';
const SEARCH_DEBOUNCE_MS = 350;
const SKELETON_ROWS = ['row-1', 'row-2', 'row-3'] as const;
const CATEGORY_SKELETON_KEYS = ['cat-1', 'cat-2', 'cat-3', 'cat-4'] as const;

type ExploreGridItem =
  | { kind: 'meal'; key: string; meal: MealSummary }
  | { kind: 'spacer'; key: string };

export default function ExploreScreen() {
  const networkState = useNetworkState();
  const isOffline =
    networkState.isConnected === false ||
    networkState.isInternetReachable === false;

  const [searchText, setSearchText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(DEFAULT_CATEGORY);

  const [foregroundValue, dangerValue, mutedValue] = useCSSVariable([
    '--color-foreground',
    '--color-danger',
    '--color-muted',
  ]);
  const [warningSoftForegroundValue] = useCSSVariable([
    '--color-warning-soft-foreground',
  ]);
  const foregroundColor =
    typeof foregroundValue === 'string' ? foregroundValue : undefined;
  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;
  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;
  const warningColor =
    typeof warningSoftForegroundValue === 'string'
      ? warningSoftForegroundValue
      : undefined;

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedQuery(searchText.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timerId);
    };
  }, [searchText]);

  const categoriesQuery = useQuery({
    queryKey: MEALDB_QUERY_KEYS.categories,
    queryFn: ({ signal }) => listMealCategories({ signal }),
    enabled: !isOffline,
    staleTime: 60 * 60 * 1000,
  });

  const categoryNames = useMemo(() => {
    const remoteNames =
      categoriesQuery.data?.map((category) => category.name) ?? [];
    return [DEFAULT_CATEGORY, ...remoteNames];
  }, [categoriesQuery.data]);

  const isSearching = debouncedQuery.length > 0;
  const isShowingAll = !isSearching && selectedCategory === DEFAULT_CATEGORY;

  const mealsQuery = useQuery({
    queryKey: isSearching
      ? MEALDB_QUERY_KEYS.search(debouncedQuery)
      : isShowingAll
        ? MEALDB_QUERY_KEYS.all
        : MEALDB_QUERY_KEYS.category(selectedCategory),
    queryFn: ({ signal }) =>
      isSearching
        ? searchMealsByName(debouncedQuery, { signal })
        : isShowingAll
          ? listExploreMeals({ signal })
          : filterMealsByCategory(selectedCategory, { signal }),
    enabled: !isOffline,
  });

  const randomMealMutation = useMutation({
    mutationFn: () => getRandomMeal(),
    onSuccess: (meal) => {
      if (meal) {
        router.push({
          pathname: '/recipe/[id]',
          params: { id: meal.idMeal, source: 'themealdb' },
        });
      }
    },
  });

  const handleSelectCategory = (category: string) => {
    setSelectedCategory(category);
    setSearchText('');
    setDebouncedQuery('');
  };

  const handleSurpriseMe = () => {
    if (isOffline || randomMealMutation.isPending) {
      return;
    }
    void impactAsync(ImpactFeedbackStyle.Light);
    randomMealMutation.mutate();
  };

  const handleClearSearch = () => {
    setSearchText('');
    setDebouncedQuery('');
  };

  const meals = mealsQuery.data ?? [];

  const gridItems = useMemo<ExploreGridItem[]>(() => {
    const mapped: ExploreGridItem[] = meals.map((meal) => ({
      kind: 'meal',
      key: meal.idMeal,
      meal,
    }));
    if (mapped.length % 2 === 1) {
      mapped.push({ kind: 'spacer', key: '__grid-spacer__' });
    }
    return mapped;
  }, [meals]);

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-row items-center justify-between gap-3 px-4 pt-4 pb-4">
          <View className="flex-1 gap-0.5">
            <Text
              accessibilityRole="header"
              className="font-display text-2xl text-foreground"
            >
              Explore
            </Text>
            <Text className="font-sans text-sm text-muted">
              Discover meals from TheMealDB
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Surprise me with a random meal"
            accessibilityState={{
              disabled: isOffline || randomMealMutation.isPending,
              busy: randomMealMutation.isPending,
            }}
            disabled={isOffline || randomMealMutation.isPending}
            onPress={handleSurpriseMe}
            className={`min-h-11 flex-row items-center gap-1.5 rounded-full px-4 active:opacity-80 ${
              isOffline || randomMealMutation.isPending
                ? 'bg-default opacity-60'
                : 'border border-border bg-surface'
            }`}
          >
            <Shuffle
              size={16}
              color={
                isOffline || randomMealMutation.isPending
                  ? mutedColor
                  : foregroundColor
              }
            />
            <Text
              className={`font-sans-bold text-sm ${
                isOffline || randomMealMutation.isPending
                  ? 'text-muted'
                  : 'text-foreground'
              }`}
            >
              {randomMealMutation.isPending ? 'Loading...' : 'Surprise Me'}
            </Text>
          </Pressable>
        </View>

        {randomMealMutation.isError && !isOffline && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="mx-4 mb-4 rounded-2xl bg-warning-soft px-4 py-3"
          >
            <Text className="font-sans-medium text-xs text-warning-soft-foreground">
              Could not load a random meal. Please try again.
            </Text>
          </View>
        )}

        <View className="px-4 pb-4">
          <SearchField
            value={searchText}
            onChange={setSearchText}
            isDisabled={isOffline}
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search online meals..." />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </View>

        {!isOffline && (
          <View className="pb-4">
            {categoriesQuery.isLoading ? (
              <SkeletonGroup
                isLoading
                variant="none"
                className="flex-row gap-2 px-4"
              >
                <SkeletonGroup.Item className="h-11 w-16 rounded-full bg-surface-secondary" />
                {CATEGORY_SKELETON_KEYS.map((skeletonKey) => (
                  <SkeletonGroup.Item
                    key={skeletonKey}
                    className="h-11 w-24 rounded-full bg-surface-secondary"
                  />
                ))}
              </SkeletonGroup>
            ) : (
              <CategoryChips
                categories={categoryNames}
                selectedCategory={isSearching ? '' : selectedCategory}
                onSelectCategory={handleSelectCategory}
              />
            )}
          </View>
        )}

        {isOffline ? (
          <View className="flex-1 justify-between pb-4">
            <EmptyState
              icon={<WifiOff size={44} color={warningColor} />}
              title="You are offline"
              description="Online discovery is paused. Your saved recipes are still available in My Recipes."
              primaryAction={{
                label: 'Go to My Recipes',
                onPress: () => router.push('/(tabs)'),
              }}
              secondaryAction={{
                label: 'Try Again',
                onPress: () => {
                  void categoriesQuery.refetch();
                  void mealsQuery.refetch();
                },
              }}
            />

            <View className="px-4">
              <TheMealDbAttribution />
            </View>
          </View>
        ) : mealsQuery.isLoading ? (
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
        ) : mealsQuery.isError ? (
          <View className="flex-1 justify-between pb-4">
            <EmptyState
              icon={<CircleAlert size={40} color={dangerColor} />}
              title="Could not load online recipes"
              description="Check your internet connection or browse your saved recipes offline."
              primaryAction={{
                label: 'Try Again',
                onPress: () => {
                  void mealsQuery.refetch();
                },
              }}
              secondaryAction={{
                label: 'Go to My Recipes',
                onPress: () => router.push('/(tabs)'),
              }}
            />
            <View className="px-4">
              <TheMealDbAttribution />
            </View>
          </View>
        ) : meals.length === 0 ? (
          <View className="flex-1 justify-between pb-4">
            <EmptyState
              icon={<Search size={40} color={mutedColor} />}
              title="No meals found"
              description="Try a different dish name or pick another category."
              primaryAction={
                isSearching
                  ? { label: 'Clear Search', onPress: handleClearSearch }
                  : undefined
              }
            />
            <View className="px-4">
              <TheMealDbAttribution />
            </View>
          </View>
        ) : (
          <FlatList
            data={gridItems}
            numColumns={2}
            keyExtractor={(item) => item.key}
            columnWrapperClassName="gap-3"
            contentContainerClassName="gap-3 px-4 pt-1 pb-6"
            refreshing={mealsQuery.isRefetching}
            onRefresh={() => {
              void mealsQuery.refetch();
            }}
            renderItem={({ item }) =>
              item.kind === 'spacer' ? (
                <View className="flex-1" />
              ) : (
                <RecipeCard
                  variant="grid"
                  title={item.meal.title}
                  category={
                    isSearching || isShowingAll
                      ? (item.meal.category ?? '')
                      : ''
                  }
                  area={isSearching || isShowingAll ? item.meal.area : null}
                  imageUri={buildMealThumbUrl(item.meal.imageUri, 'medium')}
                  onPress={() =>
                    router.push({
                      pathname: '/recipe/[id]',
                      params: { id: item.meal.idMeal, source: 'themealdb' },
                    })
                  }
                />
              )
            }
            ListFooterComponent={
              <View className="pt-2">
                <TheMealDbAttribution />
              </View>
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}
