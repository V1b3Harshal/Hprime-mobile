import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skeleton } from '../base/Skeleton';
import { Colors, S, R, CardSizes } from '../../constants/Theme';
import { useTVDetection } from '../../hooks/useTVDetection';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const RowSkeleton = ({ variant = 'portrait' as 'portrait' | 'landscape' }) => {
  const { width, height } = CardSizes[variant];
  
  return (
    <View style={styles.row}>
      <Skeleton width={120} height={20} style={{ marginLeft: S.lg, marginBottom: S.sm }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: S.lg }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton 
            key={i} 
            width={width} 
            height={height} 
            borderRadius={R.card} 
            style={{ marginRight: S.sm }} 
          />
        ))}
      </ScrollView>
    </View>
  );
};

const Top10Skeleton = () => {
  const { width, height } = CardSizes.ranked;
  return (
    <View style={styles.row}>
      <Skeleton width={120} height={20} style={{ marginLeft: S.lg, marginBottom: S.sm }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: S.lg }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', marginRight: S.xl }}>
             <Skeleton width={40} height={60} style={{ marginRight: -10 }} />
             <Skeleton width={width} height={height} borderRadius={R.card} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export const HomeSkeleton = () => {
  const insets = useSafeAreaInsets();
  const TV = useTVDetection();
  const heroHeight = (TV?.heroHeight || 400) + 40;
  const topPadding = insets.top + 60 + 12;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Skeleton */}
      <View style={{ marginTop: topPadding, paddingHorizontal: S.lg, marginBottom: S.md }}>
        <View style={[styles.heroCard, { height: heroHeight }]}>
          {/* Shimmer for backdrop */}
          <Skeleton width="100%" height="100%" borderRadius={R.card} />
          
          {/* Hero Content Overlay */}
          <View style={styles.heroInfo}>
            <Skeleton width={160} height={50} borderRadius={R.sm} style={{ marginBottom: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <Skeleton width={50} height={20} borderRadius={4} />
              <Skeleton width={50} height={20} borderRadius={4} />
              <Skeleton width={40} height={20} borderRadius={4} />
            </View>
            <Skeleton width="80%" height={12} borderRadius={4} style={{ marginBottom: 6 }} />
            <Skeleton width="60%" height={12} borderRadius={4} style={{ marginBottom: 20 }} />
            
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Skeleton width={140} height={44} borderRadius={R.pill} />
              <Skeleton width={44} height={44} borderRadius={22} />
              <Skeleton width={44} height={44} borderRadius={22} />
            </View>
          </View>
        </View>
      </View>
      
      {/* Categories Skeleton */}
      <View style={styles.categories}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            <Skeleton width={60} height={32} borderRadius={R.pill} />
          </View>
        ))}
      </View>
      
      {/* Rows Skeletons */}
      <View style={{ height: 16 }} />
      <RowSkeleton variant="landscape" />
      <Top10Skeleton />
      <RowSkeleton variant="portrait" />
      <RowSkeleton variant="portrait" />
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
  categories: {
    flexDirection: 'row',
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: S.lg,
  },
  row: {
    paddingTop: 8,
    marginBottom: S.xl,
  },
});
