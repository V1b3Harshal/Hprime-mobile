import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
    View, Text, Image, StyleSheet, Dimensions,
    TouchableOpacity, ScrollView, Animated
} from 'react-native';
import { useRouter } from 'expo-router';
import { MediaItem } from './ContentCard';
import { Ionicons } from '@expo/vector-icons';
import { IS_TV, TV } from '../hooks/useTVDetection';

const { width } = Dimensions.get('window');

interface HeroCarouselProps {
    items: MediaItem[];
    type?: 'movie' | 'tv';
}

export function HeroCarousel({ items, type }: HeroCarouselProps) {
    const router = useRouter();
    const scrollViewRef = useRef<ScrollView>(null);
    const [currentIndex, setCurrentIndex] = useState(0);

    if (!items || items.length === 0) return null;

    // Display top 5 items in the carousel
    const carouselItems = items.slice(0, 5);

    const handleScroll = (event: { nativeEvent: { contentOffset: { x: number } } }) => {
        const contentOffsetX = event.nativeEvent.contentOffset.x;
        const index = Math.round(contentOffsetX / width);
        setCurrentIndex(index);
    };

    // On TV, the effective width is smaller because of the sidebar
    const slideWidth = IS_TV ? width - TV.sidebarWidth : width;
    const heroHeight = TV.heroHeight;

    return (
        <View style={[styles.container, { height: heroHeight }]}>
            <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleScroll}
                scrollEventThrottle={16}
                contentContainerStyle={IS_TV ? { paddingLeft: TV.sidebarWidth } : undefined}
            >
                {carouselItems.map((item, index) => (
                    <HeroSlide
                        key={`hero-${item.id}-${index}`}
                        item={item}
                        type={type}
                        width={slideWidth}
                        height={heroHeight}
                        isActive={currentIndex === index}
                        index={index}
                    />
                ))}
            </ScrollView>

            <View style={[styles.pagination, IS_TV && styles.paginationTV]}>
                {carouselItems.map((_, index) => (
                    <View
                        key={`dot-${index}`}
                        style={[styles.dot, currentIndex === index && styles.dotActive]}
                    />
                ))}
            </View>
        </View>
    );
}

// ── Individual Hero Slide ───────────────────────────────────────────────
interface HeroSlideProps {
    item: MediaItem;
    type?: 'movie' | 'tv';
    width: number;
    height: number;
    isActive: boolean;
    index: number;
}

function HeroSlide({ item, type, width: slideWidth, height, isActive, index }: HeroSlideProps) {
    const router = useRouter();
    const [isFocused, setIsFocused] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const mediaType = type || item.content_type || 'movie';
    const id = item.content_id || item.id;
    const imageUrl = item.poster_path
        ? `https://image.tmdb.org/t/p/w780${item.poster_path}`
        : 'https://via.placeholder.com/780x400?text=No+Image';

    const handleFocus = useCallback(() => {
        setIsFocused(true);
        Animated.spring(scaleAnim, {
            toValue: IS_TV ? 1.02 : 1,
            friction: 8,
            useNativeDriver: true,
        }).start();
    }, [scaleAnim]);

    const handleBlur = useCallback(() => {
        setIsFocused(false);
        Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            useNativeDriver: true,
        }).start();
    }, [scaleAnim]);

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
                activeOpacity={IS_TV ? 1 : 0.9}
                onPress={() => router.push(`/media/${id}?type=${mediaType}`)}
                onFocus={handleFocus}
                onBlur={handleBlur}
                hasTVPreferredFocus={IS_TV && index === 0}
                isTVSelectable={true}
                accessible={true}
                accessibilityLabel={`${item.title || item.name}, featured`}
                style={[
                    styles.slide,
                    { width: slideWidth, height },
                    IS_TV && isFocused && styles.slideFocused,
                ]}
            >
                <Image
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    resizeMode="cover"
                />
                <View style={styles.gradientOverlay} />

                <View style={styles.infoContainer}>
                    <Text
                        style={[styles.title, IS_TV && styles.titleTV]}
                        numberOfLines={2}
                    >
                        {item.title || item.name}
                    </Text>
                    <View style={styles.actions}>
                        <View style={[styles.playButton, IS_TV && styles.playButtonTV]}>
                            <Ionicons name="play" size={IS_TV ? 28 : 20} color="#000" />
                            <Text style={[styles.playText, IS_TV && styles.playTextTV]}>Play</Text>
                        </View>
                        <View style={styles.moreButton}>
                            <Ionicons name="information-circle-outline" size={IS_TV ? 32 : 24} color="#fff" />
                            <Text style={[styles.moreText, IS_TV && styles.moreTextTV]}>Info</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 400,
        marginBottom: IS_TV ? 32 : 24,
    },
    slide: {
        width,
        height: 400,
    },
    slideFocused: {
        borderWidth: 3,
        borderColor: TV.focusColor,
        borderRadius: 8,
        overflow: 'hidden',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    gradientOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    infoContainer: {
        position: 'absolute',
        bottom: IS_TV ? 60 : 40,
        left: IS_TV ? 40 : 20,
        right: IS_TV ? 40 : 20,
        alignItems: IS_TV ? 'flex-start' : 'center',
    },
    title: {
        color: '#fff',
        fontSize: 28,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 16,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10
    },
    titleTV: {
        fontSize: 42,
        textAlign: 'left',
        marginBottom: 20,
    },
    actions: {
        flexDirection: 'row',
        gap: IS_TV ? 24 : 16,
        alignItems: 'center',
    },
    playButton: {
        backgroundColor: '#fff',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 8,
        borderRadius: 4,
        gap: 8,
    },
    playButtonTV: {
        paddingHorizontal: 36,
        paddingVertical: 12,
        borderRadius: 6,
    },
    playText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16,
    },
    playTextTV: {
        fontSize: 22,
    },
    moreButton: {
        alignItems: 'center',
    },
    moreText: {
        color: '#fff',
        fontSize: 12,
        marginTop: 4,
    },
    moreTextTV: {
        fontSize: 16,
    },
    pagination: {
        flexDirection: 'row',
        position: 'absolute',
        bottom: 16,
        alignSelf: 'center',
        gap: 8,
    },
    paginationTV: {
        left: TV.sidebarWidth + 40,
        bottom: 20,
        gap: 12,
    },
    dot: {
        width: IS_TV ? 10 : 6,
        height: IS_TV ? 10 : 6,
        borderRadius: IS_TV ? 5 : 3,
        backgroundColor: 'rgba(255,255,255,0.4)',
    },
    dotActive: {
        backgroundColor: '#fff',
        transform: [{ scale: 1.2 }],
    }
});
