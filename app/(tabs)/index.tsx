import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, RefreshControl, View, StatusBar, StyleSheet } from 'react-native';
import { ContentRow } from '../../components/ContentRow';
import { FeaturedHero } from '../../components/FeaturedHero';
import { CategoryScroll } from '../../components/CategoryScroll';
import { Top10Row } from '../../components/Top10Row';
import { MediaItem } from '../../components/ContentCard';
import { HText } from '../../components/base/HText';
import { api } from '../../lib/api';
import { useAppConfig } from '../../hooks/useAppConfig';
import { useTVRemote } from '../../hooks/useTVRemote';
import { LinearGradient } from 'expo-linear-gradient';

export default function HomeScreen() {
    const { config } = useAppConfig();
    useTVRemote({ isRoot: true });
    const [refreshing, setRefreshing] = useState(false);

    const [continueWatching, setContinueWatching] = useState<MediaItem[]>([]);
    const [trendingMovies, setTrendingMovies] = useState<MediaItem[]>([]);
    const [trendingTv, setTrendingTv] = useState<MediaItem[]>([]);
    const [recentlyWatched, setRecentlyWatched] = useState<MediaItem[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const [cwRes, rwRes] = await Promise.all([
                api.get('/v1/user/continue-watching').catch(() => ({ data: [] })),
                api.get('/v1/user/recently-watched').catch(() => ({ data: [] }))
            ]);

            setContinueWatching(cwRes.data || []);
            setRecentlyWatched(rwRes.data || []);

            const workerBase = 'https://content-proxy.v1b3-content.workers.dev';

            const [moviesRes, tvRes] = await Promise.all([
                fetch(`${workerBase}/trending/movie/week`).then(r => r.json()).catch(() => ({ results: [] })),
                fetch(`${workerBase}/trending/tv/week`).then(r => r.json()).catch(() => ({ results: [] }))
            ]);

            const normalizeItems = (items: any[]) => items.map((item: any) => ({
                ...item,
                poster_path: item.posterPath || item.poster_path,
                backdrop_path: item.backdropPath || item.backdrop_path,
                title: item.title || item.name,
            }));

            const movieResults = moviesRes.results || [];
            const tvResults = tvRes.results || [];

            setTrendingMovies(normalizeItems(movieResults));
            setTrendingTv(normalizeItems(tvResults));
        } catch (e) {
            console.error("Home fetch error:", e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (config) fetchData();
    }, [config]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData();
    }, [config]);

    const isEmpty = !loading &&
        continueWatching.length === 0 &&
        trendingMovies.length === 0 &&
        trendingTv.length === 0;

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {/* Floating Header — matches webapp's absolute top-0 header with gradient */}
            <View style={styles.floatingHeader}>
                <LinearGradient
                    colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0.5)', 'transparent']}
                    style={StyleSheet.absoluteFill}
                />
                <View style={styles.headerContent}>
                    {/* HPRIME brand text (matches webapp logo in header) */}
                    <HText
                        variant="h3"
                        color="#e50914"
                        bold
                        style={{ fontSize: 20, letterSpacing: 1 }}
                    >
                        HPRIME
                    </HText>
                </View>
                <CategoryScroll />
            </View>

            <ScrollView
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#e50914"
                        colors={["#e50914"]}
                        progressViewOffset={100}
                    />
                }
            >
                {isEmpty ? (
                    <View style={styles.emptyState}>
                        <HText variant="h2" align="center" style={{ marginBottom: 12 }}>
                            Hprime
                        </HText>
                        <HText variant="body" align="center" color="#b3b3b3">
                            The Entire World of Cinema, All in One Place.
                        </HText>
                        <HText variant="body" align="center" color="#666" style={{ marginTop: 8 }}>
                            Pull down to refresh and discover content.
                        </HText>
                    </View>
                ) : (
                    <View>
                        {/* Hero — full-bleed like the webapp */}
                        {trendingMovies.length > 0 && (
                            <FeaturedHero item={trendingMovies[0]} type="movie" />
                        )}

                        {/* Content Rows — stacked like webapp's browse-client */}
                        <View style={styles.contentSection}>
                            {continueWatching.length > 0 && (
                                <ContentRow title="Continue Watching" items={continueWatching} loading={loading} />
                            )}

                            <ContentRow
                                title="Trending Movies"
                                items={trendingMovies.slice(1)}
                                type="movie"
                                loading={loading}
                            />

                            <Top10Row title="Top 10 Today" items={trendingMovies} type="movie" />

                            <ContentRow
                                title="Trending TV Shows"
                                items={trendingTv}
                                type="tv"
                                loading={loading}
                            />

                            {recentlyWatched.length > 0 && (
                                <ContentRow title="Recently Watched" items={recentlyWatched} loading={loading} />
                            )}
                        </View>
                    </View>
                )}

                {/* Bottom spacing for tab bar */}
                <View style={{ height: 80 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    floatingHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        paddingTop: 48,
        paddingBottom: 12,
    },
    headerContent: {
        paddingHorizontal: 16,
        marginBottom: 10,
    },
    scrollView: {
        flex: 1,
    },
    emptyState: {
        flex: 1,
        padding: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 200,
    },
    contentSection: {
        marginTop: -16, // Pull content up slightly to overlap hero fade
        paddingBottom: 24,
    },
});
