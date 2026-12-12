/**
 * SMART CAMPUS UMS — TYPOGRAPHY SYSTEM
 * Hierarchy:
 * - Page titles: 24–30px
 * - Section headings: 18–22px
 * - Card headings: 15–18px
 * - Body text: 14–16px
 * - Supporting text: 12–14px
 */

export const UMSFontFamily =
  "'Inter', 'Geist Sans', 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const UMSTypography = {
  pageTitle: {
    fontFamily: UMSFontFamily,
    fontSize: '26px',
    lineHeight: '34px',
    fontWeight: 700,
    letterSpacing: '-0.02em',
  },
  sectionHeading: {
    fontFamily: UMSFontFamily,
    fontSize: '20px',
    lineHeight: '28px',
    fontWeight: 600,
    letterSpacing: '-0.015em',
  },
  cardHeading: {
    fontFamily: UMSFontFamily,
    fontSize: '16px',
    lineHeight: '24px',
    fontWeight: 600,
    letterSpacing: '-0.01em',
  },
  bodyLarge: {
    fontFamily: UMSFontFamily,
    fontSize: '16px',
    lineHeight: '24px',
    fontWeight: 400,
  },
  body: {
    fontFamily: UMSFontFamily,
    fontSize: '14px',
    lineHeight: '22px',
    fontWeight: 400,
  },
  supporting: {
    fontFamily: UMSFontFamily,
    fontSize: '13px',
    lineHeight: '18px',
    fontWeight: 400,
  },
  caption: {
    fontFamily: UMSFontFamily,
    fontSize: '12px',
    lineHeight: '16px',
    fontWeight: 500,
  },
} as const;
