import { Text, View } from 'react-native';

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <Text className="font-display text-3xl text-foreground">FoodSnap</Text>
      <Text className="mt-2 text-center font-sans text-base text-muted">
        Offline-first personal recipe book setup is ready.
      </Text>
    </View>
  );
}
