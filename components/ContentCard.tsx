import React, { useState, useEffect, memo, useRef } from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
  Platform,
  Animated,
  GestureResponderEvent,
  Image,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, R, CardSizes } from '../constants/Theme';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, MediaItem } from '../lib/api';
import { HText } from './base/HText';

interface ContentCardProps {
  item: MediaItem;
  type?: 'movie' | 'tv';
  variant?: 'portrait' | 'landscape';
  isLarge?: boolean;
}

export const ContentCard = memo(({ item, type, variant = 'portrait', isLarge }: ContentCardProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isHovered, setIsHovered] = useState(false);
  const [isInWatchlist, setIsInWatchlist] = useState(item.is_in_watchlist ?? false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    setIsInWatchlist(item.is_in_watchlist ?? false);
  }, [item.is_in_watchlist]);

  useEffect(() => {
    if (!isImageLoaded) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.7, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true })
        ])
      );
      anim.start();
      return () => anim.stop();
    }
  }, [isImageLoaded]);

  const mediaType = type || (item.media_type as any) || item.content_type || 'movie';
  const id = item.id || item.content_id;

  const { mutate: toggleWatchlist, isPending } = useMutation({
    mutationFn: async () => {
      const title = item.title || item.name || '';
      const posterPath = item.poster_path || '';
      return api.post(`/v1/user/watchlist/${id}`, {
        contentType: mediaType,
        title,
        posterPath,
      });
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['homeContent'] });
      setIsInWatchlist(prev => !prev);
    },
    onError: (err) => {
      console.warn('[ContentCard] Failed to toggle watchlist:', err);
      setIsInWatchlist(item.is_in_watchlist ?? false);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['homeContent'] });
    }
  });

  const handleToggleWatchlist = (e: GestureResponderEvent) => {
    e.stopPropagation();
    toggleWatchlist();
  };

  const imageUrl =
    variant === 'landscape'
      ? item.backdrop_path
        ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}`
        : item.poster_path
        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
        : null
      : item.poster_path
      ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
      : null;

  let { width, height } = CardSizes[variant];
  if (isLarge) {
    width *= 1.2;
    height *= 1.2;
  }

  const hoverStyle =
    Platform.OS === 'web' && isHovered
      ? {
          zIndex: 100,
          boxShadow: '0 12px 24px rgba(0,0,0,0.6)',
        }
      : {};

  const rating = item.vote_average ? item.vote_average.toFixed(1) : null;
  const rawDate = item.release_date || item.first_air_date || '';
  const year = rawDate.slice(0, 4);

  const pathname = usePathname();

  const handlePress = () => {
    const route = `/media/${id}?type=${mediaType}`;
    if (pathname.includes('/media/')) {
      router.replace(route as any);
    } else {
      router.push(route as any);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, { width }, hoverStyle]}
      onPress={handlePress}
      activeOpacity={0.9}
      {...({
        onMouseEnter: () => setIsHovered(true),
        onMouseLeave: () => setIsHovered(false),
      } as any)}
    >
      <View style={[styles.imageWrap, { height }]}>
        {imageUrl ? (
          <>
            <Image 
              source={{ uri: imageUrl }} 
              style={StyleSheet.absoluteFill} 
              resizeMode="cover"
              onLoad={() => setIsImageLoaded(true)}
            />
            {!isImageLoaded && (
              <Animated.View style={[StyleSheet.absoluteFill, styles.placeholder, { opacity: pulseAnim }]} />
            )}
          </>
        ) : (
          <View style={styles.placeholder} />
        )}

        {/* Watchlist Toggle */}
        <TouchableOpacity
          style={styles.watchlistBtn}
          onPress={handleToggleWatchlist}
          activeOpacity={0.7}
          disabled={isPending}
          {...({
            onMouseEnter: () => setIsHovered(true),
          } as any)}
        >
          <View style={styles.iconShadow}>
            <Ionicons 
              name={isInWatchlist ? "checkmark-circle" : "add-circle-outline"} 
              size={variant === 'landscape' ? 22 : 20} 
              color={isInWatchlist ? Colors.accent : "#fff"} 
            />
          </View>
        </TouchableOpacity>

        {/* Top-left meta pill (Cinematic Badges) */}
        {(!!rating || !!year) && (
          <View style={styles.metaPill}>
            {!!rating && (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={8} color={Colors.ratingGold} />
                <HText variant="tiny" bold color={Colors.ratingGold} style={{ marginLeft: 2, fontSize: 10 }}>
                  {rating}
                </HText>
              </View>
            )}
            <HText variant="tiny" bold color="rgba(255,255,255,0.8)" style={{ fontSize: 10 }}>
              {mediaType === 'tv' ? `UPDATED ${year}` : year}
            </HText>
          </View>
        )}

        {/* Progress bar */}
        {item.progress !== undefined && typeof item.progress === 'number' && (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min(item.progress, 1) * 100}%` }]} />
          </View>
        )}

        {/* Subtle border */}
        <View
          style={[
            styles.border,
            isHovered && { borderColor: 'rgba(255,255,255,0.35)' },
          ]}
        />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    marginRight: 10,
  },
  imageWrap: {
    borderRadius: R.card,
    overflow: 'hidden',
    backgroundColor: Colors.card,
    elevation: 4,
  },
  placeholder: { flex: 1, backgroundColor: Colors.surface },
  metaPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 6,
    zIndex: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  watchlistBtn: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    zIndex: 5,
    width: 36,
    height: 36,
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
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3.5,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: {
    height: 3.5,
    backgroundColor: Colors.red,
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: R.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)', // Universal structural border
    pointerEvents: 'none',
  } as any,
});
