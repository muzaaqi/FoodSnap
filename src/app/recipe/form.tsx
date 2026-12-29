import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RecipeFormScreen() {
  const params = useLocalSearchParams<{ recipeId?: string }>();
  const isEditing = Boolean(params.recipeId);

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-1 px-4 pt-4">
          <Text className="font-display text-2xl text-foreground">
            {isEditing ? 'Edit Recipe' : 'Add Recipe'}
          </Text>
          <Text className="mt-1 font-sans text-sm text-muted">
            Capture a dish photo and fill in recipe details.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
