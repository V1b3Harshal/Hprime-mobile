import React, { useEffect, useRef } from 'react';
import { 
    View, StyleSheet, Modal, TouchableOpacity, 
    Dimensions, Platform, Pressable, Animated, Easing, ScrollView 
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { HText } from './base/HText';
import { Colors, R, S, Shadows } from '../constants/Theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Server {
    id: string;
    name: string;
    icon: keyof typeof Ionicons.glyphMap;
    quality: string;
    description: string;
    isNew?: boolean;
}

const SERVERS: Server[] = [
    { 
        id: 'embedmaster', 
        name: 'Titan Server', 
        icon: 'server-outline', 
        quality: '1080p HD', 
        description: 'Primary Source • High Reliability',
    },
    { 
        id: 'peachify', 
        name: 'Nova Server', 
        icon: 'flash-outline', 
        quality: '1080p HD', 
        description: 'Clean Interface • Ad-Free Experience',
    },
    { 
        id: 'vidapi', 
        name: 'Aura Server', 
        icon: 'planet-outline', 
        quality: 'HD / Multi', 
        description: 'Worker-Based • Proxy Optimized',
    },
    { 
        id: 'vidsrc', 
        name: 'VidSrc Server', 
        icon: 'play-outline', 
        quality: '1080p HD', 
        description: 'Direct Player • Stable Stream',
        isNew: true
    },
    { 
        id: 'vidrock', 
        name: 'Titan Server V2', 
        icon: 'film-outline', 
        quality: '1080p HD', 
        description: 'Progress Syncing • Ad-Free Player',
        isNew: true
    },
    { 
        id: '111movies', 
        name: 'Aero Server', 
        icon: 'play-circle-outline', 
        quality: '1080p HD', 
        description: 'Alternative Direct Source',
        isNew: true
    }
];

interface ServerPickerProps {
    visible: boolean;
    onClose: () => void;
    onSelect: (providerId: string) => void;
    title: string;
    subtitle?: string;
}

export function ServerPicker({ visible, onClose, onSelect, title, subtitle }: ServerPickerProps) {
    const translateY = useRef(new Animated.Value(-SCREEN_HEIGHT)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            translateY.setValue(-SCREEN_HEIGHT);
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.spring(translateY, {
                    toValue: 0,
                    friction: 8,
                    tension: 40,
                    useNativeDriver: true,
                })
            ]).start();
        }
    }, [visible]);

    const handleClose = () => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: SCREEN_HEIGHT,
                duration: 300,
                easing: Easing.in(Easing.ease),
                useNativeDriver: true,
            })
        ]).start(() => {
            onClose();
        });
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={handleClose}
        >
            <Pressable style={styles.overlay} onPress={handleClose}>
                <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.3)' }]} />
                    <BlurView intensity={30} tint="dark" experimentalBlurMethod="dimezisBlurView" style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'android' ? 'rgba(0,0,0,0.35)' : 'transparent' }]} />
                </Animated.View>
                
                <Animated.View 
                    style={[
                        styles.card, 
                        { transform: [{ translateY }] }
                    ]} 
                    onStartShouldSetResponder={() => true}
                    onTouchEnd={(e) => e.stopPropagation()}
                >
                    <BlurView intensity={90} tint="dark" experimentalBlurMethod="dimezisBlurView" style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'android' ? 'rgba(20,20,20,0.9)' : 'transparent' }]} />
                    
                    <View style={styles.content}>
                        <View style={styles.header}>
                            <View>
                                <HText variant="h3" bold color="#fff">{title}</HText>
                                {subtitle && (
                                    <HText variant="tiny" color="rgba(255,255,255,0.4)" style={{ marginTop: 2 }}>
                                        {subtitle.toUpperCase()}
                                    </HText>
                                )}
                            </View>
                            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                                <Ionicons name="close" size={24} color="rgba(255,255,255,0.5)" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.scrollWrapper}>
                            <ScrollView 
                                style={styles.serverScroll} 
                                showsVerticalScrollIndicator={false}
                                bounces={true}
                            >
                                {SERVERS.map((server) => (
                                    <TouchableOpacity 
                                        key={server.id} 
                                        style={styles.serverItem}
                                        activeOpacity={0.7}
                                        onPress={() => onSelect(server.id)}
                                    >
                                        <View style={styles.iconBox}>
                                            <Ionicons name={server.icon} size={22} color="rgba(255,255,255,0.7)" />
                                        </View>
                                        
                                        <View style={styles.serverInfo}>
                                            <View style={styles.nameRow}>
                                                <HText variant="bodyBold" color="#fff">{server.name}</HText>
                                                {server.isNew && (
                                                    <View style={styles.newTag}>
                                                        <HText variant="tiny" bold color={Colors.red} style={{ fontSize: 8 }}>NEW</HText>
                                                    </View>
                                                )}
                                                <View style={styles.qualityBadge}>
                                                    <HText variant="tiny" bold color="rgba(255,255,255,0.5)" style={{ fontSize: 9 }}>
                                                        {server.quality}
                                                    </HText>
                                                </View>
                                            </View>
                                            <HText variant="tiny" color="rgba(255,255,255,0.35)">
                                                {server.description}
                                            </HText>
                                        </View>

                                        <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.15)" />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                    </View>
                </Animated.View>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: 'transparent',
        borderRadius: 28,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        overflow: 'hidden',
        ...Shadows.l4,
    },
    content: {
        width: '100%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 16,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollWrapper: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    serverScroll: {
        maxHeight: SCREEN_HEIGHT * 0.45,
    },
    serverItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.04)',
        marginBottom: 8,
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    serverInfo: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    newTag: {
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
        marginLeft: 8,
        borderWidth: 0.5,
        borderColor: 'rgba(229, 9, 20, 0.2)',
    },
    qualityBadge: {
        marginLeft: 8,
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 0.5,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        backgroundColor: 'rgba(255,255,255,0.02)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
    },
});
