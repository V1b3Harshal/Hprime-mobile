import '../global.css';
import { Stack } from 'expo-router';
import { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, LogBox, Platform, Animated } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';

LogBox.ignoreLogs([
  'props.pointerEvents is deprecated',
  'shadow* style props are deprecated',
  'useNativeDriver is not supported',
  '[expo-notifications] Listening to push token changes',
]);

if (Platform.OS === 'web') {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('props.pointerEvents is deprecated')) return;
    originalWarn.apply(console, args);
  };
}
import { usePushNotifications } from '../hooks/usePushNotifications';
import { useAppConfig } from '../hooks/useAppConfig';
import { Colors } from '../constants/Theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LDRLoader } from '../components/LDRLoader';
import { AuthTransition } from '../lib/authTransition';
import { NotificationProvider } from '../context/NotificationContext';
import { InAppNotification } from '../components/notifications/InAppNotification';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
    },
  },
});

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

import { GestureHandlerRootView } from 'react-native-gesture-handler';

/**
 * ═══════════════════════════════════════════════════════════════════
 *  ROOT LAYOUT — "Cinematic Noir" Entry System
 * ═══════════════════════════════════════════════════════════════════
 * 
 *  Architecture (Netflix Pattern):
 *  ┌─────────────────────────────────┐
 *  │  GestureHandlerRootView         │
 *  │  ├── QueryClientProvider        │
 *  │  │   └── Stack Navigator        │  ← Content loads silently underneath
 *  │  │       ├── index (auth check) │
 *  │  │       ├── (tabs)             │
 *  │  │       └── ...                │
 *  │  └── CINEMATIC OVERLAY (z:9999) │  ← LDRLoader sits ON TOP of everything
 *  │      └── LDRLoader              │     Fades out when ready
 *  └─────────────────────────────────┘
 * 
 *  The overlay is NEVER unmounted during route transitions.
 *  It is mounted once, plays the full cinematic sequence, and 
 *  fades out smoothly after a minimum duration. This eliminates
 *  the "glitch/restart" caused by component remounting.
 * ═══════════════════════════════════════════════════════════════════
 */

// Minimum time the cinematic sequence must play (in ms)
const MIN_CINEMATIC_DURATION = 4000;

export default function RootLayout() {
  usePushNotifications();
  const { config } = useAppConfig();

  // ── Cinematic Overlay State ──
  const [showOverlay, setShowOverlay] = useState(true);
  const [isAppReady, setIsAppReady] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  // ── Post-auth black dissolve ──
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);
  const authOverlayOpacity = useRef(new Animated.Value(1)).current;

  const [fontsLoaded, fontError] = useFonts({
    'NetflixSans-Regular': require('../assets/fonts/NetflixSans-Regular.otf'),
    'NetflixSans-Medium': require('../assets/fonts/NetflixSans-Medium.otf'),
    'NetflixSans-Bold': require('../assets/fonts/NetflixSans-Bold.otf'),
    'NetflixSans-Light': require('../assets/fonts/NetflixSans-Light.otf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
      
      const timer = setTimeout(() => {
        setIsAppReady(true);

        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          setShowOverlay(false);
        });
      }, MIN_CINEMATIC_DURATION);

      return () => clearTimeout(timer);
    }
  }, [fontsLoaded, fontError]);

  // Register post-auth dissolve listener — fires when login calls AuthTransition.trigger()
  useEffect(() => {
    return AuthTransition.onTransition(() => {
      authOverlayOpacity.setValue(1);
      setShowAuthOverlay(true);
      Animated.timing(authOverlayOpacity, {
        toValue: 0,
        duration: 500,
        delay: 100,
        useNativeDriver: true,
      }).start(() => setShowAuthOverlay(false));
    });
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (config?.maintenance?.enabled) {
    return (
      <View style={styles.maintenance}>
        <Text style={styles.maintenanceTitle}>Maintenance</Text>
        <Text style={styles.maintenanceText}>
          {config.maintenance.message || "We're down for maintenance. Check back soon."}
        </Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
      {/* 
        SEQUENTIAL MOUNTING:
        The heavy Stack and QueryClient only mount AFTER the 4s animation completes.
        This prevents the JS thread from freezing the cinematic intro.
      */}
      {isAppReady && (
        <QueryClientProvider client={queryClient}>
          <NotificationProvider>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.bg },
                animation: 'fade',
              }}
            >
                <Stack.Screen name="index" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(auth)/login" options={{ animation: 'fade' }} />
                <Stack.Screen name="(auth)/signup" options={{ animation: 'slide_from_right' }} />
                <Stack.Screen name="(auth)/onboarding" options={{ animation: 'fade' }} />
                <Stack.Screen name="test-loader" options={{ animation: 'fade' }} />
            </Stack>
            <InAppNotification />
          </NotificationProvider>
        </QueryClientProvider>
      )}

      {/* ═══ POST-AUTH BLACK DISSOLVE ═══ */}
      {showAuthOverlay && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000', opacity: authOverlayOpacity, zIndex: 9998, elevation: 9998 },
          ]}
        />
      )}

      {/* ═══ CINEMATIC OVERLAY ═══ */}
      {showOverlay && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.overlay,
            { opacity: overlayOpacity },
          ]}
          pointerEvents="none"
        >
          <LDRLoader />
        </Animated.View>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  maintenance: {
    flex: 1,
    backgroundColor: Colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  maintenanceTitle: {
    color: Colors.red,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  maintenanceText: {
    color: Colors.textSecondary,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  overlay: {
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
});
