import React from 'react';
import { View, Image, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { HText } from './base/HText';
import { HButton } from './base/HButton';
import { MediaItem } from './ContentCard';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HERO_HEIGHT = Platform.OS === 'android' ? 480 : 520;

interface FeaturedHeroProps {
    item: MediaItem;
    type: 'movie' | 'tv';
}

/**
 * Mobile adaptation of the webapp HeroHeader.
 * Matches: curved bottom via gradient fade, centered content block,
 * HPRIME branding, "Stream Now" pill button in #e50914.
 */
export function FeaturedHero({ item, type }: FeaturedHeroProps) {
    const router = useRouter();

    // Use backdrop (like the webapp) for cinematic wide shots
    const imagePath = item.backdrop_path || item.poster_path;
    const imageUrl = imagePath
        ? `https://image.tmdb.org/t/p/w1280${imagePath}`
        : null;

    const handlePlay = () => {
        router.push(`/media/${item.id}?type=${type}&title=${encodeURIComponent(item.title || item.name || '')}`);
    };

    return (
        <View style={{ width: SCREEN_WIDTH, height: HERO_HEIGHT, backgroundColor: '#000' }}>
            {/* Backdrop Image */}
            {imageUrl && (
                <Image
                    source={{ uri: imageUrl }}
                    style={{ width: SCREEN_WIDTH, height: HERO_HEIGHT, position: 'absolute' }}
                    resizeMode="cover"
                />
            )}

            {/* Webapp gradient layer 1: top darken for status bar */}
            <LinearGradient
                colors={['rgba(0,0,0,0.85)', 'rgba(0,0,0,0.4)', 'transparent']}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120 }}
            />

            {/* Webapp gradient layer 2: bottom fade to #000 (mimics the CSS mask-image) */}
            <LinearGradient
                colors={[
                    'transparent',
                    'rgba(0,0,0,0.008)',
                    'rgba(0,0,0,0.075)',
                    'rgba(0,0,0,0.21)',
                    'rgba(0,0,0,0.39)',
                    'rgba(0,0,0,0.53)',
                    'rgba(0,0,0,0.60)',
                    '#000000',
                ]}
                locations={[0, 0.33, 0.5, 0.6, 0.7, 0.8, 0.9, 1]}
                style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: HERO_HEIGHT * 0.65 }}
            />

            {/* Webapp gradient layer 3: left-side diagonal darken (55deg) */}
            <LinearGradient
                colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.35)', 'transparent']}
                start={{ x: 0, y: 1 }}
                end={{ x: 0.5, y: 0 }}
                style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: HERO_HEIGHT * 0.7 }}
            />

            {/* Content Block — centered like the webapp hero-header */}
            <View style={{
                position: 'absolute',
                bottom: 40,
                left: 0,
                right: 0,
                alignItems: 'center',
                paddingHorizontal: 24,
            }}>
                {/* HPRIME branding text (matches webapp logo placement) */}
                <HText
                    variant="tiny"
                    color="#e50914"
                    bold
                    style={{ letterSpacing: 4, marginBottom: 8, textTransform: 'uppercase' }}
                >
                    HPRIME
                </HText>

                {/* Title — large, centered, bold (matches webapp h1) */}
                <HText
                    variant="h1"
                    align="center"
                    bold
                    style={{
                        fontSize: 32,
                        lineHeight: 36,
                        fontWeight: '900',
                        letterSpacing: -0.5,
                        marginBottom: 12,
                        textShadowColor: 'rgba(0,0,0,0.8)',
                        textShadowOffset: { width: 0, height: 2 },
                        textShadowRadius: 10,
                    }}
                >
                    {item.title || item.name}
                </HText>

                {/* Tagline / overview — like webapp's subtitle text */}
                {item.overview && (
                    <HText
                        variant="body"
                        color="rgba(255,255,255,0.6)"
                        align="center"
                        numberOfLines={2}
                        style={{ fontSize: 13, lineHeight: 18, marginBottom: 20, maxWidth: '85%' }}
                    >
                        {item.overview}
                    </HText>
                )}

                {/* "Stream Now" pill button — matches webapp's #e50914 rounded-full CTA */}
                <HButton
                    title="Stream Now"
                    onPress={handlePlay}
                    icon={<Ionicons name="play" size={16} color="#fff" />}
                    style={{
                        backgroundColor: '#e50914',
                        borderRadius: 100,
                        height: 44,
                        width: 180,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                    textColor="#fff"
                />
            </View>
        </View>
    );
}
