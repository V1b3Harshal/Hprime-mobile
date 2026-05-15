import React from 'react';
import { View, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { HText } from './base/HText';
import { Colors, S } from '../constants/Theme';
import { LDRLoader } from './LDRLoader';

interface CardSliderProps {
  title: string;
  data: any[];
  renderItem: (info: { item: any; index: number }) => React.ReactElement | null;
  loading?: boolean;
  estimatedItemSize?: number;
}

export function CardSlider({ title, data, renderItem, loading, estimatedItemSize = 150 }: CardSliderProps) {
  if (!loading && (!data || data.length === 0)) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <HText variant="h3">
          {title}
        </HText>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <LDRLoader />
        </View>
      ) : (
        <View style={styles.listContainer}>
          <FlashList
            data={data}
            renderItem={renderItem}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
            decelerationRate="fast"
            drawDistance={200}
            estimatedItemSize={estimatedItemSize}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: S.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: S.lg,
    marginBottom: S.md,
  },
  loader: {
    height: 176,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    minHeight: 176, // Height of portrait cards
  },
  scroll: {
    paddingHorizontal: S.lg,
  },
});
