import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    View, StyleSheet, Animated, 
    Dimensions, ActivityIndicator, StatusBar, Platform, useWindowDimensions
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useAppConfig } from '../../hooks/useAppConfig';
import { api } from '../../lib/api';
import { HeroSlide } from '../../components/HeroSlide';
import { TopHeader } from '../../components/layout/TopHeader';
import { EpisodePicker } from '../../components/EpisodePicker';
import { ContentRow } from '../../components/ContentRow';
import { FireLoader } from '../../components/FireLoader';
import { ServerPicker } from '../../components/ServerPicker';
import { useRouter } from 'expo-router';
import { Colors, S } from '../../constants/Theme';
import { TV } from '../../hooks/useTVDetection';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_WEB = Platform.OS === 'web';
const MAX_WIDTH = 1200;

export default function MediaDetailScreen() {
    const router = useRouter();
    const { id, type } = useLocalSearchParams<{ id: string; type: string }>();
    const insets = useSafeAreaInsets();
    const { width: screenWidth } = useWindowDimensions();

    const { config } = useAppConfig();
    const mediaType = (type as 'movie' | 'tv') || 'movie';
    const tmdbId = parseInt(id || '0', 10);

    const [detail, setDetail] = useState<any>(null);
    const [similar, setSimilar] = useState<any[]>([]);
    const [history, setHistory] = useState<any[]>([]);
    const [latest, setLatest] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [pickerVisible, setPickerVisible] = useState(false);
    const [playbackTarget, setPlaybackTarget] = useState<{ season?: number, episode?: number, title: string } | null>(null);
    
    const scrollY = useRef(new Animated.Value(0)).current;

    const handleWatchNow = () => {
        if (mediaType === 'movie') {
            setPlaybackTarget({ title: detail.title });
            setPickerVisible(true);
        } else {
            // TV: Find latest season, episode 1
            const latestS = detail.seasons
                ?.filter((s: any) => s.season_number > 0)
                .sort((a: any, b: any) => b.season_number - a.season_number)[0];
            
            if (latestS) {
                setPlaybackTarget({ 
                    season: latestS.season_number, 
                    episode: 1, 
                    title: `${detail.name} - S${latestS.season_number} E1` 
                });
                setPickerVisible(true);
            }
        }
    };

    const handleEpisodePlay = (s: number, e: number) => {
        setPlaybackTarget({ 
            season: s, 
            episode: e, 
            title: `${detail.name} - S${s} E${e}` 
        });
        setPickerVisible(true);
    };

    const handleServerSelect = (providerId: string) => {
        setPickerVisible(false);
        if (!playbackTarget) return;

        router.push({
            pathname: '/media/player',
            params: {
                tmdbId: tmdbId.toString(),
                mediaType,
                season: playbackTarget.season?.toString(),
                episode: playbackTarget.episode?.toString(),
                provider: providerId,
                workerUrl: config?.workerUrl || '',
                title: playbackTarget.title,
            }
        });
    };

    const [season, setSeason] = useState<number>(1);
    const [episode, setEpisode] = useState<number>(1);

    useEffect(() => {
        if (!tmdbId) return;

        const fetchData = async () => {
            setLoading(true);
            try {
                const contentProxy = 'https://content-proxy.v1b3-content.workers.dev';
                
                // Construct a more reliable "Latest Popular" URL based on type
                const latestUrl = mediaType === 'movie' 
                    ? `${contentProxy}/movie/now_playing`
                    : `${contentProxy}/tv/on_the_air`;

                const [detailRes, historyRes, latestRes] = await Promise.allSettled([
                    fetch(`${contentProxy}/${mediaType}/${tmdbId}`).then(r => r.json()),
                    api.get('/v1/user/recently-watched'),
                    fetch(latestUrl).then(r => r.json())
                ]);

                if (detailRes.status === 'fulfilled') {
                    const detailData = detailRes.value.data || detailRes.value;
                    const mappedDetail = {
                        ...detailData,
                        content_id: detailData.id,
                        content_type: mediaType,
                        title: detailData.title || detailData.name,
                        name: detailData.name || detailData.title,
                        backdrop_path: detailData.backdropPath || detailData.backdrop_path,
                        poster_path: detailData.posterPath || detailData.poster_path,
                        logo_path: detailData.logoPath || detailData.logo_path,
                        vote_average: detailData.voteAverage || detailData.vote_average,
                        release_date: detailData.releaseDate || detailData.release_date,
                        first_air_date: detailData.firstAirDate || detailData.first_air_date,
                        overview: detailData.overview,
                    };
                    setDetail(mappedDetail);
                    setSimilar(detailData.similar?.results || detailData.recommendations?.results || []);

                    if (mediaType === 'tv' && mappedDetail.seasons) {
                        const latestSeason = mappedDetail.seasons
                            .filter((s: any) => s.season_number > 0)
                            .sort((a: any, b: any) => b.season_number - a.season_number)[0];
                        if (latestSeason) {
                            setSeason(latestSeason.season_number);
                        }
                    }
                }

                if (historyRes.status === 'fulfilled') {
                    setHistory(historyRes.value.data || []);
                }

                if (latestRes.status === 'fulfilled') {
                    setLatest(latestRes.value.data?.results || latestRes.value.results || []);
                }
            } catch (e) {
                console.error('Fetch error:', e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [tmdbId, mediaType]);

    const heroHeight = TV.heroHeight + 40;
    const topPadding = insets.top + 60 + 12;

    const rows = useMemo(() => {
        const data: any[] = [];
        if (similar.length > 0) {
            data.push({
                type: 'row',
                title: "More Like This",
                items: similar.map(s => ({
                    ...s,
                    id: s.id,
                    title: s.title || s.name,
                    poster_path: s.posterPath || s.poster_path,
                    content_type: (s.type as any) || mediaType,
                }))
            });
        }
        if (history.length > 0) {
            data.push({
                type: 'row',
                title: "Watch Again",
                items: history.map(h => ({
                    ...h,
                    id: h.content_id || h.id,
                    title: h.title,
                    poster_path: h.poster_path,
                    content_type: h.content_type,
                }))
            });
        }
        if (latest.length > 0) {
            data.push({
                type: 'row',
                title: mediaType === 'movie' ? "Latest Movies" : "Latest TV Shows",
                items: latest.map(l => ({
                    ...l,
                    id: l.id,
                    title: l.title || l.name,
                    poster_path: l.poster_path || l.posterPath,
                    content_type: mediaType,
                }))
            });
        }
        return data;
    }, [similar, history, latest, mediaType]);

    const renderRow = useCallback(({ item }: { item: any }) => (
        <View style={styles.section}>
            <ContentRow
                title={item.title}
                items={item.items}
                type={item.type === 'row' ? undefined : item.mediaType}
            />
        </View>
    ), []);

    const ListHeader = useMemo(() => {
        if (!detail) return null;
        const heroHeight = TV.heroHeight + 40;
        const topPadding = insets.top + 60 + 12;

        return (
            <View style={IS_WEB ? { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' } : { width: screenWidth }}>
                <View style={[styles.heroWrap, { height: heroHeight, marginTop: topPadding }]}>
                    <HeroSlide 
                        item={detail} 
                        type={mediaType} 
                        height={heroHeight}
                        onPlay={handleWatchNow}
                    />
                </View>

                <View style={styles.contentArea}>
                    <View style={[
                        styles.upperContent,
                        { minHeight: mediaType === 'tv' ? 280 : 0 }
                    ]}>
                        {mediaType === 'tv' && detail.seasons && (
                            <View style={styles.section}>
                                <EpisodePicker
                                    tmdbId={tmdbId}
                                    seasons={detail.seasons}
                                    currentSeason={season}
                                    currentEpisode={episode}
                                    onSelect={(s, e) => {
                                        setSeason(s);
                                        setEpisode(e);
                                        handleEpisodePlay(s, e);
                                    }}
                                />
                            </View>
                        )}
                    </View>
                    
                    <View style={styles.lowerContentHeader}>
                        <View style={styles.rowsTopBorder} />
                    </View>
                </View>
            </View>
        );
    }, [detail, mediaType, season, episode, screenWidth, insets.top]);

    if (loading || !detail) {
        return (
            <View style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <FireLoader />
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <TopHeader scrollY={scrollY} />

            <FlashList
                data={rows}
                renderItem={renderRow}
                ListHeaderComponent={ListHeader}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: false }
                )}
                contentContainerStyle={{
                    paddingBottom: insets.bottom + 100,
                    backgroundColor: Colors.surface,
                }}
                showsVerticalScrollIndicator={false}
            />

            <ServerPicker
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                onSelect={handleServerSelect}
                title="Select Server"
                subtitle={playbackTarget?.title}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: Colors.bg,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: Colors.bg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        // No static bottom padding, handled by lowerContent dynamic padding
    },
    heroWrap: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: S.lg,
    },
    contentArea: {
        marginTop: -40, // Hero overlap
    },
    upperContent: {
        backgroundColor: 'rgba(255,255,255,0.02)',
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        paddingTop: 32,
        paddingBottom: 32,
        // minHeight handled dynamically in component
    },
    lowerContent: {
        backgroundColor: Colors.surface, // Different BG color for separation
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        paddingTop: 24,
        // paddingBottom handled dynamically in component
        marginTop: -16, // Slight overlap for the curve effect
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    lowerContentHeader: {
        width: '100%',
        paddingVertical: 10,
    },
    rowsTopBorder: {
        height: 4,
        width: 32,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 16,
    },
    section: {
        width: '100%',
    },
});
