import React from 'react';
import { Text, TextProps, StyleSheet, TextStyle } from 'react-native';
import { Colors, Typography } from '../../constants/Theme';

export type TextVariant = keyof typeof Typography;

interface HTextProps extends TextProps {
    variant?: TextVariant;
    color?: string;
    align?: 'left' | 'center' | 'right';
    bold?: boolean;
    opacity?: number;
    className?: string;
}

/**
 * Hprime Standard Typography Component
 * Ensures consistent font sizes and weights across the app.
 */
export function HText({ 
    variant = 'body', 
    color, 
    align = 'left', 
    bold,
    opacity,
    style, 
    children, 
    ...props 
}: HTextProps) {
    
    const baseStyle = Typography[variant];
    
    const customStyle: TextStyle = {
        color: color || Colors.textPrimary,
        textAlign: align,
        opacity: opacity,
    };

    if (bold) {
        customStyle.fontWeight = '700';
    }

    return (
        <Text style={[baseStyle, customStyle, style]} {...props}>
            {children}
        </Text>
    );
}
