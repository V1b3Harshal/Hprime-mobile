// REFRESHED_BY_ANTIGRAVITY_AT_0136
import React, { useRef, useCallback, useState, useMemo, useEffect } from 'react';
import {
  Animated,
  RefreshControl,
  View,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { TopHeader } from '../../components/layout/TopHeader';
import { HeroCarousel } from '../../components/HeroCarousel';
import { ContentRow } from '../../components/ContentRow';
import { Top10Row } from '../../components/Top10Row';
import { HText } from '../../components/base/HText';
import { HomeSkeleton } from '../../components/skeletons/HomeSkeleton';
import { useHomeContent } from '../../hooks/useHomeContent';
import { Colors, S } from '../../constants/Theme';
import OnboardingGuard from '../../components/auth/OnboardingGuard';

const CATEGORIES = [
  { id: 'All', icon: 'grid-outline' as const },
  { id: 'Movies', icon: 'ticket-outline' as const },
  { id: 'TV Shows', icon: 'play-circle-outline' as const },
  { id: 'My List', icon: 'add-circle-outline' as const },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;

  const {
    trendingMovies,
    trendingTv,
    continueWatching,
    userWatchlist,
    netflixOriginals,
    amazonPrime,
    hboMax,
    appleTv,
    topRatedMovies,
    topRatedTv,
    loading,
    refresh
  } = useHomeContent();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const bgAnim = useRef(new Animated.Value(0)).current;

  // Staggered reveal — one Animated.Value per section
  const heroAnim   = useRef(new Animated.Value(0)).current;
  const cats$Anim  = useRef(new Animated.Value(0)).current;
  const rows$Anim  = useRef(new Animated.Value(0)).current;

  const heroY   = useRef(new Animated.Value(18)).current;
  const cats$Y  = useRef(new Animated.Value(18)).current;
  const rows$Y  = useRef(new Animated.Value(18)).current;

  const revealSection = (opacity: Animated.Value, translateY: Animated.Value, delay: number) =>
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1, duration: 420, delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0, duration: 420, delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]);


  useEffect(() => {
    if (!loading) {
      // Data just arrived — stagger the sections in
      Animated.stagger(80, [
        revealSection(heroAnim,  heroY,  0),
        revealSection(cats$Anim, cats$Y, 0),
        revealSection(rows$Anim, rows$Y, 0),
      ]).start();
    }

    const indices: Record<string, number> = { 'All': 0, 'Movies': 1, 'TV Shows': 2, 'My List': 3 };
    const targetIndex = indices[activeCategory] ?? 0;
    Animated.timing(bgAnim, {
      toValue: targetIndex,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [loading, activeCategory, bgAnim]);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const isEmpty = !loading &&
    trendingMovies.length === 0 &&
    trendingTv.length === 0 &&
    continueWatching.length === 0 &&
    userWatchlist.length === 0;

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [
      '#000000',
      '#1A0507',
      '#121616',
      '#1A1412',
    ],
  });

  const rows = useMemo(() => {
    const data: any[] = [];
    
    if (activeCategory === 'All') {
      if (continueWatching.length > 0) data.push({ type: 'row', title: 'Continue Watching', items: continueWatching, variant: 'landscape' });
      data.push({ type: 'top10', title: 'Top 10 Today', items: trendingMovies, mediaType: 'movie' });
      if (netflixOriginals.length > 0) data.push({ type: 'row', title: 'Netflix Originals', items: netflixOriginals, mediaType: 'tv' });
      if (trendingTv.length > 0) data.push({ type: 'row', title: 'Trending TV Shows', items: trendingTv, mediaType: 'tv' });
      if (amazonPrime.length > 0) data.push({ type: 'row', title: 'Amazon Prime', items: amazonPrime, mediaType: 'movie' });
      if (hboMax.length > 0) data.push({ type: 'row', title: 'HBO Max', items: hboMax, mediaType: 'tv' });
      if (appleTv.length > 0) data.push({ type: 'row', title: 'Apple TV+', items: appleTv, mediaType: 'tv' });
    } else if (activeCategory === 'Movies') {
      data.push({ type: 'top10', title: 'Top Movies', items: trendingMovies, mediaType: 'movie' });
      if (topRatedMovies.length > 0) data.push({ type: 'row', title: 'Top Rated', items: topRatedMovies, mediaType: 'movie' });
    } else if (activeCategory === 'TV Shows') {
      data.push({ type: 'top10', title: 'Top TV Shows', items: trendingTv, mediaType: 'tv' });
      if (topRatedTv.length > 0) data.push({ type: 'row', title: 'Top Rated', items: topRatedTv, mediaType: 'tv' });
    } else if (activeCategory === 'My List') {
      if (continueWatching.length > 0) data.push({ type: 'row', title: 'Continue Watching', items: continueWatching.slice(0, 10), variant: 'landscape' });
      const watchlistMovies = userWatchlist.filter(f => f.media_type === 'movie');
      const watchlistTv = userWatchlist.filter(f => f.media_type === 'tv');
      if (watchlistMovies.length > 0) data.push({ type: 'row', title: 'Movies in My List', items: watchlistMovies });
      if (watchlistTv.length > 0) data.push({ type: 'row', title: 'TV Shows in My List', items: watchlistTv });
      
      if (data.length === 0) {
        data.push({ type: 'empty' });
      }
    }
    
    return data;
  }, [activeCategory, trendingMovies, trendingTv, continueWatching, userWatchlist, netflixOriginals, amazonPrime, hboMax, appleTv, topRatedMovies, topRatedTv]);

  const renderRow = useCallback(({ item }: { item: any }) => {
    if (item.type === 'empty') {
      return (
        <View style={styles.emptyListContainer}>
          <Ionicons name="add-circle-outline" size={64} color="rgba(255,255,255,0.1)" />
          <HText variant="h3" style={{ marginTop: 24 }}>Your List is Empty</HText>
          <HText variant="body" color={Colors.textSecondary} style={{ marginTop: 8, textAlign: 'center', maxWidth: 280 }}>
            When you find a movie or TV show you want to watch later, hit the plus icon to add it to your list.
          </HText>
        </View>
      );
    }
    
    if (item.type === 'top10') {
      return <Top10Row title={item.title} items={item.items} type={item.mediaType} />;
    }
    
    return (
      <ContentRow 
        title={item.title} 
        items={item.items} 
        type={item.mediaType} 
        variant={item.variant} 
      />
    );
  }, []);

  const ListHeader = useMemo(() => (
    <View style={styles.webContainer}>
      {trendingMovies.length > 0 && (
        <Animated.View style={{ opacity: heroAnim, transform: [{ translateY: heroY }] }}>
          <HeroCarousel items={trendingMovies} type="movie" />
        </Animated.View>
      )}

      <Animated.View style={[styles.categoriesWrap, { opacity: cats$Anim, transform: [{ translateY: cats$Y }] }]}>
        <View style={styles.categoriesGrid}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={styles.chip}
              onPress={() => setActiveCategory(cat.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={activeCategory === cat.id ? cat.icon.replace('-outline', '') as any : cat.icon}
                size={22}
                color={activeCategory === cat.id ? '#fff' : Colors.textSecondary}
              />
              <HText
                variant="tiny"
                bold
                color={activeCategory === cat.id ? '#fff' : Colors.textSecondary}
                style={{ marginTop: 4 }}
              >
                {cat.id}
              </HText>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
      <View style={styles.rowsTopBorder} />
    </View>
  ), [trendingMovies, activeCategory, heroAnim, heroY, cats$Anim, cats$Y]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <OnboardingGuard />

      <TopHeader scrollY={scrollY} />

      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor, zIndex: -1 }]} />

      {loading && !refreshing ? (
        <HomeSkeleton />
      ) : isEmpty ? (
        <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
          <HText variant="h2" align="center">Hprime</HText>
          <HText variant="body" color={Colors.textSecondary} align="center" style={{ marginTop: S.sm }}>
            No content available. Pull down to refresh.
          </HText>
        </View>
      ) : (
        <Animated.View style={[styles.root, { opacity: rows$Anim, transform: [{ translateY: rows$Y }] }]}>
          <FlashList
            data={rows}
            renderItem={renderRow}
            ListHeaderComponent={ListHeader}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: false }
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.red}
                colors={[Colors.red]}
                progressViewOffset={100}
              />
            }
            contentContainerStyle={{
              paddingBottom: insets.bottom + 100,
            }}
            showsVerticalScrollIndicator={false}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  webContainer: {
    flex: 1,
    maxWidth: Platform.OS === 'web' ? 1200 : '100%',
    alignSelf: 'center',
    width: '100%',
  },
  categoriesWrap: {
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  categoriesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  rows: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    zIndex: 2,
  },
  rowsTopBorder: {
    height: 4,
    width: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  emptyListContainer: {
    paddingTop: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
