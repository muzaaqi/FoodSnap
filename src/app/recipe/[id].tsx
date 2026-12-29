import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RecipeDetailScreen() {
  const params = useLocalSearchParams<{
    id: string;
    source?: 'local' | 'themealdb';
  }>();

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-1 px-4 pt-4">
          <Text
            accessibilityRole="header"
            className="font-display text-2xl text-foreground"
          >
            Recipe Detail
          </Text>
          <Text className="mt-1 font-sans text-sm text-muted">
            ID: {params.id ?? 'unknown'} ({params.source ?? 'local'})
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
