import React, { useMemo } from 'react';
import {
    View, StyleSheet, useWindowDimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MediaItem } from '../lib/api';
import { TV } from '../hooks/useTVDetection';
import { S } from '../constants/Theme';
import { HeroSlide } from './HeroSlide';

interface HeroCarouselProps {
    items: MediaItem[];
    type?: 'movie' | 'tv';
}

export function HeroCarousel({ items, type }: HeroCarouselProps) {
    const insets = useSafeAreaInsets();
    
    // Select a random item from trending
    const featuredItem = useMemo(() => {
        if (!items || items.length === 0) return null;
        // Restrict to top 5, since useHomeContent only enriches logos for the top 5 to optimize network
        const randomIndex = Math.floor(Math.random() * Math.min(items.length, 5));
        return items[randomIndex];
    }, [items]);

    if (!featuredItem) return null;

    const heroHeight = TV.heroHeight + 40;
    const topPadding = insets.top + 60 + 12; // Increased padding from top

    return (
        <View style={[styles.container, { height: heroHeight, marginTop: topPadding, marginBottom: S.md }]}>
            <View style={styles.slideWrapper}>
                <HeroSlide
                    item={featuredItem}
                    type={type}
                    height={heroHeight}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    slideWrapper: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: S.lg,
    },
});
