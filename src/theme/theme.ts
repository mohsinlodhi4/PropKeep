import { DarkTheme as NavigationDark, DefaultTheme as NavigationLight, type Theme as NavigationTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

/** Brand palette. Status colours are shared by rent and maintenance badges. */
const brand = {
  primaryLight: '#1F4E79',
  primaryDark: '#9CC4F2',
  secondaryLight: '#2E7D6B',
  secondaryDark: '#7FD3BE',
};

export type AppTheme = MD3Theme & {
  colors: MD3Theme['colors'] & {
    success: string;
    onSuccess: string;
    warning: string;
    onWarning: string;
  };
};

export const lightTheme: AppTheme = {
  ...MD3LightTheme,
  roundness: 3,
  colors: {
    ...MD3LightTheme.colors,
    primary: brand.primaryLight,
    secondary: brand.secondaryLight,
    background: '#F7F9FC',
    surface: '#FFFFFF',
    success: '#2E7D32',
    onSuccess: '#FFFFFF',
    warning: '#B26A00',
    onWarning: '#FFFFFF',
  },
};

export const darkTheme: AppTheme = {
  ...MD3DarkTheme,
  roundness: 3,
  colors: {
    ...MD3DarkTheme.colors,
    primary: brand.primaryDark,
    secondary: brand.secondaryDark,
    background: '#0F1418',
    surface: '#161C22',
    success: '#81C784',
    onSuccess: '#0B2E0F',
    warning: '#FFB74D',
    onWarning: '#3A2200',
  },
};

// Paper's adaptNavigationTheme does not match expo-router's theme types in SDK 58, so map colours directly.
function toNavigationTheme(base: NavigationTheme, paper: AppTheme): NavigationTheme {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: paper.colors.primary,
      background: paper.colors.background,
      card: paper.colors.surface,
      text: paper.colors.onSurface,
      border: paper.colors.outlineVariant,
      notification: paper.colors.error,
    },
  };
}

export const navigationLightTheme: NavigationTheme = toNavigationTheme(NavigationLight, lightTheme);
export const navigationDarkTheme: NavigationTheme = toNavigationTheme(NavigationDark, darkTheme);

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;
