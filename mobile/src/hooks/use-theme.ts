import { Colors, ThemeColors } from '@/constants/theme';

// User requested light-only UI — always return the light palette regardless of system preference
export function useTheme(): ThemeColors {
  return Colors.light;
}

export function useThemeMode(): 'light' | 'dark' {
  return 'light';
}
