/**
 * Hprime Premium Design System - Theme Configuration
 * Inspired by high-end streaming services (Netflix, Apple TV+)
 */

export const Colors = {
    // Brand
    primary: '#E50914', // Hprime Red
    accent: '#54B9FF', // Subtle Blue for info
    
    // Neutrals
    background: '#000000',
    surface: '#121212',
    surfaceLight: '#2A2A2A',
    
    // Text
    textPrimary: '#FFFFFF',
    textSecondary: '#A0A0A0',
    textMuted: '#666666',
    
    // Status
    success: '#46D369',
    error: '#E50914',
    warning: '#FFA41C',
};

export const Spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    huge: 48,
};

export const Radii = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
};

export const Typography = {
    h1: {
        fontSize: 32,
        fontWeight: '800' as const,
        letterSpacing: -0.5,
    },
    h2: {
        fontSize: 24,
        fontWeight: '700' as const,
        letterSpacing: -0.3,
    },
    h3: {
        fontSize: 20,
        fontWeight: '700' as const,
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '600' as const,
    },
    body: {
        fontSize: 14,
        fontWeight: '400' as const,
    },
    bodyBold: {
        fontSize: 14,
        fontWeight: '600' as const,
    },
    caption: {
        fontSize: 12,
        fontWeight: '400' as const,
    },
    tiny: {
        fontSize: 10,
        fontWeight: '600' as const,
        textTransform: 'uppercase' as const,
    }
};

export default {
    Colors,
    Spacing,
    Radii,
    Typography,
};
