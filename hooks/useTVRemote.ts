import { useEffect, useCallback, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';
import { IS_TV } from './useTVDetection';
import { useRouter } from 'expo-router';

/**
 * TV Remote event handler hook.
 *
 * On Android TV the hardware remote fires:
 *  - **Back** button  → `BackHandler` (hardwareBackPress)
 *  - **D-pad**        → Native focus system (handled by hasTVPreferredFocus / nextFocusX)
 *  - **Select/Enter** → Fires the `onPress` of the currently-focused Touchable
 *
 * This hook centralizes the Back button behavior:
 *  1. If a custom `onBack` handler is provided, call it.
 *  2. Otherwise navigate back via Expo Router.
 *  3. On the root screen, exit the app.
 *
 * For D-pad navigation, React Native's native focus engine handles it
 * automatically when you set `hasTVPreferredFocus`, `nextFocusDown`, etc.
 * on your Touchable / Pressable components.
 */
export function useTVRemote(options?: {
    /** Custom back handler. Return `true` to prevent default back navigation. */
    onBack?: () => boolean;
    /** Whether this screen is the root (pressing Back should exit the app) */
    isRoot?: boolean;
}) {
    const router = useRouter();
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const handleBack = useCallback(() => {
        if (!IS_TV) return false;

        // Try custom handler first
        if (optionsRef.current?.onBack) {
            return optionsRef.current.onBack();
        }

        // On root screen, let the system handle it (exit app)
        if (optionsRef.current?.isRoot) {
            return false;
        }

        // Otherwise go back
        if (router.canGoBack()) {
            router.back();
            return true;
        }

        return false;
    }, [router]);

    useEffect(() => {
        if (!IS_TV) return;

        const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
        return () => sub.remove();
    }, [handleBack]);
}
