/**
 * SMART CAMPUS UMS — OFFICIAL COLOR SYSTEM
 * Concept: Mac inspired campus workspace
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
    primary: '#095FC6',
    primaryHover: '#0754AE',
    primaryActive: '#064895',
    primaryLight: '#EAF3FF',
    primarySubtle: '#D3E6FF',
    secondary: '#4C6E91',
    sage: '#4C6E91',
    sageLight: '#EDF3F9',
    heritage: '#A88953',
    heritageText: '#785F32',
    heritageLight: '#F7F2E8',
  },

  sidebar: {
    light: {
      background: '#EDF1F7',
      secondary: '#E3E9F2',
      hover: '#DDE9F8',
      active: '#D3E7FF',
      text: '#202D3D',
      mutedText: '#536276',
      border: '#D8E0EA',
    },
  },

  light: {
    appBackground: '#E9EDF5',
    contentBackground: '#F8F9FC',
    cardBackground: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    subtleSurface: '#F2F5F9',
    hoverSurface: '#EDF3FA',
    textPrimary: '#202B39',
    textSecondary: '#536174',
    textMuted: '#627084',
    textDisabled: '#96A0AE',
    textInverse: '#FFFFFF',
    border: '#E0E6EF',
    borderStrong: '#C9D3E0',
    borderFocus: '#0966D2',
    divider: '#E9EDF3',
    overlay: 'rgba(22, 32, 49, 0.34)',
    focusRing: 'rgba(9, 102, 210, 0.22)',
    primary: '#095FC6',
    primaryHover: '#0754AE',
    primaryActive: '#064895',
    primaryLight: '#EAF3FF',
    primarySubtle: '#D3E6FF',
    secondary: '#4C6E91',
    secondaryLight: '#EDF3F9',
    heritage: '#A88953',
    success: '#2F684A',
    successBg: '#E8F1EB',
    successBorder: '#CBE0D2',
    warning: '#845822',
    warningBg: '#F6F0E4',
    warningBorder: '#E7D8BC',
    danger: '#9E3A36',
    dangerBg: '#F9ECEB',
    dangerBorder: '#EACBC9',
    info: '#31699F',
    infoBg: '#EAF3FB',
    infoBorder: '#D4E5F5',
    pending: '#785F32',
    pendingBg: '#F7F2E8',
    pendingBorder: '#E8DFC9',
    neutral: '#536174',
    neutralBg: '#F2F5F9',
    neutralBorder: '#E0E6EF',
  },

  roles: {
    admin: { accent: '#095FC6', subtle: '#EAF3FF', label: 'Administrator' },
    faculty: { accent: '#4C6E91', subtle: '#EDF3F9', label: 'Faculty' },
    student: { accent: '#31699F', subtle: '#EAF3FB', label: 'Student' },
  },

  charts: {
    light: ['#095FC6', '#4C6E91', '#A88953', '#31699F', '#536174'],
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
    light: { foreground: '#31699F', background: '#EAF3FB', border: '#D4E5F5' },
  },
  pending: {
    light: { foreground: '#785F32', background: '#F7F2E8', border: '#E8DFC9' },
  },
  neutral: {
    light: { foreground: '#536174', background: '#F2F5F9', border: '#E0E6EF' },
  },
} as const;

export type UMSPalette = typeof UMSColors.light;

/** Returns the Mac inspired campus workspace light theme palette. */
export function getUMSPalette(_mode: ThemeMode = 'light'): UMSPalette {
  return UMSColors.light;
}

/** Returns the semantic colors for a state in Mac inspired campus workspace light mode. */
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
    '--color-primary-btn': '#0966D2',
    '--color-primary-btn-hover': '#075ABC',
    '--color-primary-btn-active': '#064B9E',
    '--color-primary-light': palette.primaryLight,
    '--color-primary-subtle': palette.primarySubtle,
    '--color-teal': '#4C6E91',
    '--color-teal-light': '#EDF3F9',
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
    '--color-sidebar-active-hover': '#C7DFFD',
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
