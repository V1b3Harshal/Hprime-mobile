import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    TouchableOpacity, Image, Text, View, StyleSheet,
    Animated, findNodeHandle, AccessibilityInfo, Platform
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { IS_TV, TV } from '../../hooks/useTVDetection';
import { MediaItem } from '../../lib/api';

interface TVFocusableCardProps {
    item: MediaItem;
    type?: 'movie' | 'tv';
    width?: number;
    height?: number;
    /** If true, this card gets initial D-pad focus when screen loads */
    autoFocus?: boolean;
    /** Index within a row — used for D-pad focus ordering */
    index?: number;
}

/**
 * A TV-optimized content card that responds to D-pad focus events.
 *
 * When focused (via D-pad navigation):
 *  - A red glow border animates in
 *  - The card scales up slightly (1.08×)
 *  - The title text becomes brighter
 *
 * When the user presses Select/Enter on the remote, it navigates
 * to the media detail screen.
 *
 * On phones, this component falls back to a simple TouchableOpacity
 * identical to the original ContentCard.
 */
export function TVFocusableCard({
    item,
    type,
    width: customWidth,
    height: customHeight,
    autoFocus = false,
    index = 0,
}: TVFocusableCardProps) {
    const router = useRouter();
    const [isFocused, setIsFocused] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const borderAnim = useRef(new Animated.Value(0)).current;
    const touchableRef = useRef<View>(null);

    const cardWidth = customWidth || TV.cardWidth;
    const cardHeight = customHeight || TV.cardHeight;

    const mediaType = type || item.content_type || 'movie';
    const id = item.content_id || item.id;
    const title = item.title || item.name || 'Unknown';
    const imageUrl = item.poster_path
        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
        : 'https://via.placeholder.com/200x300?text=No+Image';

    // ── Focus animation ─────────────────────────────────────────────────
    const handleFocus = useCallback(() => {
        setIsFocused(true);
        Animated.parallel([
            Animated.spring(scaleAnim, {
                toValue: 1.08,
                friction: 6,
                tension: 150,
                useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(borderAnim, {
                toValue: 1,
                duration: 150,
                useNativeDriver: false,
            }),
        ]).start();
    }, [scaleAnim, borderAnim]);

    const handleBlur = useCallback(() => {
        setIsFocused(false);
        Animated.parallel([
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 6,
                tension: 150,
                useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(borderAnim, {
                toValue: 0,
                duration: 150,
                useNativeDriver: false,
            }),
        ]).start();
    }, [scaleAnim, borderAnim]);

    const pathname = usePathname();

    const handlePress = useCallback(() => {
        const route = `/media/${id}?type=${mediaType}`;
        if (pathname.includes('/media/')) {
            router.replace(route as any);
        } else {
            router.push(route as any);
        }
    }, [router, pathname, id, mediaType]);

    // ── Auto-focus first card on TV ─────────────────────────────────────
    useEffect(() => {
        if (IS_TV && autoFocus && touchableRef.current) {
            const handle = findNodeHandle(touchableRef.current);
            if (handle) {
                AccessibilityInfo.setAccessibilityFocus(handle);
            }
        }
    }, [autoFocus]);

    // ── Interpolated border color ───────────────────────────────────────
    const borderColor = borderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['transparent', TV.focusColor],
    });

    const shadowOpacity = borderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 0.6],
    });

    return (
        <Animated.View
            style={[
                styles.wrapper,
                {
                    width: cardWidth + TV.focusBorderWidth * 2 + 4,
                    transform: [{ scale: scaleAnim }],
                },
            ]}
        >
            <Animated.View
                style={[
                    styles.focusRing,
                    {
                        borderColor: borderColor,
                        borderWidth: IS_TV ? TV.focusBorderWidth : 0,
                        borderRadius: IS_TV ? 12 : 8,
                        // Glow effect via shadow
                        shadowColor: TV.focusColor,
                        shadowOpacity: shadowOpacity as unknown as number,
                        shadowRadius: 12,
                        elevation: isFocused ? 8 : 0,
                    },
                ]}
            >
                <TouchableOpacity
                    ref={touchableRef}
                    activeOpacity={IS_TV ? 1 : 0.7}
                    onPress={handlePress}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    hasTVPreferredFocus={autoFocus}
                    isTVSelectable={true}
                    accessible={true}
                    accessibilityLabel={`${title}, ${mediaType}`}
                    accessibilityRole="button"
                    style={styles.touchable}
                >
                    <Image
                        source={{ uri: imageUrl }}
                        style={[styles.image, { width: cardWidth, height: cardHeight }]}
                        resizeMode="cover"
                    />
                    <Text
                        style={[
                            styles.title,
                            {
                                fontSize: IS_TV ? 16 : 12,
                                color: isFocused ? '#fff' : '#ccc',
                                fontWeight: isFocused ? 'bold' : '500',
                            },
                        ]}
                        numberOfLines={IS_TV ? 2 : 1}
                    >
                        {title}
                    </Text>
                </TouchableOpacity>
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        marginRight: IS_TV ? 16 : 12,
        marginBottom: IS_TV ? 8 : 0,
    },
    focusRing: {
        padding: 2,
        overflow: 'visible',
    },
    touchable: {},
    image: {
        borderRadius: IS_TV ? 10 : 8,
        backgroundColor: '#222',
        marginBottom: 6,
    },
    title: {
        paddingHorizontal: 2,
    },
});
