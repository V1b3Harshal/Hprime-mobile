import React from 'react';
import { TouchableOpacity, View, StyleSheet, ActivityIndicator, TextStyle, ViewStyle } from 'react-native';
import { HText } from './HText';
import { Colors, R, S } from '../../constants/Theme';

interface HButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export function HButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  textStyle,
  fullWidth,
}: HButtonProps) {
  const base = styles[variant];
  const textColor = variant === 'primary' ? '#000' : '#fff';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[styles.base, base, fullWidth && { alignSelf: 'stretch' }, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.row}>
          {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
          <HText variant="body" bold color={textColor} style={textStyle}>
            {title}
          </HText>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 44,
    borderRadius: R.sm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: S.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primary: {
    backgroundColor: '#fff',
  },
  secondary: {
    backgroundColor: 'rgba(109,109,110,0.7)',
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
