import React from 'react';
import {
    TouchableOpacity,
    View,
    ActivityIndicator,
    ViewStyle,
    TextStyle,
} from 'react-native';
import { HText } from './HText';

interface HButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'ghost';
    icon?: React.ReactNode;
    loading?: boolean;
    disabled?: boolean;
    className?: string;
    style?: ViewStyle;
    textColor?: string;
    textStyle?: TextStyle;
}

/**
 * Hprime Button — matches the webapp's button styling.
 * Primary = solid white (like webapp Play button)
 * Uses style prop for full control since NativeWind may not be active yet.
 */
export function HButton({
    title,
    onPress,
    variant = 'primary',
    icon,
    loading,
    disabled,
    style,
    textColor,
    textStyle,
}: HButtonProps) {
    const isPrimary = variant === 'primary';
    const isGhost = variant === 'ghost';

    const containerStyle: ViewStyle = {
        height: 44,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        flexDirection: 'row',
        backgroundColor: isPrimary ? '#FFFFFF' : isGhost ? 'transparent' : 'rgba(255,255,255,0.15)',
        ...(style || {}),
    };

    const resolvedTextColor = textColor || (isPrimary ? '#000' : '#fff');

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.8}
            style={containerStyle}
        >
            {loading ? (
                <ActivityIndicator color={resolvedTextColor} />
            ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                    {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
                    <HText
                        variant="bodyBold"
                        color={resolvedTextColor}
                        bold
                        style={{ fontSize: 15, ...(textStyle || {}) }}
                    >
                        {title}
                    </HText>
                </View>
            )}
        </TouchableOpacity>
    );
}
