import { Platform, Dimensions } from 'react-native';

/**
 * Detect whether the app is running on an Android TV device.
 * 
 * On a standard phone `Platform.isTV` is false.
 * On an Android TV box / Fire Stick / Google TV it is true.
 *
 * The hook also exports a set of pre-calculated dimension multipliers
 * for the 10-foot viewing experience (larger text, cards, spacing).
 */

export const IS_TV = Platform.isTV === true;

const { width, height } = Dimensions.get('window');

// ── 10-Foot UI Scaling ──────────────────────────────────────────────────
// TV screens are viewed from ~3 metres, so all touch-targets,
// fonts, and card sizes need to be roughly 1.6–2× larger than phone.
const TV_SCALE = IS_TV ? 1.6 : 1;

export const TV = {
    /** True when running on a TV device */
    isTV: IS_TV,

    /** Multiply any phone-sized value by this to get TV scale */
    scale: TV_SCALE,

    /** Screen dimensions */
    screenWidth: width,
    screenHeight: height,

    // ── Card Sizes ──────────────────────────────────────────────────────
    /** Poster card (portrait 2:3) */
    cardWidth:  IS_TV ? 200 : 120,
    cardHeight: IS_TV ? 300 : 180,

    /** Hero banner height */
    heroHeight: IS_TV ? 500 : 400,

    // ── Typography ──────────────────────────────────────────────────────
    /** Scale a font size for TV readability */
    fontSize: (base: number) => Math.round(base * TV_SCALE),

    // ── Spacing / Padding ───────────────────────────────────────────────
    /** Scale a spacing/padding value */
    spacing: (base: number) => Math.round(base * TV_SCALE),

    // ── Focus Ring ──────────────────────────────────────────────────────
    /** The width of the glow border around focused items on TV */
    focusBorderWidth: 3,
    focusColor: '#e50914',
    focusColorDim: 'rgba(229, 9, 20, 0.4)',

    // ── Navigation ──────────────────────────────────────────────────────
    /** On TV we use a left sidebar instead of a bottom tab bar */
    sidebarWidth: IS_TV ? 80 : 0,
    sidebarExpandedWidth: IS_TV ? 240 : 0,
};

/**
 * Simple hook wrapper that returns the TV constants.
 * This exists so screens can import it as a hook pattern if they prefer:
 *    const tv = useTVDetection();
 */
export function useTVDetection() {
    return TV;
}
