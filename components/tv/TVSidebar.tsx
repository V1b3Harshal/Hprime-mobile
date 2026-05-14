import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    Animated, Dimensions, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { IS_TV, TV } from '../../hooks/useTVDetection';

interface TVSidebarItem {
    name: string;
    icon: string;
    iconFocused: string;
    route: string;
}

const SIDEBAR_ITEMS: TVSidebarItem[] = [
    { name: 'Home',    icon: 'home-outline',    iconFocused: 'home',    route: '/(tabs)' },
    { name: 'Search',  icon: 'search-outline',  iconFocused: 'search',  route: '/(tabs)/browse' },
    { name: 'Profile', icon: 'person-outline',   iconFocused: 'person',  route: '/(tabs)/profile' },
];

/**
 * TV Sidebar Navigation.
 *
 * On Android TV, the standard bottom tab bar is inaccessible with a D-pad.
 * This component provides a left-aligned sidebar that:
 *  - Is collapsed by default (icons only, 80px)
 *  - Expands on focus (icons + labels, 240px)
 *  - Uses D-pad up/down to navigate between items
 *  - Select/Enter navigates to the route
 *  - The active route gets a red accent
 *
 * This component is only rendered when `Platform.isTV === true`.
 */
export function TVSidebar() {
    const router = useRouter();
    const pathname = usePathname();
    const [isExpanded, setIsExpanded] = useState(false);
    const widthAnim = useRef(new Animated.Value(TV.sidebarWidth)).current;

    const expand = useCallback(() => {
        setIsExpanded(true);
        Animated.timing(widthAnim, {
            toValue: TV.sidebarExpandedWidth,
            duration: 200,
            useNativeDriver: false,
        }).start();
    }, [widthAnim]);

    const collapse = useCallback(() => {
        setIsExpanded(false);
        Animated.timing(widthAnim, {
            toValue: TV.sidebarWidth,
            duration: 200,
            useNativeDriver: false,
        }).start();
    }, [widthAnim]);

    if (!IS_TV) return null;

    return (
        <Animated.View style={[styles.sidebar, { width: widthAnim }]}>
            {/* Logo area */}
            <View style={styles.logoArea}>
                <Text style={styles.logoText}>H</Text>
                {isExpanded && <Text style={styles.logoFull}>prime</Text>}
            </View>

            {/* Nav items */}
            {SIDEBAR_ITEMS.map((item, index) => {
                const isActive = pathname === item.route ||
                    (item.route === '/(tabs)' && pathname === '/');

                return (
                    <SidebarItem
                        key={item.route}
                        item={item}
                        isActive={isActive}
                        isExpanded={isExpanded}
                        onFocus={expand}
                        onBlur={collapse}
                        onPress={() => router.push(item.route as never)}
                        index={index}
                    />
                );
            })}
        </Animated.View>
    );
}

// ── Individual Sidebar Item ─────────────────────────────────────────────
interface SidebarItemProps {
    item: TVSidebarItem;
    isActive: boolean;
    isExpanded: boolean;
    onFocus: () => void;
    onBlur: () => void;
    onPress: () => void;
    index: number;
}

function SidebarItem({ item, isActive, isExpanded, onFocus, onBlur, onPress, index }: SidebarItemProps) {
    const [isFocused, setIsFocused] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handleFocus = useCallback(() => {
        setIsFocused(true);
        onFocus();
        Animated.spring(scaleAnim, {
            toValue: 1.05,
            friction: 8,
            useNativeDriver: Platform.OS !== 'web',
        }).start();
    }, [onFocus, scaleAnim]);

    const handleBlur = useCallback(() => {
        setIsFocused(false);
        onBlur();
        Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            useNativeDriver: Platform.OS !== 'web',
        }).start();
    }, [onBlur, scaleAnim]);

    const iconName = (isFocused || isActive) ? item.iconFocused : item.icon;
    const iconColor = isActive ? TV.focusColor : (isFocused ? '#fff' : '#888');

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
                style={[
                    styles.navItem,
                    isFocused && styles.navItemFocused,
                    isActive && styles.navItemActive,
                ]}
                onPress={onPress}
                onFocus={handleFocus}
                onBlur={handleBlur}
                hasTVPreferredFocus={index === 0}
                isTVSelectable={true}
                accessible={true}
                accessibilityLabel={item.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
            >
                <Ionicons
                    name={iconName as keyof typeof Ionicons.glyphMap}
                    size={28}
                    color={iconColor}
                />
                {isExpanded && (
                    <Text
                        style={[
                            styles.navLabel,
                            { color: iconColor },
                            isActive && styles.navLabelActive,
                        ]}
                    >
                        {item.name}
                    </Text>
                )}
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    sidebar: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        backgroundColor: 'rgba(10, 10, 10, 0.95)',
        borderRightWidth: 1,
        borderRightColor: '#222',
        zIndex: 100,
        paddingTop: 40,
    },
    logoArea: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 32,
    },
    logoText: {
        color: TV.focusColor,
        fontSize: 32,
        fontWeight: 'bold',
    },
    logoFull: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '300',
        marginLeft: 2,
    },
    navItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 24,
        marginVertical: 2,
        borderRadius: 8,
        marginHorizontal: 8,
    },
    navItemFocused: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    navItemActive: {
        backgroundColor: 'rgba(229, 9, 20, 0.12)',
    },
    navLabel: {
        fontSize: 18,
        marginLeft: 16,
        fontWeight: '500',
    },
    navLabelActive: {
        fontWeight: 'bold',
    },
});
