import Storage from 'expo-sqlite/kv-store';
import { Uniwind } from 'uniwind';
import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

const VALID_THEME_PREFERENCES: readonly ThemePreference[] = [
  'system',
  'light',
  'dark',
];

export function parseThemePreference(value: unknown): ThemePreference {
  if (
    typeof value === 'string' &&
    VALID_THEME_PREFERENCES.includes(value as ThemePreference)
  ) {
    return value as ThemePreference;
  }
  return 'system';
}

export function applyThemePreference(themePreference: ThemePreference): void {
  Uniwind.setTheme(themePreference);
}

const kvStateStorage: StateStorage = {
  getItem: (name: string) => Storage.getItemSync(name),
  setItem: (name: string, value: string) => {
    Storage.setItemSync(name, value);
  },
  removeItem: (name: string) => {
    Storage.removeItemSync(name);
  },
};

type AppState = {
  themePreference: ThemePreference;
  searchQuery: string;
  selectedCategory: string;
  setThemePreference: (themePreference: ThemePreference) => void;
  setSearchQuery: (searchQuery: string) => void;
  setSelectedCategory: (selectedCategory: string) => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      searchQuery: '',
      selectedCategory: 'All',
      setThemePreference: (incomingTheme) => {
        const nextTheme = parseThemePreference(incomingTheme);
        applyThemePreference(nextTheme);
        set({ themePreference: nextTheme });
      },
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
    }),
    {
      name: 'foodsnap-app-preferences',
      storage: createJSONStorage(() => kvStateStorage),
      partialize: (state) => ({ themePreference: state.themePreference }),
      onRehydrateStorage: () => (state) => {
        applyThemePreference(parseThemePreference(state?.themePreference));
      },
    },
  ),
);
