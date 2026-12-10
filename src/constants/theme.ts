import { useUniwind } from 'uniwind';

export interface DesignTokens {
  canvas: string;
  canvasPure: string;
  card: string;
  cardOutlined: string;
  elevated: string;
  well: string;
  scrim: string;
  borderSubtle: string;
  borderStrong: string;
  borderHandle: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  onAccent: string;
  onAccentMuted: string;
  onDanger: string;
  accent: string;
  accentPressed: string;
  accentInk: string;
  accentStroke: string;
  accentTint: string;
  accentDim: string;
  danger: string;
  dangerTint: string;
  success: string;
  successTint: string;
  info: string;
  warning: string;
  badgeOrange: string;
  badgePurple: string;
  chartInactive: string;
  floating: string;
  floatingBorder: string;
  isDark: boolean;
}

export const DARK_TOKENS: DesignTokens = {
  canvas: '#000000',
  canvasPure: '#000000',
  card: '#141414',
  cardOutlined: '#0A0A0A',
  elevated: '#1F1F1F',
  well: '#1F1F1F',
  scrim: 'rgba(0, 0, 0, 0.65)',
  borderSubtle: '#212121',
  borderStrong: '#2E2E2E',
  borderHandle: '#474747',
  ink: '#FFFFFF',
  inkSecondary: '#A1A1A1',
  inkMuted: '#6B6B6B',
  onAccent: '#000000',
  onAccentMuted: 'rgba(0, 0, 0, 0.68)',
  onDanger: '#FFFFFF',
  accent: '#C7FF00',
  accentPressed: '#B2E600',
  accentInk: '#C7FF00',
  accentStroke: '#C7FF00',
  accentTint: 'rgba(199, 255, 0, 0.14)',
  accentDim: '#5B7500',
  danger: '#FF5555',
  dangerTint: 'rgba(255, 85, 85, 0.15)',
  success: '#85E13A',
  successTint: 'rgba(133, 225, 58, 0.15)',
  info: '#38BDF8',
  warning: '#F59E0B',
  badgeOrange: '#FFA755',
  badgePurple: '#C084FC',
  chartInactive: '#383838',
  floating: 'rgba(20, 20, 20, 0.92)',
  floatingBorder: 'rgba(255, 255, 255, 0.08)',
  isDark: true,
};

export const LIGHT_TOKENS: DesignTokens = {
  canvas: '#F5F5F7',
  canvasPure: '#FFFFFF',
  card: '#FFFFFF',
  cardOutlined: '#FFFFFF',
  elevated: '#FFFFFF',
  well: '#F0F0F3',
  scrim: 'rgba(9, 9, 11, 0.40)',
  borderSubtle: '#E5E5EA',
  borderStrong: '#D1D1D6',
  borderHandle: '#C7C7CC',
  ink: '#09090B',
  inkSecondary: '#52525B',
  inkMuted: '#71717A',
  onAccent: '#09090B',
  onAccentMuted: 'rgba(9, 9, 11, 0.70)',
  onDanger: '#FFFFFF',
  accent: '#C7FF00',
  accentPressed: '#B5EB00',
  accentInk: '#4F6D00',
  accentStroke: '#658A00',
  accentTint: 'rgba(199, 255, 0, 0.24)',
  accentDim: '#A3BF3B',
  danger: '#DC2626',
  dangerTint: 'rgba(220, 38, 38, 0.12)',
  success: '#16A34A',
  successTint: 'rgba(22, 163, 74, 0.12)',
  info: '#0284C7',
  warning: '#D97706',
  badgeOrange: '#EA580C',
  badgePurple: '#9333EA',
  chartInactive: '#D4D4D8',
  floating: 'rgba(255, 255, 255, 0.94)',
  floatingBorder: 'rgba(9, 9, 11, 0.08)',
  isDark: false,
};

/**
 * Provides theme-reactive JS design tokens for SVG charts, LinearGradients,
 * BottomSheet styles, and Lucide icon colors while keeping className styling in Uniwind.
 */
export function useDesignTokens(): DesignTokens {
  const { theme } = useUniwind();
  return theme === 'light' ? LIGHT_TOKENS : DARK_TOKENS;
}

export const CATEGORY_META = {
  social: { label: 'Social', badgeKey: 'badgeOrange' as const },
  productivity: { label: 'Productivity', badgeKey: 'info' as const },
  gaming: { label: 'Gaming', badgeKey: 'badgePurple' as const },
  system: { label: 'System', badgeKey: 'warning' as const },
  custom: { label: 'Custom', badgeKey: 'accentInk' as const },
};

export const ACTION_TYPE_LABELS: Record<string, string> = {
  app_launch: 'Launch App',
  tap: 'Tap',
  double_tap: 'Double Tap',
  long_press: 'Long Press',
  swipe: 'Swipe / Scroll',
  text_input: 'Type Text',
  back: 'System Back',
  home: 'System Home',
  recents: 'App Switcher',
  wait: 'Pause / Delay',
};
