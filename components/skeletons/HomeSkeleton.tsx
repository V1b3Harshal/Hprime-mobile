import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Skeleton } from '../base/Skeleton';
import { Colors, S, R, CardSizes } from '../../constants/Theme';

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
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Skeleton */}
      <Skeleton width="100%" height={SCREEN_WIDTH * 1.3} />
      
      {/* Categories Skeleton (Fixed Grid) */}
      <View style={styles.categories}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            <Skeleton width={60} height={32} borderRadius={R.pill} />
          </View>
        ))}
      </View>
      
      {/* Rows Skeletons */}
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
    backgroundColor: Colors.bg,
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
