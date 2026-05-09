import React from 'react';
import { ScrollView, TouchableOpacity, View, StyleSheet } from 'react-native';
import { HText } from './base/HText';

const CATEGORIES = [
    'TV Shows',
    'Movies',
    'Anime',
    'My List',
];

/**
 * CategoryScroll — matches the webapp SiteHeader navigation style.
 * Pill-style buttons with transparent bg + subtle white border,
 * overlaid on top of the hero content.
 */
export function CategoryScroll() {
    return (
        <View style={styles.container}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                        key={cat}
                        style={styles.pill}
                        activeOpacity={0.7}
                    >
                        <HText
                            variant="body"
                            color="#fff"
                            bold
                            style={styles.pillText}
                        >
                            {cat}
                        </HText>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    scrollContent: {
        paddingHorizontal: 16,
        gap: 8,
    },
    pill: {
        height: 32,
        paddingHorizontal: 16,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.20)',
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pillText: {
        fontSize: 13,
    },
});
