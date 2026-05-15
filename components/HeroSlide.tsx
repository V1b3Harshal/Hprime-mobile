import React, { useState, useEffect } from 'react';
import {
    View, Image, StyleSheet, Dimensions,
    TouchableOpacity, Platform, Share
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, MediaItem } from '../lib/api';
import { Colors, S, R, Shadows } from '../constants/Theme';
import { HText } from './base/HText';
import { formatPremiumDate } from '../utils/date';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface HeroSlideProps {
    item: MediaItem;
    type?: 'movie' | 'tv';
    height: number;
    index?: number;
    onPlay?: () => void;
}

export function HeroSlide({ item, type, height, index = 0, onPlay }: HeroSlideProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [isFavorite, setIsFavorite] = useState(item.is_favorite ?? false);

    useEffect(() => {
        setIsFavorite(item.is_favorite ?? false);
    }, [item.is_favorite]);

    const mediaType = type || item.content_type || (item.media_type as any) || 'movie';
    const id = item.content_id || item.id;
    const title = item.title || item.name || 'Untitled';

    const { mutate: toggleFavorite, isPending } = useMutation({
        mutationFn: async () => {
            const posterPath = item.poster_path || '';
            return api.post(`/v1/user/favorites/${id}`, {
                contentType: mediaType,
                title,
                posterPath,
            });
        },
        onMutate: async () => {
            await queryClient.cancelQueries({ queryKey: ['homeContent'] });
            setIsFavorite(prev => !prev);
        },
        onError: (err) => {
            console.warn('[HeroSlide] Failed to toggle favorite:', err);
            setIsFavorite(item.is_favorite ?? false);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['homeContent'] });
        }
    });

    const handleShare = async () => {
        try {
            const url = `https://hprime.app/media/${id}?type=${mediaType}`;
            await Share.share({
                message: `Check out ${title} on Hprime!`,
                url: Platform.OS === 'ios' ? url : undefined,
                title: title,
            });
        } catch (error) {
            console.error('Sharing error:', error);
        }
    };

    const isDetailView = !!onPlay;
    const buttonLabel = isDetailView ? "Play Now" : "Watch Now";

    const handleMainAction = () => {
        if (isDetailView) {
            onPlay?.();
        } else {
            router.push({
                pathname: '/media/[id]',
                params: { id: id.toString(), type: mediaType }
            });
        }
    };

    const imageUrl = item.backdrop_path
        ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`
        : item.poster_path
        ? `https://image.tmdb.org/t/p/w780${item.poster_path}`
        : 'https://via.placeholder.com/1280x720?text=No+Image';

    // Normalize metadata for year and rating
    const rawReleaseDate = item.release_date || item.first_air_date || (item as any).releaseDate || (item as any).firstAirDate || '';
    const premiumDate = formatPremiumDate(rawReleaseDate);
    const year = rawReleaseDate.slice(0, 4);
    
    const voteAverage = item.vote_average || (item as any).voteAverage || 0;
    const rating = voteAverage > 0 ? voteAverage.toFixed(1) : null;

    return (
        <View
            style={[
                styles.slide,
                { height },
            ]}
        >
            <Image
                source={{ uri: imageUrl }}
                style={styles.image}
                resizeMode="cover"
            />

            {/* Cinematic Gradient Masks */}
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,1)', '#000']}
                locations={[0.1, 0.4, 0.8, 1]}
                style={StyleSheet.absoluteFillObject}
            />
            
            <LinearGradient
                colors={['rgba(0,0,0,0.6)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 0.8, y: 0.5 }}
                style={[StyleSheet.absoluteFillObject, { width: '80%' }]}
            />

            {/* Custom Dissolving Border System */}
            <View style={styles.topBorder} />
            <LinearGradient
                colors={['rgba(255,255,255,0.12)', 'transparent']}
                locations={[0, 0.4]}
                style={styles.sideBorderLeft}
            />
            <LinearGradient
                colors={['rgba(255,255,255,0.12)', 'transparent']}
                locations={[0, 0.4]}
                style={styles.sideBorderRight}
            />

            {/* Floating Content Overlay */}
            <View style={styles.infoContainer}>
                {/* Brand Logo/Title */}
                <View style={{ marginBottom: 12 }}>
                    {item.logo_path ? (
                        <Image
                            source={{ uri: `https://image.tmdb.org/t/p/w500${item.logo_path}` }}
                            style={styles.logoImage}
                            resizeMode="contain"
                        />
                    ) : (
                        <HText variant="h1" style={styles.title} numberOfLines={2}>{title}</HText>
                    )}
                </View>

                {/* Metadata Row (Date, Rating, Quality) */}
                <View style={styles.metaRow}>
                    {premiumDate !== 'TBA' ? (
                        <View style={[styles.metaBadge, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                            <Ionicons name="calendar-outline" size={10} color="rgba(255,255,255,0.6)" style={{ marginRight: 4 }} />
                            <HText variant="tiny" color="rgba(255,255,255,0.9)" bold>{premiumDate}</HText>
                        </View>
                    ) : year ? (
                        <View style={styles.metaBadge}>
                            <HText variant="caption" color="rgba(255,255,255,0.8)" bold>{year}</HText>
                        </View>
                    ) : null}
                    
                    {rating ? (
                        <View style={[styles.metaBadge, { backgroundColor: 'rgba(255, 184, 0, 0.15)' }]}>
                            <Ionicons name="star" size={10} color={Colors.ratingGold} style={{ marginRight: 4 }} />
                            <HText variant="tiny" color={Colors.ratingGold} bold>{rating}</HText>
                        </View>
                    ) : null}

                    <View style={[styles.metaBadge, { borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1, backgroundColor: 'transparent' }]}>
                        <HText variant="tiny" color="rgba(255,255,255,0.5)" bold>HD</HText>
                    </View>
                </View>

                {/* Blurb */}
                <HText variant="body" color="rgba(255,255,255,0.7)" numberOfLines={2} style={styles.overview}>
                    {item.overview}
                </HText>

                {/* Actions */}
                <View style={styles.actions}>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleMainAction} 
                        style={styles.playButton}
                    >
                        <Ionicons name={isDetailView ? "play" : "play-circle-outline"} size={22} color="#000" />
                        <HText variant="subtitle" color="#000" bold style={{ fontFamily: 'NetflixSans-Bold' }}>{buttonLabel}</HText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => toggleFavorite()} 
                        style={styles.actionIconBtn}
                        disabled={isPending}
                    >
                        <View style={styles.iconShadow}>
                            <Ionicons 
                                name={isFavorite ? "heart" : "heart-outline"} 
                                size={28} 
                                color={isFavorite ? Colors.red : "#fff"} 
                            />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={handleShare} 
                        style={styles.actionIconBtn}
                    >
                        <View style={styles.iconShadow}>
                            <Ionicons name="share-social-outline" size={24} color="#fff" />
                        </View>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    slide: {
        width: '100%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderBottomLeftRadius: R.card,
        borderBottomRightRadius: R.card,
        overflow: 'hidden',
        backgroundColor: '#000',
        ...Shadows.l3,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    infoContainer: {
        position: 'absolute',
        bottom: 30, 
        left: S.lg,
        right: S.lg,
        height: '50%',
        justifyContent: 'flex-end',
        alignItems: 'flex-start',
    },
    logoImage: {
        width: 160, 
        height: 60,
    },
    title: {
        fontSize: 24,
        color: '#fff',
        textAlign: 'left',
        fontFamily: 'NetflixSans-Bold',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },
    metaBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
    },
    overview: {
        fontSize: 12,
        lineHeight: 16,
        marginBottom: 16,
        textAlign: 'left',
        opacity: 0.7,
        maxWidth: '85%',
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    playButton: {
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: R.pill,
        gap: 6,
        ...Shadows.l2,
    },
    actionIconBtn: {
        width: 48,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconShadow: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 1,
                shadowRadius: 4,
            },
            android: { elevation: 4 },
            web: {
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.8))',
            } as any,
        }),
    },
    topBorder: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 28,
        borderTopWidth: 2,
        borderLeftWidth: 1.5,
        borderRightWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.12)',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        zIndex: 10,
    },
    sideBorderLeft: {
        position: 'absolute',
        top: 28,
        left: 0,
        width: 1.5,
        bottom: 0,
        zIndex: 10,
    },
    sideBorderRight: {
        position: 'absolute',
        top: 28,
        right: 0,
        width: 1.5,
        bottom: 0,
        zIndex: 10,
    },
});
