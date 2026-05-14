import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { Colors, T } from '../../constants/Theme';

type Variant = keyof typeof T;

interface HTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
  children?: React.ReactNode;
}

export function HText({
  variant = 'body',
  color,
  align = 'left',
  bold,
  style,
  children,
  ...props
}: HTextProps) {
  const base = T[variant] as TextStyle;
  const override: TextStyle = {
    color: color ?? Colors.textPrimary,
    textAlign: align,
    fontFamily: bold ? 'NetflixSans-Bold' : (base.fontFamily || 'NetflixSans-Regular'),
  };
  return (
    <Text style={[base, override, style]} {...props}>
      {children}
    </Text>
  );
}
