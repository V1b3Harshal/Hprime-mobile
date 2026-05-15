import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skeleton } from '../base/Skeleton';
import { Colors, S, R, CardSizes } from '../../constants/Theme';
import { useTVDetection } from '../../hooks/useTVDetection';

const { width: W } = Dimensions.get('window');

/**
 * Skeleton for the Media Detail screen ([id].tsx).
 * Mirrors the actual layout: Hero section with metadata → EpisodePicker (horizontal list) → Recommendations
 */
export const MediaDetailSkeleton = () => {
  const insets = useSafeAreaInsets();
  const TV = useTVDetection();
  const heroHeight = (TV?.heroHeight || 400) + 40;
  const topPadding = insets.top + 60 + 12;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Skeleton (Pixel-accurate to HeroSlide) */}
      <View style={{ marginTop: topPadding, paddingHorizontal: S.lg, marginBottom: S.md }}>
        <View style={[styles.heroCard, { height: heroHeight }]}>
          <Skeleton width="100%" height="100%" borderRadius={R.card} />
          
          <View style={styles.heroInfo}>
            <Skeleton width={180} height={50} borderRadius={R.sm} style={{ marginBottom: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <Skeleton width={50} height={20} borderRadius={4} />
              <Skeleton width={50} height={20} borderRadius={4} />
              <Skeleton width={40} height={20} borderRadius={4} />
            </View>
            <Skeleton width="85%" height={12} borderRadius={4} style={{ marginBottom: 6 }} />
            <Skeleton width="65%" height={12} borderRadius={4} style={{ marginBottom: 20 }} />
            
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Skeleton width={140} height={44} borderRadius={R.pill} />
              <Skeleton width={44} height={44} borderRadius={22} />
              <Skeleton width={44} height={44} borderRadius={22} />
            </View>
          </View>
        </View>
      </View>

      {/* Season Selection Skeleton */}
      <View style={{ paddingHorizontal: S.lg, marginVertical: 16 }}>
          <Skeleton width={120} height={32} borderRadius={R.sm} />
      </View>

      {/* Episode List Skeleton (Horizontal) */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={{ paddingLeft: S.lg }}
      >
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ marginRight: 10, width: 280 }}>
            <Skeleton width={280} height={158} borderRadius={12} />
            <View style={{ marginTop: 12 }}>
                <Skeleton width={180} height={18} borderRadius={4} />
                <View style={{ height: 8 }} />
                <Skeleton width={100} height={14} borderRadius={4} />
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Row Border System */}
      <View style={styles.rowsTopBorder} />

      {/* Recommendation Row Skeleton */}
      <View style={styles.row}>
        <Skeleton width={150} height={22} style={{ marginLeft: S.lg, marginBottom: 12 }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: S.lg }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton 
              key={i} 
              width={CardSizes.portrait.width} 
              height={CardSizes.portrait.height} 
              borderRadius={R.card} 
              style={{ marginRight: S.sm }} 
            />
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  heroCard: {
    width: '100%',
    borderRadius: R.card,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
  },
  heroInfo: {
    position: 'absolute',
    bottom: 30,
    left: S.lg,
    right: S.lg,
  },
  row: {
    marginTop: 24,
    marginBottom: 40,
  },
  rowsTopBorder: {
    height: 4,
    width: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 32,
    marginBottom: 8,
  },
});
