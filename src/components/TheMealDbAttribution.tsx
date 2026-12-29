import { ExternalLink } from '@sketchyicons/react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { THEMEALDB_ATTRIBUTION } from '@/services/mealDbService';

const THEMEALDB_WEBSITE_URL = 'https://www.themealdb.com/';

export function TheMealDbAttribution() {
  const linkValue = useCSSVariable('--color-link');
  const linkColor = typeof linkValue === 'string' ? linkValue : undefined;

  return (
    <View className="gap-1 rounded-2xl bg-surface-secondary px-4 py-3">
      <Text className="font-sans text-xs text-muted">
        {THEMEALDB_ATTRIBUTION}
      </Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Open TheMealDB website"
        onPress={() => {
          void openBrowserAsync(THEMEALDB_WEBSITE_URL);
        }}
        className="min-h-11 flex-row items-center gap-1.5 self-start active:opacity-80"
      >
        <Text className="font-sans-semibold text-xs text-link underline">
          {THEMEALDB_WEBSITE_URL}
        </Text>
        <ExternalLink size={14} color={linkColor} />
      </Pressable>
    </View>
  );
}
