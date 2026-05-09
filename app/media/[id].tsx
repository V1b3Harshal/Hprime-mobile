import React, { useState, useEffect } from 'react';
import {
    View, Image, ScrollView, TouchableOpacity,
    Dimensions, ActivityIndicator, StatusBar
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppConfig } from '../../hooks/useAppConfig';
import { IS_TV, TV } from '../../hooks/useTVDetection';
import { api } from '../../lib/api';
import { ProviderSelector } from '../../components/ProviderSelector';
import { EpisodePicker } from '../../components/EpisodePicker';
import { ContentRow } from '../../components/ContentRow';
import { HText } from '../../components/base/HText';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PLAYER_HEIGHT = (SCREEN_WIDTH * 9) / 16; // 16:9 aspect

interface TmdbDetail {
    id: number;
    title?: string;
    name?: string;
    overview?: string;
    posterPath?: string;
    backdropPath?: string;
    voteAverage?: number;
    releaseDate?: string;
    firstAirDate?: string;
    runtime?: number;
    numberOfSeasons?: number;
    genres?: { id: number; name: string }[];
    seasons?: { id: number; name: string; season_number: number; episode_count: number }[];
    similar?: { results: SimilarResult[] };
    recommendations?: { results: SimilarResult[] };
}

interface SimilarResult {
    id: number;
    title?: string;
    name?: string;
    posterPath?: string;
    type?: string;
}

export default function MediaDetailScreen() {
    const { id, type } = useLocalSearchParams<{ id: string; type: string }>();
    const router = useRouter();
    const { config } = useAppConfig();

    const [detail, setDetail] = useState<TmdbDetail | null>(null);
    const [similar, setSimilar] = useState<SimilarResult[]>([]);
    const [loading, setLoading] = useState(true);

    const [isFavorite, setIsFavorite] = useState(false);
    const [favLoading, setFavLoading] = useState(false);
    const [provider, setProvider] = useState<string>('vidapi');
    const [season, setSeason] = useState<number>(1);
    const [episode, setEpisode] = useState<number>(1);

    const mediaType = (type as 'movie' | 'tv') || 'movie';
    const tmdbId = parseInt(id || '0', 10);
    const providers = config?.providers || {
        peachify: { active: true, mode: 'direct' as const },
        embedmaster: { active: true, mode: 'direct' as const },
        vidapi: { active: true, mode: 'proxy' as const }
    };

    useEffect(() => {
        if (!tmdbId) return;

        const fetchDetail = async () => {
            setLoading(true);
            try {
                const contentProxy = 'https://content-proxy.v1b3-content.workers.dev';
                const detailRes = await fetch(`${contentProxy}/${mediaType}/${tmdbId}`).then(r => r.json());

                const detailData = detailRes.data || detailRes;
                setDetail(detailData);

                const simItems = detailData.similar?.results || detailData.recommendations?.results || [];
                setSimilar(simItems);

                const firstActive = Object.entries(providers).find(([_, v]) => v.active);
                if (firstActive) setProvider(firstActive[0]);
            } catch (e) {
                console.error('Detail fetch error:', e);
            } finally {
                setLoading(false);
            }
        };

        fetchDetail();
    }, [tmdbId, mediaType]);

    useEffect(() => {
        if (!tmdbId) return;
        api.get(`/v1/user/favorites`).then(res => {
            if (res.data) {
                const found = res.data.some((f: { content_id: number }) => f.content_id === tmdbId);
                setIsFavorite(found);
            }
        }).catch(() => {});
    }, [tmdbId]);

    const handlePlay = () => {
        const displayTitle = detail?.title || detail?.name || '';
        let route = `/media/player?tmdbId=${tmdbId}&mediaType=${mediaType}&provider=${provider}&title=${encodeURIComponent(displayTitle)}`;
        if (mediaType === 'tv') {
            route += `&season=${season}&episode=${episode}`;
        }
        if (config?.workerUrl) {
            route += `&workerUrl=${encodeURIComponent(config.workerUrl)}`;
        }
        router.push(route as any);
    };

    const handleProviderChange = (newProvider: string) => {
        setProvider(newProvider);
    };

    const handleFixStream = () => {
        // Trigger a re-render or notification if needed
    };

    const handleEpisodeSelect = (newSeason: number, newEpisode: number) => {
        setSeason(newSeason);
        setEpisode(newEpisode);
    };

    const handleToggleFavorite = async () => {
        setFavLoading(true);
        try {
            const res = await api.post(`/v1/user/favorites/${tmdbId}`, {
                contentType: mediaType,
                title: detail?.title || detail?.name || '',
                posterPath: detail?.posterPath || '',
            });
            if (res.success) {
                setIsFavorite(prev => !prev);
            }
        } catch (e) {
            console.error('Favorite toggle error:', e);
        } finally {
            setFavLoading(false);
        }
    };

    if (loading || !detail) {
        return (
            <View className="flex-1 bg-black justify-center items-center">
                <Stack.Screen options={{ headerShown: false }} />
                <ActivityIndicator size="large" color="#e50914" />
            </View>
        );
    }

    const title = detail.title || detail.name || 'Unknown';
    const year = (detail.releaseDate || detail.firstAirDate || '').substring(0, 4);
    const rating = detail.voteAverage ? detail.voteAverage.toFixed(1) : 'N/A';
    const runtime = detail.runtime ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m` : '';
    const genres = detail.genres?.map(g => g.name).join(' · ') || '';
    const backdropUrl = detail.backdropPath ? `https://image.tmdb.org/t/p/w780${detail.backdropPath}` : null;
    const posterUrl = detail.posterPath ? `https://image.tmdb.org/t/p/w342${detail.posterPath}` : null;

    return (
        <View className="flex-1 bg-black">
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar barStyle="light-content" />

            <ScrollView className="flex-1" bounces={false}>
                {/* Backdrop area */}
                <View className="relative" style={{ width: SCREEN_WIDTH, height: PLAYER_HEIGHT + 60 }}>
                    {backdropUrl && (
                        <Image
                            source={{ uri: backdropUrl }}
                            className="w-full h-full"
                            resizeMode="cover"
                        />
                    )}
                    <View 
                        className="absolute inset-0 bg-transparent opacity-80" 
                        style={{ borderBottomWidth: 80, borderBottomColor: '#000' }}
                    />

                    {/* Back button */}
                    <TouchableOpacity 
                        className="absolute top-[50px] left-4 w-10 h-10 rounded-full bg-black/50 justify-center items-center" 
                        onPress={() => router.back()} 
                        // @ts-ignore
                        isTVSelectable={true}
                    >
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* Play button overlay */}
                    <TouchableOpacity 
                        className="absolute inset-0 justify-center items-center" 
                        onPress={handlePlay} 
                        // @ts-ignore
                        isTVSelectable={true} 
                        hasTVPreferredFocus={true}
                    >
                        <View 
                            className={`bg-netflix-red/85 justify-center items-center pl-1 ${IS_TV ? "w-20 h-20 rounded-[40px]" : "w-[72px] h-[72px] rounded-[36px]"}`}
                        >
                            <Ionicons name="play" size={IS_TV ? 48 : 40} color="#fff" />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Info section */}
                <View className={`px-4 pt-4 ${IS_TV ? "px-12 pt-8" : ""}`}>
                    <View className="flex-row mb-3">
                        <View className="flex-1">
                            <HText 
                                className={`font-bold mb-2 ${IS_TV ? "text-5xl mb-4" : "text-2xl"}`}
                            >
                                {title}
                            </HText>
                            <View className="flex-row items-center gap-3 mb-1">
                                {year ? <HText className="text-[#888] text-[13px]">{year}</HText> : null}
                                {rating !== 'N/A' && (
                                    <View className="flex-row items-center gap-1 bg-yellow-400/10 px-2 py-0.5 rounded-full">
                                        <Ionicons name="star" size={12} color="#ffd700" />
                                        <HText className="text-yellow-500 text-[13px] font-semibold">{rating}</HText>
                                    </View>
                                )}
                                {runtime ? <HText className="text-[#888] text-[13px]">{runtime}</HText> : null}
                                {mediaType === 'tv' && detail.numberOfSeasons && (
                                    <HText className="text-[#888] text-[13px]">
                                        {detail.numberOfSeasons} Season{detail.numberOfSeasons > 1 ? 's' : ''}
                                    </HText>
                                )}
                            </View>
                            {genres ? <HText className="text-[#666] text-[13px] mt-1">{genres}</HText> : null}
                        </View>

                        {/* Poster thumbnail next to title */}
                        {posterUrl && !IS_TV && (
                            <Image source={{ uri: posterUrl }} className="w-20 h-30 rounded-lg ml-4" resizeMode="cover" />
                        )}
                    </View>

                    {/* Action buttons */}
                    <View className="flex-row gap-3 mb-4">
                        <TouchableOpacity 
                            className={`flex-1 flex-row bg-white rounded-lg justify-center items-center gap-2 ${IS_TV ? "py-4 px-8" : "py-3"}`} 
                            onPress={handlePlay} 
                            // @ts-ignore
                            isTVSelectable={true} 
                        >
                            <Ionicons name="play" size={IS_TV ? 28 : 20} color="#000" />
                            <HText className={`text-black font-bold ${IS_TV ? "text-[22px]" : "text-base"}`}>
                                Play
                            </HText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            className="items-center justify-center px-4 gap-1"
                            onPress={handleToggleFavorite}
                            disabled={favLoading}
                            // @ts-ignore
                            isTVSelectable={true}
                        >
                            {favLoading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Ionicons
                                    name={isFavorite ? 'heart' : 'heart-outline'}
                                    size={IS_TV ? 32 : 24}
                                    color={isFavorite ? '#e50914' : '#fff'}
                                />
                            )}
                            <HText className={`text-[#aaa] ${IS_TV ? "text-base" : "text-[11px]"}`}>
                                {isFavorite ? 'Saved' : 'Save'}
                            </HText>
                        </TouchableOpacity>
                    </View>

                    {/* Overview */}
                    {detail.overview ? (
                        <HText 
                            className={`text-[#ccc] leading-5 mb-4 ${IS_TV ? "text-lg leading-7" : "text-sm"}`}
                        >
                            {detail.overview}
                        </HText>
                    ) : null}
                </View>

                {/* Provider selector */}
                <ProviderSelector
                    providers={providers}
                    currentProvider={provider}
                    onSelect={handleProviderChange}
                    onFixStream={handleFixStream}
                />

                {/* Episode picker (TV only) */}
                {mediaType === 'tv' && detail.seasons && detail.seasons.length > 0 && (
                    <EpisodePicker
                        tmdbId={tmdbId}
                        seasons={detail.seasons}
                        currentSeason={season}
                        currentEpisode={episode}
                        onSelect={handleEpisodeSelect}
                    />
                )}

                {/* Similar content */}
                {similar.length > 0 && (
                    <ContentRow
                        title="More Like This"
                        items={similar.map(s => ({
                            id: s.id,
                            title: s.title || s.name,
                            name: s.name || s.title,
                            poster_path: s.posterPath,
                            content_type: (s.type as 'movie' | 'tv') || mediaType,
                        }))}
                        type={mediaType}
                    />
                )}

                <View className="h-[60px]" />
            </ScrollView>
        </View>
    );
}
