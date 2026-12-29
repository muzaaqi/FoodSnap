import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';

type AppState = {
  themePreference: ThemePreference;
  searchQuery: string;
  selectedCategory: string;
  setThemePreference: (theme: ThemePreference) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string) => void;
};

export const useAppStore = create<AppState>((set) => ({
  themePreference: 'system',
  searchQuery: '',
  selectedCategory: 'All',
  setThemePreference: (themePreference) => set({ themePreference }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
}));
