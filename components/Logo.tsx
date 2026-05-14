import React from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

export function Logo({ width = 120, height = 30 }: { width?: number, height?: number }) {
  // On web we can use the SVG directly as an image source if the bundler supports it
  // Or we can use an <img> tag on web for better SVG support
  if (Platform.OS === 'web') {
    return (
      <Image
        source={require('../assets/logo3.svg')}
        style={{ width, height }}
        resizeMode="contain"
      />
    );
  }

  // Fallback for native if SVG transformer is not set up
  return (
    <View style={[styles.fallback, { width, height }]}>
       {/* You might want to use react-native-svg here for native support */}
       <Image
        source={require('../assets/logo3.svg')}
        style={{ width, height }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
