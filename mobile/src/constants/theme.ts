export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  accentLight: string;
  teal: string;
  tealLight: string;
  background: string;
  surface: string;
  surfaceSubtle: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successBg: string;
  successBorder: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  warning: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  cardShadow: string;
}

export const Colors: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    primary: '#8B5CF6', // Soft Medical Purple
    primaryLight: '#F3E8FF',
    primaryDark: '#6D28D9',
    accent: '#EC4899', // Soft Medical Pink/Rose
    accentLight: '#FCE7F3',
    teal: '#0D9488', // PCOS Medical Teal
    tealLight: '#CCFBF1',
    background: '#FAF7FC', // Soft warm lavender-tinted background
    surface: '#FFFFFF',
    surfaceSubtle: '#F6F2FA',
    border: '#EBE2F4',
    borderStrong: '#D6C7E6',
    text: '#1E1B2E',
    textSecondary: '#625D73',
    textMuted: '#958EA6',
    success: '#059669', // Emerald Green (No PCOS)
    successBg: '#D1FAE5',
    successBorder: '#6EE7B7',
    danger: '#E11D48', // Rose Red (PCOS Detected)
    dangerBg: '#FFE4E6',
    dangerBorder: '#FDA4AF',
    warning: '#D97706', // Yellow / Amber for Demo Mode
    warningBg: '#FEF3C7',
    warningBorder: '#FCD34D',
    warningText: '#92400E',
    cardShadow: 'rgba(139, 92, 246, 0.08)',
  },
  dark: {
    primary: '#A78BFA',
    primaryLight: '#2E2248',
    primaryDark: '#C4B5FD',
    accent: '#F472B6',
    accentLight: '#461F36',
    teal: '#2DD4BF',
    tealLight: '#133937',
    background: '#0F0C1B', // Deep dark violet
    surface: '#1A162B',
    surfaceSubtle: '#221D38',
    border: '#2F274A',
    borderStrong: '#443A66',
    text: '#F9FAFB',
    textSecondary: '#A59FB5',
    textMuted: '#6E6782',
    success: '#34D399',
    successBg: '#064E3B',
    successBorder: '#059669',
    danger: '#FB7185',
    dangerBg: '#4C1D24',
    dangerBorder: '#E11D48',
    warning: '#FBBF24',
    warningBg: '#452A08',
    warningBorder: '#B45309',
    warningText: '#FDE68A',
    cardShadow: 'rgba(0, 0, 0, 0.4)',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
} as const;

export const MinTouchTarget = 48;
export const MaxContentWidth = 640;
