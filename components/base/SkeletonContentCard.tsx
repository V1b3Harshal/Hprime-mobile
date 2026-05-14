import React from 'react';
import { View, StyleSheet } from 'react-native';
import { HSkeleton } from './HSkeleton';
import { S, CardSizes, R } from '../../constants/Theme';

export function SkeletonContentCard({ variant = 'portrait' }: { variant?: 'portrait' | 'landscape' }) {
  const { width, height } = CardSizes[variant];

  return (
    <View style={[styles.container, { width, marginRight: S.md }]}>
      <HSkeleton width={width} height={height} radius={R.card} />
      <View style={styles.meta}>
        <HSkeleton width={width * 0.6} height={14} style={{ marginTop: S.sm }} />
        <HSkeleton width={width * 0.4} height={10} style={{ marginTop: S.xs }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: S.md,
  },
  meta: {
    paddingVertical: S.xs,
  },
});
