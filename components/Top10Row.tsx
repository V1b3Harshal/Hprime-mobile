import React from 'react';
import { View, ScrollView, Image, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { MediaItem } from './ContentCard';
import { HText } from './base/HText';
import { useRouter } from 'expo-router';

interface Top10RowProps {
    title: string;
    items: MediaItem[];
    type?: 'movie' | 'tv';
}

const CARD_WIDTH = 130;
const CARD_HEIGHT = Math.round(CARD_WIDTH * (7 / 5)); // 5:7 aspect ratio

/**
 * Top10Row — matches the webapp's TrendingSlider:
 * - Large outlined stroke numbers (webapp uses -webkit-text-stroke)
 * - Poster cards with 5:7 ratio and 16px radius
 * - Numbers positioned to overlap the card from the left
 */
export function Top10Row({ title, items, type }: Top10RowProps) {
    const router = useRouter();

    if (!items || items.length === 0) return null;

    return (
        <View style={styles.container}>
            {/* Title — matches webapp h2 styling */}
            <HText
                variant="subtitle"
                color="#e5e5e5"
                bold
                style={styles.title}
            >
                {title}
            </HText>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {items.slice(0, 10).map((item, index) => {
                    const mediaType = type || (item as any).content_type || 'movie';
                    const id = (item as any).content_id || item.id;
                    const imageUrl = item.poster_path
                        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
                        : null;

                    return (
                        <TouchableOpacity
                            key={`top10-${item.id}`}
                            style={styles.itemContainer}
                            onPress={() => router.push(`/media/${id}?type=${mediaType}`)}
                            activeOpacity={0.85}
                        >
                            {/* The Number — matches webapp .top-10-number */}
                            <View style={styles.numberContainer}>
                                <Text style={styles.number}>
                                    {index + 1}
                                </Text>
                            </View>

                            {/* The Poster — matches webapp MediaCard */}
                            <View style={styles.posterContainer}>
                                {imageUrl ? (
                                    <Image
                                        source={{ uri: imageUrl }}
                                        style={styles.posterImage}
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View style={styles.posterPlaceholder} />
                                )}
                                {/* Inset border ring */}
                                <View style={styles.insetBorder} />
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 24,
    },
    title: {
        fontSize: 18,
        marginLeft: 16,
        marginBottom: 10,
    },
    scrollContent: {
        paddingLeft: 40, // Extra left space for numbers
        paddingRight: 16,
        paddingVertical: 4,
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        marginRight: 12,
        width: CARD_WIDTH + 40,
        height: CARD_HEIGHT,
    },
    numberContainer: {
        position: 'absolute',
        left: -8,
        bottom: -4,
        zIndex: 1,
    },
    number: {
        fontSize: 96,
        fontWeight: '900',
        lineHeight: 96,
        color: '#000',
        // RN doesn't support -webkit-text-stroke, so we use text shadow to simulate it
        textShadowColor: 'rgba(255,255,255,0.6)',
        textShadowOffset: { width: 1, height: 0 },
        textShadowRadius: 2,
        includeFontPadding: false,
    },
    posterContainer: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#232323',
        marginLeft: 24,
    },
    posterImage: {
        width: '100%',
        height: '100%',
    },
    posterPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#1e1e1e',
    },
    insetBorder: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.10)',
    },
});
