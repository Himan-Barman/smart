/**
 * SMART CAMPUS UMS — OFFICIAL COLOR SYSTEM
 * Concept: Forest & Ivory — Contemporary Campus
 * Synchronized with CSS custom properties in src/styles/tokens.css
 */

export type ThemeMode = 'light';
export type SemanticStatus =
  | 'success'
  | 'warning'
  | 'danger'
  | 'error'
  | 'info'
  | 'pending'
  | 'neutral';
export type UMSRole = 'admin' | 'faculty' | 'student';

export const UMSColors = {
  brand: {
    primary: '#214E42',
    primaryHover: '#193F35',
    primaryActive: '#123128',
    primaryLight: '#EAF1ED',
    primarySubtle: '#D6E5DC',
    secondary: '#476B57',
    sage: '#476B57',
    sageLight: '#EDF3ED',
    heritage: '#A58B64',
    heritageText: '#765D2D',
    heritageLight: '#F5F1E7',
  },

  sidebar: {
    light: {
      background: '#FFFFFF',
      secondary: '#F0F3EF',
      hover: '#EAF0E9',
      active: '#476B57',
      text: '#24352E',
      mutedText: '#607069',
      border: '#E1E7E1',
    },
  },

  light: {
    appBackground: '#F6F7F4',
    contentBackground: '#F6F7F4',
    cardBackground: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    subtleSurface: '#F0F3EF',
    hoverSurface: '#EAF0E9',
    textPrimary: '#24352E',
    textSecondary: '#607069',
    textMuted: '#68786F',
    textDisabled: '#939E9B',
    textInverse: '#FFFFFF',
    border: '#E1E7E1',
    borderStrong: '#CDD8CF',
    borderFocus: '#214E42',
    divider: '#EBEFEB',
    overlay: 'rgba(37, 45, 48, 0.45)',
    focusRing: 'rgba(53, 76, 89, 0.24)',
    primary: '#214E42',
    primaryHover: '#193F35',
    primaryActive: '#123128',
    primaryLight: '#EAF1ED',
    primarySubtle: '#D6E5DC',
    secondary: '#476B57',
    secondaryLight: '#EDF3ED',
    heritage: '#A58B64',
    success: '#2F684A',
    successBg: '#E8F1EB',
    successBorder: '#CBE0D2',
    warning: '#845822',
    warningBg: '#F6F0E4',
    warningBorder: '#E7D8BC',
    danger: '#9E3A36',
    dangerBg: '#F9ECEB',
    dangerBorder: '#EACBC9',
    info: '#405C68',
    infoBg: '#EAF0F2',
    infoBorder: '#D7E2E5',
    pending: '#765D2D',
    pendingBg: '#F5F1E7',
    pendingBorder: '#E8DFC9',
    neutral: '#607069',
    neutralBg: '#F0F3EF',
    neutralBorder: '#E1E7E1',
  },

  roles: {
    admin: { accent: '#214E42', subtle: '#EAF1ED', label: 'Administrator' },
    faculty: { accent: '#476B57', subtle: '#EDF3ED', label: 'Faculty' },
    student: { accent: '#405C68', subtle: '#EAF0F2', label: 'Student' },
  },

  charts: {
    light: ['#214E42', '#476B57', '#A58B64', '#405C68', '#607069'],
  },
} as const;

const semantic = {
  success: {
    light: { foreground: '#2F684A', background: '#E8F1EB', border: '#CBE0D2' },
  },
  warning: {
    light: { foreground: '#845822', background: '#F6F0E4', border: '#E7D8BC' },
  },
  danger: {
    light: { foreground: '#9E3A36', background: '#F9ECEB', border: '#EACBC9' },
  },
  info: {
    light: { foreground: '#405C68', background: '#EAF0F2', border: '#D7E2E5' },
  },
  pending: {
    light: { foreground: '#765D2D', background: '#F5F1E7', border: '#E8DFC9' },
  },
  neutral: {
    light: { foreground: '#607069', background: '#F0F3EF', border: '#E1E7E1' },
  },
} as const;

export type UMSPalette = typeof UMSColors.light;

/** Returns the Forest & Ivory light theme palette. */
export function getUMSPalette(_mode: ThemeMode = 'light'): UMSPalette {
  return UMSColors.light;
}

/** Returns the semantic colors for a state in Forest & Ivory light mode. */
export function getUMSStatusColor(status: SemanticStatus, _mode: ThemeMode = 'light') {
  const key = status === 'error' ? 'danger' : status;
  return semantic[key].light;
}

/** Returns the role accent; role accents should not recolor the whole interface. */
export function getUMSRoleColor(role: UMSRole, _mode: ThemeMode = 'light') {
  return UMSColors.roles[role];
}

/** Convenience chart palette; returns a fresh array to avoid accidental mutation. */
export function getUMSChartColors(_mode: ThemeMode = 'light'): string[] {
  return [...UMSColors.charts.light];
}

/** Convert the TypeScript theme into CSS custom properties for runtime theming. */
export function getUMSCSSVariables(_mode: ThemeMode = 'light'): Record<string, string> {
  const palette = getUMSPalette('light');

  return {
    '--color-primary': palette.primary,
    '--color-primary-hover': palette.primaryHover,
    '--color-primary-btn': '#214E42',
    '--color-primary-btn-hover': '#193F35',
    '--color-primary-btn-active': '#123128',
    '--color-primary-light': palette.primaryLight,
    '--color-primary-subtle': palette.primarySubtle,
    '--color-teal': '#476B57',
    '--color-teal-light': '#EDF3ED',
    '--color-secondary': palette.secondary,
    '--color-secondary-light': palette.secondaryLight,
    '--color-heritage': palette.heritage,

    '--color-bg': palette.appBackground,
    '--color-bg-content': palette.contentBackground,
    '--color-surface': palette.cardBackground,
    '--color-surface-elevated': palette.elevatedSurface,
    '--color-surface-subtle': palette.subtleSurface,
    '--color-surface-hover': palette.hoverSurface,

    '--color-text-primary': palette.textPrimary,
    '--color-text-secondary': palette.textSecondary,
    '--color-text-muted': palette.textMuted,
    '--color-text-muted-subtle': palette.textSecondary,
    '--color-text-disabled': palette.textDisabled,
    '--color-text-inverse': '#FFFFFF',

    '--color-border': palette.border,
    '--color-border-strong': palette.borderStrong,
    '--color-border-focus': palette.borderFocus,
    '--color-divider': palette.divider,
    '--color-overlay': palette.overlay,
    '--focus-ring': `0 0 0 3px ${palette.focusRing}`,

    '--color-danger': palette.danger,
    '--color-danger-bg': palette.dangerBg,
    '--color-danger-border': palette.dangerBorder,

    '--color-sidebar-bg': UMSColors.sidebar.light.background,
    '--color-sidebar-secondary': UMSColors.sidebar.light.secondary,
    '--color-sidebar-hover': UMSColors.sidebar.light.hover,
    '--color-sidebar-active': UMSColors.sidebar.light.active,
    '--color-sidebar-active-hover': '#466153',
    '--color-sidebar-text': UMSColors.sidebar.light.text,
    '--color-sidebar-muted': UMSColors.sidebar.light.mutedText,
    '--color-sidebar-border': UMSColors.sidebar.light.border,
  };
}

/**
 * Contrast utilities for design-time checks.
 * WCAG AA targets: 4.5:1 for normal text; 3:1 for large text and UI graphics.
 */
function toLinearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const normalized = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Expected a six-digit hex color, received: ${hex}`);
  }

  const r = toLinearChannel(parseInt(normalized.slice(0, 2), 16));
  const g = toLinearChannel(parseInt(normalized.slice(2, 4), 16));
  const b = toLinearChannel(parseInt(normalized.slice(4, 6), 16));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function meetsWCAGAA(
  foreground: string,
  background: string,
  largeText = false,
): boolean {
  return getContrastRatio(foreground, background) >= (largeText ? 3 : 4.5);
}
