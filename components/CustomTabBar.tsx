import React, { useRef, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { usePathname } from 'expo-router';
import { Colors, R } from '../constants/Theme';

interface TabItem {
  name: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconFocused: React.ComponentProps<typeof Ionicons>['name'];
}

const TABS: TabItem[] = [
  {
    name: 'index',
    label: 'Home',
    icon: 'home-outline',
    iconFocused: 'home',
  },
  {
    name: 'browse',
    label: 'Search',
    icon: 'search-outline',
    iconFocused: 'search',
  },
  {
    name: 'settings',
    label: 'Settings',
    icon: 'settings-outline',
    iconFocused: 'settings',
  },
];

type Route = { key: string; name: string; params?: any };

interface CustomTabBarProps {
  state: { index: number; routes: Route[] };
  descriptors: Record<string, any>;
  navigation: any;
}

export function CustomTabBar({ state, descriptors, navigation }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const animValues = useRef<Record<string, Animated.Value>>({}).current;

  // Initialize animated values
  useEffect(() => {
    state.routes.forEach((route) => {
      if (!animValues[route.key]) {
        animValues[route.key] = new Animated.Value(
          route.key === state.routes[state.index].key ? 1 : 0
        );
      }
    });
  }, [state.routes]);

  // Animate active state changes using spring for a more fluid feel
  useEffect(() => {
    state.routes.forEach((route, index) => {
      const isActive = state.index === index;
      Animated.spring(animValues[route.key], {
        toValue: isActive ? 1 : 0,
        useNativeDriver: false,
        tension: 100,
        friction: 12,
      }).start();
    });
  }, [state.index]);

  // Entry animation
  const entryAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entryAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const pathname = usePathname();

  // Hide tab bar on specific screens (like the player)
  // IMPORTANT: This check must be AFTER all hooks to satisfy Rules of Hooks
  if (pathname.includes('/player')) {
    return null;
  }


  return (
    <Animated.View style={[
      styles.wrapper,
      {
        opacity: entryAnim,
        transform: [{
          translateY: entryAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [40, 0]
          })
        }]
      }
    ]}>
      <BlurView 
        intensity={80} 
        tint="dark" 
        experimentalBlurMethod="dimezisBlurView"
        style={[
          styles.container, 
          { paddingBottom: insets.bottom, backgroundColor: Platform.OS === 'android' ? 'rgba(18, 18, 18, 0.75)' : 'transparent' }
        ]}
      >
        <View style={styles.tabContent}>
          {TABS.map((tab, index) => {
            const route = state.routes[index];
            if (!route) return null;

            const isFocused = state.index === index;
            const anim = animValues[route.key] ?? new Animated.Value(0);

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const iconScale = anim.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.15],
            });
            const iconTranslateY = anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -2],
            });

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={tab.label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.item}
                activeOpacity={0.7}
              >
                <Animated.View style={[styles.iconWrap, { transform: [{ scale: iconScale }] }]}>
                  <Ionicons
                    name={isFocused ? tab.iconFocused : tab.icon}
                    size={24}
                    color={isFocused ? '#fff' : 'rgba(255,255,255,0.4)'}
                  />
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>
      </BlurView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    paddingHorizontal: 0,
  },
  container: {
    width: '100%',
    borderTopLeftRadius: R.card,
    borderTopRightRadius: R.card,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    borderTopWidth: 1,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderColor: 'rgba(255,255,255,0.1)', // Universal structural border
    boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
    elevation: 15,
  },
  tabContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 64,
    paddingHorizontal: 12,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
  },
});
