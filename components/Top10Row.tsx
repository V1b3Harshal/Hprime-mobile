import React, { useCallback, memo } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import { useRouter, usePathname } from 'expo-router';
import { MediaItem } from '../lib/api';
import { CardSlider } from './CardSlider';
import { Colors, S, R, CardSizes } from '../constants/Theme';

interface Top10RowProps {
  title: string;
  items: MediaItem[];
  type?: 'movie' | 'tv';
}

const { width: POSTER_W, height: POSTER_H } = CardSizes.portrait;

/* ── Hollow Number using SVG stroke ─────────────────────────────── */
const RankNumber = memo(({ value }: { value: number }) => {
  const fontSize = 72; // Larger for Netflix style
  const isDouble = value >= 10;
  const width = fontSize * (isDouble ? 1.35 : 0.7);
  const height = fontSize + 12;
  const y = fontSize * 0.85;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <SvgText
        x="0"
        y={y}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.8}
        fontSize={fontSize}
        fontWeight="bold"
        fontFamily="NetflixSans-Bold"
      >
        {value}
      </SvgText>
    </Svg>
  );
});

const Top10Card = memo(({ item, index, type, onPress }: { item: MediaItem; index: number; type?: string; onPress: (id: string, mediaType: string) => void }) => {
  const mediaType = type || (item.media_type as any) || 'movie';
  const id = item.id || item.content_id;
  const imageUrl = item.poster_path
    ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
    : null;

  return (
    <TouchableOpacity
      style={styles.item}
      onPress={() => onPress(String(id), mediaType)}
      activeOpacity={0.9}
    >
      {/* Poster */}
      <View style={styles.poster}>
        {imageUrl ? (
          <Image 
            source={{ uri: imageUrl }} 
            style={StyleSheet.absoluteFill} 
            resizeMode="cover" 
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.card }]} />
        )}
        <View style={styles.border} />
      </View>

      {/* Rank Number — overlaid at bottom-left, hollow stroke style */}
      <View style={[styles.numberWrap, { pointerEvents: 'none' }]}>
        <RankNumber value={index + 1} />
      </View>
    </TouchableOpacity>
  );
});

export function Top10Row({ title, items, type }: Top10RowProps) {
  const router = useRouter();
  
  const pathname = usePathname();
  
  const handlePress = useCallback((id: string, mediaType: string) => {
    const route = `/media/${id}?type=${mediaType}`;
    if (pathname.includes('/media/')) {
      router.replace(route as any);
    } else {
      router.push(route as any);
    }
  }, [router, pathname]);

  const renderItem = useCallback(({ item, index }: { item: MediaItem; index: number }) => (
    <Top10Card 
      item={item} 
      index={index} 
      type={type} 
      onPress={handlePress}
    />
  ), [type, handlePress]);

  if (!items || items.length === 0) return null;
  const list = items.slice(0, 10);

  return (
    <CardSlider 
      title={title}
      data={list}
      renderItem={renderItem}
    />
  );
}

const styles = StyleSheet.create({
  item: {
    width: POSTER_W,
    height: POSTER_H,
    marginRight: 10, // Match ContentCard spacing
  },
  poster: {
    width: POSTER_W,
    height: POSTER_H,
    borderRadius: R.card,
    overflow: 'hidden',
    backgroundColor: Colors.card,
    ...Platform.select({
      web: {
      } as any,
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
    }),
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: R.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)', // Universal structural border
  },
  numberWrap: {
    position: 'absolute',
    left: -POSTER_W * 0.08,
    bottom: -8,
    zIndex: 10,
    ...Platform.select({
      web: {
        filter: 'drop-shadow(4px 4px 10px rgba(0,0,0,0.9))',
      } as any,
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
      },
    }),
  },
});
