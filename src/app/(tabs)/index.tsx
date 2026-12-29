import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MyRecipesScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <Text className="font-display text-2xl text-foreground">My Recipes</Text>
      <Text className="mt-1 font-sans text-sm text-muted">
        Your offline personal recipe collection.
      </Text>
    </SafeAreaView>
  );
}
