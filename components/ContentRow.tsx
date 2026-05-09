import React from 'react';
import { View, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { ContentCard, MediaItem } from './ContentCard';
import { IS_TV, TV } from '../hooks/useTVDetection';
import { HText } from './base/HText';

interface ContentRowProps {
    title: string;
    items: MediaItem[];
    type?: 'movie' | 'tv';
    loading?: boolean;
}

/**
 * ContentRow — matches webapp's SwiperRow:
 * - Title in #e5e5e5 (slightly off-white, not pure white)
 * - Horizontal scroll with edge padding
 * - Netflix 4vw side padding adapted to mobile (16px)
 */
export function ContentRow({ title, items, type, loading }: ContentRowProps) {
    if (loading) {
        return (
            <View style={styles.container}>
                <HText
                    variant="subtitle"
                    color="#e5e5e5"
                    bold
                    style={[styles.title, IS_TV && { marginLeft: TV.sidebarWidth + 24, fontSize: 22 }]}
                >
                    {title}
                </HText>
                <View style={[styles.loadingContainer, { height: IS_TV ? TV.cardHeight : 185 }]}>
                    <ActivityIndicator color="#e50914" />
                </View>
            </View>
        );
    }

    if (!items || items.length === 0) return null;

    return (
        <View style={styles.container}>
            {/* Row Title — webapp uses h2 with text-white, gap-3 */}
            <HText
                variant="subtitle"
                color="#e5e5e5"
                bold
                style={[styles.title, IS_TV && { marginLeft: TV.sidebarWidth + 24, fontSize: 22 }]}
            >
                {title}
            </HText>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    IS_TV && { paddingHorizontal: TV.sidebarWidth + 24 },
                ]}
            >
                {items.map((item, index) => (
                    <ContentCard
                        key={`${item.id}-${index}`}
                        item={item}
                        type={type}
                        autoFocus={IS_TV && index === 0}
                        index={index}
                    />
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 24, // webapp uses mt-6 (24px)
    },
    title: {
        fontSize: 18,
        marginLeft: 16,
        marginBottom: 10,
    },
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingVertical: 4,
    },
});
