import React, { useState, useEffect } from 'react';
import { View, TextInput, ScrollView, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ContentCard, MediaItem } from '../../components/ContentCard';
import { IS_TV, TV } from '../../hooks/useTVDetection';
import { HText } from '../../components/base/HText';

export default function BrowseScreen() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<MediaItem[]>([]);
    const [loading, setLoading] = useState(false);

    // Simple debounce logic
    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            return;
        }

        const timeoutId = setTimeout(async () => {
            setLoading(true);
            try {
                // Use smart-search worker's suggest endpoint for multi search
                const res = await fetch(`https://smart-search.anne2356.workers.dev/search/suggest?q=${encodeURIComponent(query)}`);
                const json = await res.json();
                
                const rawResults = json.data || [];
                
                const validResults = rawResults.map((r: any) => ({
                    id: r.id,
                    title: r.title || r.name,
                    name: r.name || r.title,
                    poster_path: r.posterPath || r.poster_path,
                    media_type: r.mediaType || r.type || 'movie',
                }));
                setResults(validResults);
            } catch (e) {
                console.error("Search error:", e);
            } finally {
                setLoading(false);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [query]);

    const CATEGORIES = ['Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Documentary'];

    return (
        <View 
            className="flex-1 bg-netflix-bg pt-[60px]"
            style={IS_TV ? { paddingLeft: TV.sidebarWidth } : {}}
        >
            <View className="flex-row items-center bg-[#111] mx-4 rounded-xl px-3 h-12 border border-[#333] mb-4">
                <Ionicons name="search" size={20} color="#888" className="mr-2" />
                <TextInput
                    className="flex-1 text-white text-base"
                    placeholder="Search movies, TV shows..."
                    placeholderTextColor="#888"
                    value={query}
                    onChangeText={setQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {query.length > 0 && (
                    <TouchableOpacity onPress={() => setQuery('')}>
                        <Ionicons name="close-circle" size={20} color="#888" />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <View className="flex-1 justify-center items-center">
                    <ActivityIndicator size="large" color="#e50914" />
                </View>
            ) : query.length > 0 ? (
                <FlatList
                    key={IS_TV ? 5 : 3}
                    data={results}
                    keyExtractor={(item, index) => `${item.id}-${index}`}
                    numColumns={IS_TV ? 5 : 3}
                    contentContainerClassName="px-4 pb-6"
                    columnWrapperClassName="justify-between mb-4"
                    renderItem={({ item, index }) => (
                        <View className="flex-1 items-center">
                            <ContentCard 
                                item={item} 
                                type={item.media_type as 'movie'|'tv'} 
                                width={IS_TV ? 160 : 105} 
                                height={IS_TV ? 240 : 160}
                                autoFocus={IS_TV && index === 0}
                                index={index}
                            />
                        </View>
                    )}
                    ListEmptyComponent={
                        <View className="flex-1 justify-center items-center mt-20">
                            <HText className="text-[#888] text-base">No results found for "{query}"</HText>
                        </View>
                    }
                />
            ) : (
                <ScrollView className="flex-1 px-4">
                    <HText variant="h3" className="mb-4">Browse by Genre</HText>
                    <View className="flex-row flex-wrap gap-3">
                        {CATEGORIES.map((cat, index) => (
                            <TouchableOpacity 
                                key={cat} 
                                className="bg-[#222] px-5 py-3 rounded-full border border-[#333]"
                                // @ts-ignore - TV specific props
                                isTVSelectable={true}
                                hasTVPreferredFocus={IS_TV && index === 0}
                            >
                                <HText 
                                    className={`font-bold ${IS_TV ? "text-lg" : "text-sm"}`}
                                >
                                    {cat}
                                </HText>
                            </TouchableOpacity>
                        ))}
                    </View>
                </ScrollView>
            )}
        </View>
    );
}
