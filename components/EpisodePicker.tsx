import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HText } from './base/HText';

interface Episode {
    id: number;
    name: string;
    episode_number: number;
    season_number: number;
    still_path?: string;
    overview?: string;
    air_date?: string;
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

export function EpisodePicker({ tmdbId, seasons, currentSeason, currentEpisode, onSelect }: EpisodePickerProps) {
    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [loadingEpisodes, setLoadingEpisodes] = useState(false);
    const [selectedSeason, setSelectedSeason] = useState(currentSeason);

    // Filter out season 0 (specials) for cleaner UI
    const displaySeasons = seasons.filter(s => s.season_number > 0);

    useEffect(() => {
        fetchEpisodes(selectedSeason);
    }, [selectedSeason]);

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
            }));
            setEpisodes(normalized);
        } catch (e) {
            console.error('Failed to fetch episodes:', e);
            const season = seasons.find(s => s.season_number === seasonNum);
            if (season) {
                const fallback: Episode[] = Array.from({ length: season.episode_count }, (_, i) => ({
                    id: i + 1,
                    name: `Episode ${i + 1}`,
                    episode_number: i + 1,
                    season_number: seasonNum,
                }));
                setEpisodes(fallback);
            }
        } finally {
            setLoadingEpisodes(false);
        }
    };

    const handleSeasonSelect = (seasonNum: number) => {
        setSelectedSeason(seasonNum);
        onSelect(seasonNum, 1);
    };

    return (
        <View className="py-2">
            {/* Season selector */}
            <HText variant="subtitle" className="px-4 mb-2.5 mt-2 font-bold">Season</HText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-4 gap-2 mb-2">
                {displaySeasons.map(season => {
                    const isSelected = season.season_number === selectedSeason;
                    return (
                        <TouchableOpacity
                            key={season.id}
                            className={`px-5 py-2 rounded-2xl border ${isSelected ? "bg-netflix-red border-netflix-red" : "bg-[#1a1a1a] border-[#333]"}`}
                            onPress={() => handleSeasonSelect(season.season_number)}
                            // @ts-ignore
                            isTVSelectable={true}
                            hasTVPreferredFocus={isSelected}
                            accessible={true}
                            accessibilityLabel={`Season ${season.season_number}${isSelected ? ', selected' : ''}`}
                        >
                            <HText className={`text-sm font-semibold ${isSelected ? "text-white" : "text-[#aaa]"}`}>
                                S{season.season_number}
                            </HText>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Episode list */}
            <HText variant="subtitle" className="px-4 mb-2.5 mt-2 font-bold">Episodes</HText>
            {loadingEpisodes ? (
                <ActivityIndicator color="#e50914" className="my-5" />
            ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-4 gap-3 pb-2">
                    {episodes.map(ep => {
                        const isActive = ep.season_number === currentSeason && ep.episode_number === currentEpisode;
                        return (
                            <TouchableOpacity
                                key={`${ep.season_number}-${ep.episode_number}`}
                                className={`w-[120px] bg-[#1a1a1a] rounded-xl p-3 border ${isActive ? "border-netflix-red bg-netflix-red/10" : "border-[#222]"}`}
                                onPress={() => onSelect(ep.season_number, ep.episode_number)}
                                // @ts-ignore
                                isTVSelectable={true}
                                hasTVPreferredFocus={isActive}
                                accessible={true}
                                accessibilityLabel={`Episode ${ep.episode_number}, ${ep.name || ''}${isActive ? ', now playing' : ''}`}
                            >
                                <View className="w-7 h-7 rounded-full bg-[#333] justify-center items-center mb-2">
                                    {isActive ? (
                                        <Ionicons name="play" size={14} color="#fff" />
                                    ) : (
                                        <HText className="text-white text-[13px] font-bold">{ep.episode_number}</HText>
                                    )}
                                </View>
                                <HText className="text-[#ccc] text-[12px] leading-4" numberOfLines={2}>
                                    {ep.name || `Episode ${ep.episode_number}`}
                                </HText>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );
}
