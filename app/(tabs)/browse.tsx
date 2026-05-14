import React, { useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ContentCard } from '../../components/ContentCard';
import { MediaItem } from '../../lib/api';
import { HText } from '../../components/base/HText';
import { Colors, S, R, T } from '../../constants/Theme';

const SEARCH_WORKER = 'https://smart-search.anne2356.workers.dev';

const GENRES = [
  { id: 28, name: 'Action' },
  { id: 35, name: 'Comedy' },
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Horror' },
  { id: 878, name: 'Sci-Fi' },
  { id: 10749, name: 'Romance' },
  { id: 99, name: 'Documentary' },
  { id: 16, name: 'Animation' },
];

function normalize(items: any[]): MediaItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((r: any) => ({
    id: String(r.id || r.content_id || ''),
    title: r.title || r.name || 'Untitled',
    poster_path: r.posterPath || r.poster_path || null,
    backdrop_path: r.backdropPath || r.backdrop_path || null,
    media_type: r.mediaType || r.type || r.media_type || 'movie',
  }));
}

export default function BrowseScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!text.trim()) { setResults([]); return; }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${SEARCH_WORKER}/search/suggest?q=${encodeURIComponent(text)}`
        );
        const json = await res.json();
        setResults(normalize(json.data || json.results || []));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
  };

  const showSearch = query.trim().length > 0;

  const { width: windowWidth } = useWindowDimensions();
  // Adjust column count based on available width: ~160px per card on web, 3 fixed on mobile
  const numColumns = Platform.OS === 'web' 
    ? Math.max(2, Math.floor(Math.min(windowWidth, 1200) / 160)) 
    : 3;

  return (
    <View style={[styles.root, { paddingTop: insets.top + S.sm }]}>
      <View style={styles.webWrapper}>
        {/* Search bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: S.sm }} />
          <TextInput
            style={styles.input}
            placeholder="Search movies, shows..."
            placeholderTextColor={Colors.textMuted}
            value={query}
            onChangeText={search}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.red} />
          </View>
        ) : showSearch ? (
          results.length === 0 ? (
            <View style={styles.center}>
              <HText color={Colors.textMuted}>No results for "{query}"</HText>
            </View>
          ) : (
            <FlatList
              data={results}
              keyExtractor={(item, i) => `${item.id}-${i}`}
              numColumns={numColumns}
              key={`grid-${numColumns}`} // Force re-render when columns change
              contentContainerStyle={styles.grid}
              columnWrapperStyle={styles.gridRow}
              renderItem={({ item }) => (
                <ContentCard item={item} type={(item.media_type as any) || 'movie'} />
              )}
            />
          )
        ) : (
          /* Genre pills */
          <View style={styles.genreWrap}>
            <HText variant="subtitle" bold style={styles.genreTitle}>
              Browse by Genre
            </HText>
            <View style={styles.genreGrid}>
              {GENRES.map((g) => (
                <TouchableOpacity key={g.id} style={styles.genre} activeOpacity={0.7}>
                  <HText variant="caption" bold>{g.name}</HText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1200,
    flex: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: S.lg,
    marginBottom: S.lg,
    paddingHorizontal: S.md,
    height: 44,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    ...T.body,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    paddingHorizontal: S.lg,
    paddingBottom: S.xxl,
  },
  gridRow: {
    justifyContent: 'flex-start',
    gap: S.sm,
    marginBottom: S.sm,
  },
  genreWrap: {
    flex: 1,
    paddingHorizontal: S.lg,
  },
  genreTitle: {
    color: '#fff',
    marginBottom: S.lg,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.sm,
  },
  genre: {
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
    borderRadius: R.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
