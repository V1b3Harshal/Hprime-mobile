import React, { useCallback } from 'react';
import { ContentCard } from './ContentCard';
import { MediaItem } from '../lib/api';
import { CardSlider } from './CardSlider';
import { CardSizes } from '../constants/Theme';

interface ContentRowProps {
  title: string;
  items: MediaItem[];
  type?: 'movie' | 'tv';
  variant?: 'portrait' | 'landscape';
  loading?: boolean;
  isLarge?: boolean;
}

export function ContentRow({ title, items, type, variant = 'portrait', loading, isLarge }: ContentRowProps) {
  const renderItem = useCallback(({ item, index }: { item: MediaItem; index: number }) => (
    <ContentCard
      item={item}
      type={type}
      variant={variant}
      isLarge={isLarge}
    />
  ), [type, variant, isLarge]);

  if (!loading && (!items || items.length === 0)) return null;

  // Estimate card width based on variant for FlashList perf
  const estimatedItemSize = variant === 'landscape'
    ? (CardSizes.landscape?.width ?? 280) + 10  // card width + margin
    : (isLarge ? (CardSizes.portrait?.width ?? 120) * 1.2 : (CardSizes.portrait?.width ?? 120)) + 10;

  return (
    <CardSlider 
      title={title} 
      loading={loading}
      data={items}
      renderItem={renderItem}
      estimatedItemSize={Math.round(estimatedItemSize)}
    />
  );
}

