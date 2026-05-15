/**
 * Hprime Design System — single source of truth.
 * Inspired by the Netflix Design System.
 */
import { Platform } from 'react-native';

export const Colors = {
  // Primary
  red: '#E50914', // Netflix Red
  redDark: '#B20710',
  
  // Neutral Scale (Cinematic)
  bg: '#000000',        // Pure Black foundation
  surface: '#161616',   // Charcoal Black (elevated)
  offBlack: '#0F0F0F',  // Tertiary depth
  card: '#161616',      // Content cards
  border: '#232323',    // Dark Gray dividers
  
  // Interactive / Gray Scale
  mediumGray: '#282828',
  lightGray: '#808080',
  dimGray: '#A9A9A9',
  
  // Semantic
  textPrimary: '#FFFFFF',
  textSecondary: '#A9A9A9', // Dim Gray for metadata
  textMuted: '#808080',      // Light Gray
  matchGreen: '#46D369',
  ratingGold: '#F5C518',
  accent: '#46D369',
  error: '#E50914',
  
  overlayDark: 'rgba(0,0,0,0.85)',
  overlayMid: 'rgba(0,0,0,0.5)',
  
  // Skeleton
  skeleton: '#1A1A1A',
  skeletonHighlight: '#2A2A2A',

  // Legacy Aliases
  primary: '#E50914',
  background: '#000000',
} as const;

export const T = {
  h1:       { fontSize: 32, fontFamily: 'NetflixSans-Bold',   letterSpacing: -0.5 },
  h2:       { fontSize: 24, fontFamily: 'NetflixSans-Medium', letterSpacing: -0.3 },
  h3:       { fontSize: 20, fontFamily: 'NetflixSans-Medium' },
  subtitle: { fontSize: 16, fontFamily: 'NetflixSans-Medium' },
  body:     { fontSize: 16, fontFamily: 'NetflixSans-Regular' },
  bodyBold: { fontSize: 16, fontFamily: 'NetflixSans-Medium' },
  caption:  { fontSize: 14, fontFamily: 'NetflixSans-Regular' },
  tiny:     { fontSize: 12, fontFamily: 'NetflixSans-Medium', textTransform: 'uppercase' as const },
};

export const S = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  hero: 104,
};

export const R = {
  card: 8,
  sm:   4,
  md:   12,
  pill: 100,
};

/* ── Shadows / Elevation Scale ───────────────────────────────────── */
export const Shadows = {
  l0: { boxShadow: 'none', elevation: 0 },
  l1: {
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    elevation: 2,
  },
  l2: {
    boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
    elevation: 4,
  },
  l3: {
    boxShadow: '0 8px 16px rgba(0,0,0,0.45)',
    elevation: 8,
  },
  l4: {
    boxShadow: '0 12px 24px rgba(0,0,0,0.6)',
    elevation: 12,
  },
} as const;

export const CardSizes = {
  portrait:  { width: 120, height: 176 },
  landscape: { width: 200, height: 112 },
  ranked:    { width: 110, height: 158 },
} as const;

export const Typography = T;
export const Spacing    = S;
export const Radii      = R;

export default { Colors, T, S, R, Shadows, CardSizes, Typography, Spacing, Radii };
