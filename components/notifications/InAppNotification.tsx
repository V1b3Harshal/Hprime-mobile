import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity, PanResponder, Dimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Theme';
import { HText } from '../base/HText';
import { useNotifications } from '../../context/NotificationContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');

const TYPE_CONFIG: Record<string, {
    icon: keyof typeof Ionicons.prototype.props.name;
    color: string;
    bg: string;
    label: string;
}> = {
    info:         { icon: 'information-circle', color: '#22d3ee', bg: 'rgba(6, 182, 212, 0.2)',  label: 'Info' },
    warning:      { icon: 'warning',            color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.2)', label: 'Warning' },
    update:       { icon: 'arrow-up-circle',    color: '#34d399', bg: 'rgba(16, 185, 129, 0.2)', label: 'Update' },
    announcement: { icon: 'megaphone',          color: '#a78bfa', bg: 'rgba(139, 92, 246, 0.2)', label: 'Announcement' },
    personal:     { icon: 'chatbubble-ellipses', color: '#f472b6', bg: 'rgba(236, 72, 153, 0.2)', label: 'Personal' },
    celebration:  { icon: 'ribbon',             color: '#facc15', bg: 'rgba(234, 179, 8, 0.2)',   label: 'Celebration' },
    promotion:    { icon: 'pricetag',           color: '#c084fc', bg: 'rgba(168, 85, 247, 0.2)', label: 'Promotion' },
    error:        { icon: 'close-circle',       color: '#f87171', bg: 'rgba(239, 68, 68, 0.2)',  label: 'Error' },
    other:        { icon: 'notifications',      color: '#ffffff', bg: 'rgba(255, 255, 255, 0.1)', label: 'General' },
};

export function InAppNotification() {
    const insets = useSafeAreaInsets();
    const { activePopup, dismissPopup, handleAction, markAsRead } = useNotifications();
    
    const translateY = useRef(new Animated.Value(-200)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (activePopup) {
            // Animate In
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 50,
                    friction: 8
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true
                })
            ]).start();

            // Auto-dismiss after 6 seconds
            const timer = setTimeout(() => {
                hide();
            }, 6000);

            return () => clearTimeout(timer);
        }
    }, [activePopup]);

    const hide = () => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: -200,
                duration: 400,
                useNativeDriver: true
            }),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true
            })
        ]).start(() => {
            dismissPopup();
        });
    };

    if (!activePopup) return null;

    const config = TYPE_CONFIG[activePopup.type] || TYPE_CONFIG.other;

    return (
        <Animated.View 
            style={[
                styles.container, 
                { 
                    top: insets.top + 10,
                    opacity: opacity,
                    transform: [{ translateY }]
                }
            ]}
        >
            <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={() => {
                    if (activePopup.action_url) {
                        handleAction(activePopup);
                    } else {
                        markAsRead(activePopup.id);
                        router.push('/notifications');
                    }
                    hide();
                }}
                style={styles.touchable}
            >
                <BlurView tint="dark" intensity={90} style={styles.blur}>
                    <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
                        <Ionicons name={config.icon as any} size={24} color={config.color} />
                    </View>
                    
                    <View style={styles.content}>
                        <View style={styles.header}>
                            <HText variant="tiny" bold color={config.color} style={styles.label}>
                                {config.label.toUpperCase()}
                            </HText>
                            <HText variant="tiny" color="rgba(255,255,255,0.4)">
                                Just now
                            </HText>
                        </View>
                        <HText variant="body" bold color="#fff" numberOfLines={1} style={styles.title}>
                            {activePopup.title}
                        </HText>
                        <HText variant="caption" color="rgba(255,255,255,0.6)" numberOfLines={2}>
                            {activePopup.body}
                        </HText>
                    </View>
                    
                    <TouchableOpacity onPress={hide} style={styles.closeBtn}>
                        <Ionicons name="close" size={20} color="rgba(255,255,255,0.3)" />
                    </TouchableOpacity>
                </BlurView>
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 15,
        right: 15,
        zIndex: 10000,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.4,
                shadowRadius: 15,
            },
            android: {
                elevation: 15,
            },
        }),
    },
    touchable: {
        borderRadius: 20,
        overflow: 'hidden',
    },
    blur: {
        flexDirection: 'row',
        padding: 15,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        backgroundColor: 'rgba(18, 8, 8, 0.8)',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        marginLeft: 15,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    label: {
        letterSpacing: 1,
        fontSize: 10,
    },
    title: {
        fontSize: 14,
        marginBottom: 2,
    },
    closeBtn: {
        padding: 5,
        marginLeft: 10,
    }
});
