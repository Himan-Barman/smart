import {
  UMSColors,
  getUMSChartColors,
  getUMSCSSVariables,
  getUMSPalette,
  getUMSRoleColor,
  getUMSStatusColor,
  type SemanticStatus,
  type ThemeMode,
  type UMSRole,
} from './colors';
import { UMSTypography } from './typography';

export const UMSTheme = {
  light: {
    isDark: false,
    colors: UMSColors.light,
    sidebar: UMSColors.sidebar.light,
    brand: UMSColors.brand,
    roles: UMSColors.roles,
    charts: UMSColors.charts.light,
    typography: UMSTypography,
  },
} as const;

export type { SemanticStatus, ThemeMode, UMSRole };
export { getUMSChartColors, getUMSCSSVariables, getUMSPalette, getUMSRoleColor, getUMSStatusColor };

export function getUMSTheme(_mode: ThemeMode = 'light') {
  return UMSTheme.light;
}
