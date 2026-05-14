import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  Animated,
  StyleSheet,
  TextInputProps,
  Platform,
} from 'react-native';
import { Colors, T, S } from '../../constants/Theme';
import { HText } from './HText';

interface HInputProps extends TextInputProps {
  label: string;
  error?: string;
}

export function HInput({ label, error, style, onFocus, onBlur, value, ...props }: HInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const animatedValue = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: (isFocused || value) ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isFocused, value]);

  const labelStyle = {
    position: 'absolute' as const,
    left: 0,
    top: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [14, -10],
    }),
    fontSize: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [16, 12],
    }),
    color: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [Colors.lightGray, Colors.red],
    }),
    fontFamily: 'NetflixSans-Medium',
  };

  return (
    <View style={[styles.container, style]}>
      <Animated.Text style={labelStyle}>
        {label}
      </Animated.Text>
      <TextInput
        style={[
          styles.input,
          isFocused && styles.inputFocused,
          error && styles.inputError,
        ]}
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
        placeholderTextColor="transparent"
        value={value}
        {...props}
      />
      {error && (
        <HText variant="tiny" color={Colors.error} style={styles.errorText}>
          {error}
        </HText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 18,
    marginVertical: S.sm,
    width: '100%',
  },
  input: {
    height: 48,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NetflixSans-Regular',
    borderBottomWidth: 2,
    borderBottomColor: Colors.mediumGray,
    paddingVertical: 8,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  inputFocused: {
    borderBottomColor: Colors.red,
  },
  inputError: {
    borderBottomColor: Colors.error,
  },
  errorText: {
    marginTop: 4,
  },
});
