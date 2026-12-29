import { Clock, Heart } from '@sketchyicons/react-native';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import recipePlaceholder from '@/assets/images/recipe-placeholder.png';

export type RecipeCardVariant = 'list' | 'grid';

export type RecipeCardProps = {
  title: string;
  category: string;
  imageUri?: string | null;
  cookingTime?: number | null;
  source?: 'local' | 'themealdb';
  area?: string | null;
  isFavorite?: boolean;
  variant?: RecipeCardVariant;
  onPress: () => void;
  onToggleFavorite?: () => void;
};

export function RecipeCard({
  title,
  category,
  imageUri,
  cookingTime,
  source,
  area,
  isFavorite = false,
  variant = 'list',
  onPress,
  onToggleFavorite,
}: RecipeCardProps) {
  const [dangerValue, mutedValue] = useCSSVariable([
    '--color-danger',
    '--color-muted',
  ]);
  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;
  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;

  if (variant === 'grid') {
    const hasMetadata =
      Boolean(category) || Boolean(area) || typeof cookingTime === 'number';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open recipe ${title}`}
        onPress={onPress}
        className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface active:opacity-80"
      >
        <View className="relative aspect-square w-full bg-surface-secondary">
          <Image
            source={imageUri ? { uri: imageUri } : recipePlaceholder}
            placeholder={recipePlaceholder}
            contentFit="cover"
            transition={180}
            style={{ width: '100%', height: '100%' }}
          />
          {onToggleFavorite && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isFavorite ? 'Remove from favorites' : 'Add to favorites'
              }
              accessibilityState={{ selected: isFavorite }}
              onPress={(event) => {
                event.stopPropagation();
                onToggleFavorite();
              }}
              className="absolute top-2 right-2 min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface active:opacity-80"
            >
              <Heart
                size={18}
                color={isFavorite ? dangerColor : mutedColor}
                fill={isFavorite ? dangerColor : 'none'}
              />
            </Pressable>
          )}
        </View>

        <View className="min-w-0 flex-1 justify-between gap-1.5 p-3">
          <Text
            numberOfLines={2}
            className="font-display-medium text-sm leading-5 text-foreground"
          >
            {title}
          </Text>

          {hasMetadata && (
            <View className="min-w-0 flex-row flex-wrap items-center gap-1.5">
              {Boolean(category) && (
                <View className="max-w-full self-start rounded-full bg-surface-secondary px-2 py-0.5">
                  <Text
                    numberOfLines={1}
                    className="font-sans-semibold text-xs text-foreground"
                  >
                    {category}
                  </Text>
                </View>
              )}
              {typeof cookingTime === 'number' && (
                <View className="flex-row items-center gap-1">
                  <Clock size={12} color={mutedColor} />
                  <Text className="font-sans-medium text-xs text-muted tabular-nums">
                    {cookingTime} min
                  </Text>
                </View>
              )}
              {Boolean(area) && (
                <Text
                  numberOfLines={1}
                  className="shrink font-sans-medium text-xs text-muted"
                >
                  {area}
                </Text>
              )}
            </View>
          )}
        </View>
      </Pressable>
    );
  }

  const secondaryBadge = source === 'themealdb' ? 'TheMealDB' : area || null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open recipe ${title}`}
      onPress={onPress}
      className="overflow-hidden rounded-2xl border border-border bg-surface active:opacity-80"
    >
      <View className="relative h-44 w-full bg-surface-secondary">
        <Image
          source={imageUri ? { uri: imageUri } : recipePlaceholder}
          placeholder={recipePlaceholder}
          contentFit="cover"
          transition={180}
          style={{ width: '100%', height: '100%' }}
        />
        {onToggleFavorite && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite ? 'Remove from favorites' : 'Add to favorites'
            }
            accessibilityState={{ selected: isFavorite }}
            onPress={(event) => {
              event.stopPropagation();
              onToggleFavorite();
            }}
            className="absolute top-2.5 right-2.5 min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface active:opacity-80"
          >
            <Heart
              size={20}
              color={isFavorite ? dangerColor : mutedColor}
              fill={isFavorite ? dangerColor : 'none'}
            />
          </Pressable>
        )}
      </View>

      <View className="gap-2 p-4">
        <Text
          numberOfLines={2}
          className="font-display-medium text-lg text-foreground"
        >
          {title}
        </Text>

        <View className="flex-row flex-wrap items-center gap-2">
          <View className="rounded-full bg-surface-secondary px-2.5 py-1">
            <Text className="font-sans-semibold text-xs text-foreground">
              {category}
            </Text>
          </View>

          {secondaryBadge && (
            <View className="rounded-full bg-surface-secondary px-2.5 py-1">
              <Text className="font-sans-medium text-xs text-muted">
                {secondaryBadge}
              </Text>
            </View>
          )}

          {typeof cookingTime === 'number' && (
            <View className="flex-row items-center gap-1">
              <Clock size={14} color={mutedColor} />
              <Text className="font-sans-medium text-xs text-muted tabular-nums">
                {cookingTime} min
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}
