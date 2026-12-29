import { Pressable, ScrollView, Text } from 'react-native';

export type CategoryChipsProps = {
  categories: readonly string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
};

export function CategoryChips({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 px-4"
    >
      {categories.map((category) => {
        const isSelected = category === selectedCategory;
        return (
          <Pressable
            key={category}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelectCategory(category)}
            className={`min-h-11 justify-center rounded-full px-4 active:opacity-80 ${
              isSelected
                ? 'bg-accent'
                : 'border border-border bg-surface-secondary'
            }`}
          >
            <Text
              className={`text-sm ${
                isSelected
                  ? 'font-sans-bold text-accent-foreground'
                  : 'font-sans-semibold text-foreground'
              }`}
            >
              {category}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
