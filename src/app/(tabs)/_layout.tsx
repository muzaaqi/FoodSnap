import { BookOpen, Compass, Settings } from '@sketchyicons/react-native';
import { Tabs } from 'expo-router';
import { useCSSVariable } from 'uniwind';

export default function TabsLayout() {
  const [surfaceValue, borderValue, accentValue, mutedValue] = useCSSVariable([
    '--color-surface',
    '--color-border',
    '--color-accent',
    '--color-muted',
  ]);

  const surfaceColor =
    typeof surfaceValue === 'string' ? surfaceValue : undefined;
  const borderColor = typeof borderValue === 'string' ? borderValue : undefined;
  const accentColor = typeof accentValue === 'string' ? accentValue : undefined;
  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accentColor,
        tabBarInactiveTintColor: mutedColor,
        tabBarStyle: {
          backgroundColor: surfaceColor,
          borderTopColor: borderColor,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontFamily: 'Nunito_600SemiBold',
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'My Recipes',
          tabBarIcon: ({ color }) => <BookOpen size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => <Compass size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <Settings size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
