import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Skeleton } from '../base/Skeleton';
import { Colors, S, R } from '../../constants/Theme';

const { width: W } = Dimensions.get('window');

/**
 * Skeleton for the Media Detail screen ([id].tsx).
 * Mirrors the actual layout: hero backdrop → title/meta → cast strip → description
 */
export const MediaDetailSkeleton = () => (
  <View style={styles.container}>
    {/* Hero backdrop */}
    <Skeleton width="100%" height={W * 0.65} borderRadius={0} />

    {/* Title block */}
    <View style={styles.titleBlock}>
      <Skeleton width={220} height={28} borderRadius={R.sm} />
      <View style={{ height: 10 }} />
      <Skeleton width={160} height={14} borderRadius={R.sm} />
      <View style={{ height: 8 }} />
      <Skeleton width={120} height={14} borderRadius={R.sm} />
    </View>

    {/* Action buttons strip */}
    <View style={styles.buttonsRow}>
      <Skeleton width={120} height={44} borderRadius={R.sm} />
      <View style={{ width: 12 }} />
      <Skeleton width={44} height={44} borderRadius={22} />
      <View style={{ width: 12 }} />
      <Skeleton width={44} height={44} borderRadius={22} />
    </View>

    {/* Description lines */}
    <View style={styles.descBlock}>
      <Skeleton width="100%" height={14} borderRadius={R.sm} />
      <View style={{ height: 8 }} />
      <Skeleton width="92%" height={14} borderRadius={R.sm} />
      <View style={{ height: 8 }} />
      <Skeleton width="78%" height={14} borderRadius={R.sm} />
    </View>

    {/* Cast strip */}
    <View style={styles.castRow}>
      {[1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.castItem}>
          <Skeleton width={64} height={64} borderRadius={32} />
          <View style={{ height: 8 }} />
          <Skeleton width={56} height={10} borderRadius={R.sm} />
        </View>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  titleBlock: {
    paddingHorizontal: S.lg,
    paddingTop: S.lg,
    paddingBottom: S.md,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: S.lg,
    paddingBottom: S.md,
  },
  descBlock: {
    paddingHorizontal: S.lg,
    paddingBottom: S.lg,
  },
  castRow: {
    flexDirection: 'row',
    paddingHorizontal: S.lg,
    gap: S.lg,
  },
  castItem: {
    alignItems: 'center',
  },
});
