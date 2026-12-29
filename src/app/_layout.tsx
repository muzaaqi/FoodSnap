import '../../global.css';

import {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useUniwind } from 'uniwind';
import { db } from '@/db/client';
import migrations from '@/db/drizzle/migrations';
import { queryClient } from '@/lib/queryClient';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const { success: migrationsReady, error: migrationError } = useMigrations(
    db,
    migrations,
  );
  const { theme } = useUniwind();

  const isFontsDone = fontsLoaded || Boolean(fontError);
  const isMigrationsDone = migrationsReady || Boolean(migrationError);

  useEffect(() => {
    if (isFontsDone && isMigrationsDone) {
      void SplashScreen.hideAsync();
    }
  }, [isFontsDone, isMigrationsDone]);

  if (!isFontsDone || !isMigrationsDone) {
    return null;
  }

  if (migrationError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="font-display text-xl text-foreground">
          Database setup failed
        </Text>
        <Text className="mt-2 text-center font-sans text-sm text-muted">
          {migrationError.message}
        </Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <HeroUINativeProvider>
          <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="recipe/[id]" />
            <Stack.Screen name="recipe/form" />
          </Stack>
        </HeroUINativeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
