import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-1 px-4 pt-4">
          <Text
            accessibilityRole="header"
            className="font-display text-2xl text-foreground"
          >
            Settings
          </Text>
          <Text className="mt-1 font-sans text-sm text-muted">
            Appearance, local storage, and app details.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
