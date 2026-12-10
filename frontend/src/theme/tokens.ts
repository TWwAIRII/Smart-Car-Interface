import { TextStyle } from 'react-native';

/**
 * Centralny system designu SmartCarInterface (Dark Green Automotive Theme)
 * Deep Forest & Emerald Green — jedyne źródło prawdy dla kolorów, odstępów i wymiarów.
 */
export const colors = {
  // Podstawowa paleta (Specyfikacja sekcja 2.1)
  bgPrimary: '#07110D',
  bgSecondary: '#0D1D16',
  bgElevated: '#142A20',
  borderSubtle: '#1E3D2F',
  borderAccent: '#2E6F51',
  accentPrimary: '#10B981',
  accentGlow: 'rgba(16, 185, 129, 0.18)',
  accentSoft: '#34D399',
  textPrimary: '#ECFDF5',
  textSecondary: '#86A898',
  textMuted: '#4E6E5F',
  statusWarning: '#F59E0B',
  statusDanger: '#EF4444',
  statusInfo: '#38BDF8',
  webastoWarm: '#F97316',

  // Semantyczne odcienie pomocnicze i poświaty (bez surowych HEX w komponentach)
  bgHeaderGradientTop: 'rgba(16, 185, 129, 0.10)',
  bgCardPressed: '#193528',
  bgInput: '#0A1812',
  textOnAccent: '#04130C',
  textOnDanger: '#FFF5F5',
  statusWarningGlow: 'rgba(245, 158, 11, 0.16)',
  statusWarningBorder: 'rgba(245, 158, 11, 0.42)',
  statusDangerGlow: 'rgba(239, 68, 68, 0.16)',
  statusDangerBorder: 'rgba(239, 68, 68, 0.42)',
  statusInfoGlow: 'rgba(56, 189, 248, 0.16)',
  statusInfoBorder: 'rgba(56, 189, 248, 0.40)',
  webastoWarmGlow: 'rgba(249, 115, 22, 0.18)',
  webastoWarmBorder: 'rgba(249, 115, 22, 0.48)',
  overlayBackdrop: 'rgba(4, 10, 8, 0.80)',
  hudBackdrop: 'rgba(7, 17, 13, 0.76)',
  shadowDark: '#000000',
  transparent: 'transparent',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  control: 14, // Przyciski i pola tekstowe: 14px
  card: 20,    // Karty główne: 20px
  navDock: 24, // Dolny pasek nawigacji: 24px
  pill: 999,   // Pigułki statusu (Badges): 999px
} as const;

export const touchTargets = {
  min: 48,           // Minimalna strefa dotyku 48x48 px
  primaryAction: 56, // Główne akcje sterowania pojazdem: 56px
  quickAction: 72,   // Pasek szybkich akcji w Kokpicie: 72px
} as const;

export const layout = {
  mobileMaxWidth: 480,
  desktopMaxWidth: 960,
  desktopBreakpoint: 768,
  bottomNavReserve: 108,
} as const;

export const typography = {
  tabularNums: {
    fontVariant: ['tabular-nums'],
  } as Pick<TextStyle, 'fontVariant'>,
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 26,
    hero: 42,
    dial: 36,
  },
  weights: {
    regular: '400' as TextStyle['fontWeight'],
    medium: '500' as TextStyle['fontWeight'],
    semibold: '600' as TextStyle['fontWeight'],
    bold: '700' as TextStyle['fontWeight'],
    heavy: '800' as TextStyle['fontWeight'],
  },
} as const;

export const tokens = {
  colors,
  spacing,
  radii,
  touchTargets,
  layout,
  typography,
} as const;

export type ThemeTokens = typeof tokens;
