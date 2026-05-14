import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { 
    View, TouchableOpacity, ActivityIndicator, 
    StyleSheet, Dimensions, Animated, LayoutAnimation, Platform, Image 
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { HText } from './base/HText';
import { Colors, R, Shadows, S } from '../constants/Theme';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const EPISODE_CARD_WIDTH = SCREEN_WIDTH * 0.65;
const EPISODE_CARD_HEIGHT = (EPISODE_CARD_WIDTH * 9) / 16;

interface Episode {
    id: number;
    name: string;
    episode_number: number;
    season_number: number;
    still_path?: string;
    overview?: string;
    air_date?: string;
    runtime?: number;
}

interface Season {
    id: number;
    name: string;
    season_number: number;
    episode_count: number;
}

interface EpisodePickerProps {
    tmdbId: number;
    seasons: Season[];
    currentSeason: number;
    currentEpisode: number;
    onSelect: (season: number, episode: number) => void;
}

const EpisodeSkeleton = memo(() => (
    <View style={styles.skeletonCard}>
        <View style={styles.skeletonImage} />
        <View style={styles.skeletonContent}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonText} />
        </View>
    </View>
));

const EpisodeCard = memo(({ ep, isActive, upcoming, onSelect }: { ep: Episode; isActive: boolean; upcoming: boolean; onSelect: (s: number, e: number) => void }) => {
    const stillUrl = ep.still_path ? `https://image.tmdb.org/t/p/w500${ep.still_path}` : null;

    return (
        <TouchableOpacity
            style={[styles.episodeCard, isActive && styles.episodeCardActive, upcoming && styles.episodeCardUpcoming]}
            onPress={() => !upcoming && onSelect(ep.season_number, ep.episode_number)}
            activeOpacity={upcoming ? 1 : 0.8}
        >
            <View style={styles.imageBox}>
                {stillUrl ? (
                    <Image 
                        source={{ uri: stillUrl }} 
                        style={styles.stillImg} 
                        resizeMode="cover"
                    />
                ) : (
                    <View style={[styles.stillImg, { backgroundColor: '#050505' }]} />
                )}
                <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.85)']}
                    style={StyleSheet.absoluteFill}
                />
                
                <View style={styles.epNumberBadge}>
                    <HText variant="tiny" bold color="#fff" style={{ fontSize: 9 }}>EP {ep.episode_number}</HText>
                </View>

                <View style={styles.playOverlay}>
                    {upcoming ? (
                        <Ionicons name="lock-closed" size={18} color="rgba(255,255,255,0.4)" />
                    ) : (
                        <View style={[styles.modernPlayButton, isActive && styles.modernPlayButtonActive]}>
                            <Ionicons 
                                name={isActive ? "pause" : "play"} 
                                size={isActive ? 24 : 22} 
                                color={isActive ? "#fff" : "#000"} 
                                style={!isActive && { marginLeft: 2 }}
                            />
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.episodeInfo}>
                <View style={styles.episodeTitleRow}>
                    <HText variant="bodyBold" numberOfLines={1} color={isActive ? "#fff" : "rgba(255,255,255,0.9)"} style={{ flex: 1, fontSize: 13 }}>
                        {ep.name || `Episode ${ep.episode_number}`}
                    </HText>
                    {ep.runtime && (
                        <HText variant="tiny" color="rgba(255,255,255,0.4)" style={{ fontSize: 9 }}>
                            {ep.runtime} MIN
                        </HText>
                    )}
                </View>
                
                <HText variant="tiny" color="rgba(255,255,255,0.35)" numberOfLines={2} style={styles.overview}>
                    {ep.overview || "No description available for this episode."}
                </HText>

                <View style={styles.episodeFooter}>
                    <HText variant="tiny" color="rgba(255,255,255,0.15)" style={{ fontSize: 8, letterSpacing: 0.5 }}>
                        AIRED • {ep.air_date?.replace(/-/g, ' / ') || 'TBA'}
                    </HText>
                </View>
            </View>
        </TouchableOpacity>
    );
});

export function EpisodePicker({ tmdbId, seasons, currentSeason, currentEpisode, onSelect }: EpisodePickerProps) {
    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [loadingEpisodes, setLoadingEpisodes] = useState(false);
    const [selectedSeason, setSelectedSeason] = useState(currentSeason);
    const [isSeasonPickerOpen, setIsSeasonPickerOpen] = useState(false);

    const displaySeasons = useMemo(() => 
        seasons.filter(s => s.season_number > 0).sort((a, b) => b.season_number - a.season_number), 
    [seasons]);

    const isUpcoming = useCallback((airDate?: string) => {
        if (!airDate) return false;
        return new Date(airDate) > new Date();
    }, []);

    const fetchEpisodes = async (seasonNum: number) => {
        setLoadingEpisodes(true);
        try {
            const res = await fetch(
                `https://content-proxy.v1b3-content.workers.dev/tv/${tmdbId}/season/${seasonNum}`
            );
            const json = await res.json();
            const seasonData = json.data || json;
            const rawEpisodes = seasonData.episodes || [];
            const normalized = rawEpisodes.map((ep: any) => ({
                id: ep.id,
                name: ep.name,
                episode_number: ep.episodeNumber ?? ep.episode_number,
                season_number: ep.seasonNumber ?? ep.season_number ?? seasonNum,
                still_path: ep.stillPath || ep.still_path,
                overview: ep.overview,
                air_date: ep.airDate || ep.air_date,
                runtime: ep.runtime,
            }));
            setEpisodes(normalized);
        } catch (e) {
            console.error('Failed to fetch episodes:', e);
        } finally {
            setLoadingEpisodes(false);
        }
    };

    useEffect(() => {
        fetchEpisodes(selectedSeason);
    }, [selectedSeason, tmdbId]);

    const toggleSeasonPicker = () => {
        if (Platform.OS !== 'web') {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }
        setIsSeasonPickerOpen(!isSeasonPickerOpen);
    };

    const handleSeasonSelect = (num: number) => {
        setSelectedSeason(num);
        setIsSeasonPickerOpen(false);
    };

    const renderEpisode = useCallback(({ item }: { item: Episode }) => {
        const isActive = item.season_number === currentSeason && item.episode_number === currentEpisode;
        const upcoming = isUpcoming(item.air_date);
        return (
            <EpisodeCard 
                ep={item} 
                isActive={isActive} 
                upcoming={upcoming} 
                onSelect={onSelect} 
            />
        );
    }, [currentSeason, currentEpisode, isUpcoming, onSelect]);

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <View style={styles.titleGroup}>
                    <HText variant="h3" bold color="#fff" style={{ fontSize: 22 }}>Episodes</HText>
                </View>

                <View style={styles.pickerWrapper}>
                    <TouchableOpacity 
                        style={styles.minimalistHeader} 
                        onPress={toggleSeasonPicker}
                        activeOpacity={0.7}
                    >
                        <HText variant="body" bold color="rgba(255,255,255,0.7)">Season {selectedSeason}</HText>
                        <Ionicons name={isSeasonPickerOpen ? "chevron-up" : "chevron-down"} size={14} color="rgba(255,255,255,0.3)" style={{ marginLeft: 6 }} />
                    </TouchableOpacity>

                    {isSeasonPickerOpen && (
                        <View style={styles.dropdownContainer}>
                            <BlurView intensity={90} tint="dark" experimentalBlurMethod="dimezisBlurView" style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: Platform.OS === 'android' ? 'rgba(20,20,20,0.9)' : 'transparent' }]} />
                            <FlashList
                                data={displaySeasons}
                                keyExtractor={(s: Season) => s.id.toString()}
                                renderItem={({ item, index }: { item: Season; index: number }) => {
                                    const isLatest = index === 0;
                                    const isSelected = item.season_number === selectedSeason;
                                    return (
                                        <TouchableOpacity 
                                            style={[styles.seasonItem, isSelected && styles.seasonItemActive]}
                                            onPress={() => handleSeasonSelect(item.season_number)}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <HText variant="body" bold={isSelected} color={isSelected ? "#fff" : "rgba(255,255,255,0.5)"} style={{ fontSize: 14 }}>
                                                    Season {item.season_number}
                                                </HText>
                                                {isLatest && <HText variant="tiny" bold color={Colors.red} style={{ fontSize: 9, marginLeft: 8 }}>NEW</HText>}
                                            </View>
                                            {isSelected && <Ionicons name="checkmark-circle" size={16} color="#fff" />}
                                        </TouchableOpacity>
                                    );
                                }}
                                style={styles.seasonScrollView}
                            />
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.episodesSection}>
                {loadingEpisodes ? (
                    <View style={styles.episodeScroll}>
                        <EpisodeSkeleton />
                        <EpisodeSkeleton />
                        <EpisodeSkeleton />
                    </View>
                ) : (
                    <FlashList
                        data={episodes}
                        renderItem={renderEpisode}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.episodeScroll}
                        decelerationRate="fast"
                        drawDistance={EPISODE_CARD_WIDTH}
                    />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: S.lg,
        marginBottom: 16,
        zIndex: 1000,
    },
    titleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    pickerWrapper: {
        position: 'relative',
    },
    minimalistHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 4,
        paddingHorizontal: 10,
    },
    dropdownContainer: {
        position: 'absolute',
        top: 32,
        right: 0,
        width: 150,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        overflow: 'hidden',
        ...Shadows.l4,
    },
    seasonScrollView: {
        maxHeight: 250,
    },
    seasonItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    seasonItemActive: {
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    episodesSection: {
        width: '100%',
        minHeight: EPISODE_CARD_HEIGHT + 100, // Matches card + padding to prevent layout shift
    },
    episodeScroll: {
        paddingHorizontal: S.lg,
        gap: 16,
    },
    episodeCard: {
        width: EPISODE_CARD_WIDTH,
        backgroundColor: 'rgba(255,255,255,0.01)',
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.04)',
    },
    episodeCardActive: {
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: 'rgba(255,255,255,0.02)',
    },
    episodeCardUpcoming: {
        opacity: 0.3,
    },
    imageBox: {
        width: '100%',
        height: EPISODE_CARD_HEIGHT,
        position: 'relative',
        backgroundColor: '#000',
    },
    stillImg: {
        width: '100%',
        height: '100%',
        opacity: 0.8,
    },
    epNumberBadge: {
        position: 'absolute',
        top: 10,
        left: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 4,
    },
    playOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modernPlayButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        ...Shadows.l3,
        transform: [{ scale: 0.9 }],
    },
    modernPlayButtonActive: {
        backgroundColor: Colors.red,
        transform: [{ scale: 1.05 }],
    },
    episodeInfo: {
        padding: 14,
    },
    episodeTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    overview: {
        lineHeight: 14,
        marginBottom: 12,
    },
    episodeFooter: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.03)',
        paddingTop: 8,
    },
    // Skeleton Styles
    skeletonCard: {
        width: EPISODE_CARD_WIDTH,
        height: EPISODE_CARD_HEIGHT + 80,
        backgroundColor: 'rgba(255,255,255,0.02)',
        borderRadius: 16,
        overflow: 'hidden',
    },
    skeletonImage: {
        width: '100%',
        height: EPISODE_CARD_HEIGHT,
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    skeletonContent: {
        padding: 14,
    },
    skeletonTitle: {
        width: '70%',
        height: 14,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 4,
        marginBottom: 10,
    },
    skeletonText: {
        width: '90%',
        height: 10,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 4,
    },
});
