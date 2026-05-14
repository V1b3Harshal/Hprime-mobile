import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { HText } from './base/HText';
import { Colors, S, R } from '../constants/Theme';

const CATEGORIES = ['All', 'Movies', 'TV Shows', 'Anime', 'My List'];

export function CategoryScroll() {
  const [active, setActive] = useState('All');

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
    >
      {CATEGORIES.map((cat) => {
        const isActive = cat === active;
        return (
          <TouchableOpacity
            key={cat}
            onPress={() => setActive(cat)}
            style={[styles.pill, isActive && styles.pillActive]}
            activeOpacity={0.7}
          >
            <HText
              variant="caption"
              bold
              color={isActive ? '#fff' : Colors.textSecondary}
            >
              {cat}
            </HText>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Platform.OS === 'web' ? 0 : S.lg,
    gap: S.sm,
    paddingBottom: S.xs,
  },
  pill: {
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    borderRadius: R.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  pillActive: {
    backgroundColor: Colors.red,
    borderColor: Colors.red,
  },
});
