import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
}

// Shared animation value — all skeletons shimmer in perfect sync
const sharedShimmer = new Animated.Value(0);
let shimmerRunning = false;

function ensureShimmerRunning() {
  if (shimmerRunning) return;
  shimmerRunning = true;
  Animated.loop(
    Animated.timing(sharedShimmer, {
      toValue: 1,
      duration: 1400,
      useNativeDriver: true,
    })
  ).start();
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 4,
  style,
}) => {
  useEffect(() => {
    ensureShimmerRunning();
  }, []);

  const translateX = sharedShimmer.interpolate({
    inputRange: [0, 1],
    // Start fully left (off screen) → sweep right past the element
    outputRange: [-300, 400],
  });

  return (
    <View
      style={[
        {
          width: width as any,
          height: height as any,
          borderRadius,
          backgroundColor: '#1a1a1a',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {/* Shimmer sweep */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX }] },
        ]}
      >
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.055)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
};
