import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

const RED = '#E50914';
const ITEM_HEIGHT = 55;
const GAP = 16;
const FULL_STEP = ITEM_HEIGHT + GAP;
// We scroll exactly 6 items to land on a "twin" of the first icon
const DISTANCE = FULL_STEP * 6;

export function LDRLoader() {
  const scrollY1 = useRef(new Animated.Value(0)).current;
  const scrollY2 = useRef(new Animated.Value(0)).current;
  const scrollY3 = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const blinkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const runScroll = (anim: Animated.Value, toValue: number, delay: number) => {
      Animated.sequence([
        Animated.delay(delay), // Initial staggered delay (once)
        Animated.loop(
          Animated.sequence([
            // MOVEMENT UP (1.2s - 30%)
            Animated.timing(anim, {
              toValue: toValue,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            // MOVEMENT DOWN (1.2s - 30%)
            Animated.timing(anim, {
              toValue: 0,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            // REST (1.6s - 40%)
            Animated.delay(1600),
          ])
        )
      ]).start();
    };

    // Staggered starts (initial delays outside the loop)
    runScroll(scrollY1, -DISTANCE, 0);
    runScroll(scrollY2, -DISTANCE, 300);
    runScroll(scrollY3, DISTANCE, 600);

    // Sync rotation with the scroll sequence
    Animated.loop(
      Animated.sequence([
        Animated.delay(1200),
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(2200),
      ])
    ).start();

    // Robot Double Blink
    Animated.loop(
      Animated.sequence([
        Animated.delay(2500),
        // Blink 1
        Animated.timing(blinkAnim, { toValue: 1, duration: 60, useNativeDriver: false }),
        Animated.timing(blinkAnim, { toValue: 0, duration: 60, useNativeDriver: false }),
        Animated.delay(100),
        // Blink 2
        Animated.timing(blinkAnim, { toValue: 1, duration: 60, useNativeDriver: false }),
        Animated.timing(blinkAnim, { toValue: 0, duration: 60, useNativeDriver: false }),
        Animated.delay(1220),
      ])
    ).start();
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const eyeHeight = blinkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 2],
  });

  // To make it loop perfectly, the list must be long enough
  const renderCol = (ItemComponent: React.ElementType, props: any = {}) => (
    <View style={styles.carousel}>
      {Array.from({ length: 15 }).map((_, i) => (
        <View key={i} style={styles.itemSlot}>
          <ItemComponent {...props} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.loader}>
      {/* LOVE - Down */}
      <View style={styles.column}>
        <Animated.View style={{ transform: [{ translateY: scrollY1 }] }}>
          {renderCol(Love)}
        </Animated.View>
      </View>

      {/* DEATH - Down */}
      <View style={styles.column}>
        <Animated.View style={{ transform: [{ translateY: scrollY2 }] }}>
          {renderCol(Death, { spin })}
        </Animated.View>
      </View>

      {/* ROBOTS - Up */}
      <View style={styles.column}>
        <Animated.View style={{
          transform: [{ translateY: scrollY3 }],
          position: 'absolute',
          bottom: -DISTANCE // Start from the bottom twin
        }}>
          {renderCol(Robot, { eyeHeight })}
        </Animated.View>
      </View>
    </View>
  );
}

const Love = () => (
  <View style={styles.love}>
    <View style={styles.loveCircle1} />
    <View style={styles.loveCircle2} />
  </View>
);

const Death = ({ spin }: { spin: any }) => (
  <Animated.View style={[styles.death, { transform: [{ rotate: spin }] }]}>
    <View style={[styles.deathLine, { transform: [{ rotate: '45deg' }] }]} />
    <View style={[styles.deathLine, { transform: [{ rotate: '-45deg' }] }]} />
  </Animated.View>
);

const Robot = ({ eyeHeight }: { eyeHeight: any }) => (
  <View style={styles.robot}>
    <Animated.View style={[styles.robotEye, { height: eyeHeight }]} />
    <Animated.View style={[styles.robotEye, { height: eyeHeight }]} />
  </View>
);

const styles = StyleSheet.create({
  loader: {
    flexDirection: 'row',
    height: ITEM_HEIGHT,
    width: 200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  column: {
    width: 45,
    height: ITEM_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
  },
  carousel: {
    alignItems: 'center',
  },
  itemSlot: {
    height: ITEM_HEIGHT,
    width: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: GAP,
  },
  love: {
    width: 24,
    height: 24,
    backgroundColor: RED,
    transform: [{ rotate: '45deg' }],
    top: 6,
  },
  loveCircle1: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: RED, left: -12 },
  loveCircle2: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: RED, top: -12 },
  death: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deathLine: {
    position: 'absolute',
    width: 10,
    height: 45,
    backgroundColor: RED,
    borderRadius: 5,
  },
  robot: {
    width: 40,
    height: 40,
    backgroundColor: RED,
    borderRadius: 6,
    borderTopLeftRadius: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
    alignItems: 'center',
  },
  robotEye: { width: 10, backgroundColor: '#fff', borderRadius: 5 },
});