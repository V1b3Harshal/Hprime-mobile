import React from 'react';
import { TouchableOpacity, Image, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { IS_TV, TV } from '../hooks/useTVDetection';
import { TVFocusableCard } from './tv/TVFocusableCard';

export interface MediaItem {
    id: number | string;
    title?: string;
    name?: string;
    poster_path?: string;
    backdrop_path?: string;
    vote_average?: number;
    content_id?: number;
    content_type?: 'movie' | 'tv';
    media_type?: string;
    overview?: string;
    release_date?: string;
    first_air_date?: string;
    vote_count?: number;
}

interface ContentCardProps {
    item: MediaItem;
    type?: 'movie' | 'tv';
    width?: number;
    height?: number;
    autoFocus?: boolean;
    index?: number;
}

/**
 * ContentCard — matches the webapp's MediaCard:
 * - aspect-ratio 5/7
 * - rounded-[16px]
 * - ring-1 ring-white/10 inset border
 * - bg-[#232323] placeholder
 */
export function ContentCard({ item, type, width, height, autoFocus, index }: ContentCardProps) {
    if (IS_TV) {
        return (
            <TVFocusableCard
                item={item}
                type={type}
                width={width || TV.cardWidth}
                height={height || TV.cardHeight}
                autoFocus={autoFocus}
                index={index}
            />
        );
    }

    const router = useRouter();
    const mediaType = type || item.content_type || 'movie';
    const id = item.content_id || item.id;
    const imageUrl = item.poster_path
        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
        : null;

    const cardWidth = width || 132;
    const cardHeight = height || Math.round(cardWidth * (7 / 5)); // 5:7 aspect ratio like webapp

    return (
        <TouchableOpacity
            style={[styles.card, { width: cardWidth, marginRight: 8 }]}
            onPress={() => router.push(`/media/${id}?type=${mediaType}`)}
            activeOpacity={0.85}
        >
            <View style={[styles.imageContainer, { width: cardWidth, height: cardHeight }]}>
                {imageUrl ? (
                    <Image
                        source={{ uri: imageUrl }}
                        style={styles.image}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={styles.placeholder} />
                )}
                {/* Inset ring border — matches webapp's ring-1 ring-white/10 */}
                <View style={styles.insetBorder} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        // Matches webapp shadow
    },
    imageContainer: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#232323',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    placeholder: {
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
