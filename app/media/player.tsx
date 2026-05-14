import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
    View, StyleSheet, TouchableOpacity, ActivityIndicator,
    Platform, StatusBar, Text, useWindowDimensions, BackHandler,
    Animated, Pressable, ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ScreenOrientation from 'expo-screen-orientation';
import { BlurView } from 'expo-blur';
import StreamPlayer from '../../components/StreamPlayer';
import { api } from '../../lib/api';
import { Colors, Shadows, R } from '../../constants/Theme';
import { FireLoader } from '../../components/FireLoader';
import { HText } from '../../components/base/HText';

export default function PlayerScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;

    const tmdbId = parseInt(params.tmdbId as string, 10);
    const mediaType = params.mediaType as 'movie' | 'tv';
    const season = params.season ? parseInt(params.season as string, 10) : undefined;
    const episode = params.episode ? parseInt(params.episode as string, 10) : undefined;
    const provider = params.provider as string;
    const workerUrl = params.workerUrl as string;
    const title = params.title as string || '';

    const [isReady, setIsReady] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [isReloading, setIsReloading] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isHeaderVisible, setIsHeaderVisible] = useState(true);
    const [showInstructions, setShowInstructions] = useState(true);
    const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const instructionsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const headerOpacity = useRef(new Animated.Value(1)).current;
    const headerTranslateY = useRef(new Animated.Value(0)).current;
    const instructionsOpacity = useRef(new Animated.Value(0)).current;
    const exitOpacity = useRef(new Animated.Value(1)).current;
    const exitScale = useRef(new Animated.Value(1)).current;
    
    const sessionIdRef = useRef<string | null>(null);
    const lastProgressRef = useRef({ seconds: 0, duration: 0 });

    // ─── Browser Fullscreen Logic ─────────────────────────────────────────
    useEffect(() => {
        if (Platform.OS === 'web') {
            const onFullscreenChange = () => {
                setIsFullscreen(!!document.fullscreenElement);
            };
            document.addEventListener('fullscreenchange', onFullscreenChange);
            return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
        }
    }, []);

    // ─── Auto-exit Fullscreen on Orientation Change ──────────────────────
    useEffect(() => {
        if (!isLandscape && isFullscreen && Platform.OS === 'web') {
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
        }
    }, [isLandscape, isFullscreen]);

    // ─── Handlers ────────────────────────────────────────────────────────
    const handleFixStream = () => {
        setIsReloading(true);
        setRefreshKey(prev => prev + 1);
        // Reset reloading state after a short delay or via callback
        setTimeout(() => setIsReloading(false), 1500);
    };

    const startSession = useCallback(async () => {
        try {
            const res = await api.post('/v1/user/session/start', {
                contentId: tmdbId,
                contentType: mediaType,
                provider,
                season: mediaType === 'tv' ? season : undefined,
                episode: mediaType === 'tv' ? episode : undefined,
            });
            if (res.data?.id) {
                sessionIdRef.current = res.data.id;
            }
        } catch (e) {
            console.error('Start session error:', e);
        }
    }, [tmdbId, mediaType, provider, season, episode]);

    const endSession = useCallback(async () => {
        const sid = sessionIdRef.current;
        if (!sid) return;
        sessionIdRef.current = null; 
        try {
            await api.post(`/v1/user/session/${sid}/end`, {
                finalProgress: lastProgressRef.current.seconds,
                totalDuration: lastProgressRef.current.duration,
            });
        } catch (e) {
            console.error('End session error:', e);
        }
    }, []);

    useEffect(() => {
        async function init() {
            if (Platform.OS !== 'web') {
                // Force Landscape for the player
                await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
            }
            setIsReady(true);
            await startSession();
        }
        init();

        const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
            handleClose();
            return true;
        });

        return () => {
            backSub.remove();
            StatusBar.setHidden(false, 'fade');
            endSession();
            if (Platform.OS !== 'web') {
                // Restore Portrait for the rest of the app
                ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
            }
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        };
    }, []);

    // ─── Auto-hide Header Logic ───────────────────────────────────────────
    const showControls = useCallback(() => {
        setIsHeaderVisible(true);
        Animated.parallel([
            Animated.timing(headerOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(headerTranslateY, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start();

        if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = setTimeout(() => {
            setIsHeaderVisible(false);
            Animated.parallel([
                Animated.timing(headerOpacity, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(headerTranslateY, {
                    toValue: -100, // Move off screen
                    duration: 300,
                    useNativeDriver: true,
                })
            ]).start();
        }, 3500); // Hide after 3.5 seconds of inactivity
    }, []);

    useEffect(() => {
        showControls();
        
        // Show instructions on load
        Animated.timing(instructionsOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();

        instructionsTimeoutRef.current = setTimeout(() => {
            Animated.timing(instructionsOpacity, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }).start(() => setShowInstructions(false));
        }, 5000);

        return () => { 
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
            if (instructionsTimeoutRef.current) clearTimeout(instructionsTimeoutRef.current);
        };
    }, [showControls]);

    const [isClosing, setIsClosing] = useState(false);

    const handleClose = useCallback(async () => {
        setIsClosing(true);
        if (Platform.OS === 'web' && document.fullscreenElement) {
            await document.exitFullscreen().catch(() => {});
        }
        await endSession();

        Animated.parallel([
            Animated.timing(exitOpacity, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
            }),
            Animated.timing(exitScale, {
                toValue: 0.92,
                duration: 350,
                useNativeDriver: true,
            })
        ]).start(() => {
            router.back();
        });
    }, [endSession, router]);

    const handleProgress = (seconds: number, duration: number) => {
        lastProgressRef.current = { seconds, duration };
        const sid = sessionIdRef.current;
        if (sid && Math.floor(seconds) % 15 === 0 && seconds > 0) {
            api.put(`/v1/user/session/${sid}/progress`, {
                currentTime: seconds,
                totalDuration: duration,
            }).catch(() => {});
        }
    };

    if (!isReady) {
        return (
            <View style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <FireLoader scale={1.2} />
            </View>
        );
    }

    const isInImmersiveMode = isFullscreen; // Only when web browser is in true fullscreen

    return (
        <Animated.View style={[
            styles.container, 
            { 
                opacity: exitOpacity,
                transform: [{ scale: exitScale }]
            }
        ]}>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar hidden={!isHeaderVisible} barStyle="light-content" />

            {/* Top Header - Only visible in Portrait or when explicitly requested */}
            {/* Unified Header - Auto-hides after delay */}
            <Animated.View style={[
                styles.persistentHeaderSafe, 
                { 
                    opacity: headerOpacity, 
                    transform: [{ translateY: headerTranslateY }],
                    pointerEvents: isHeaderVisible ? 'auto' : 'none',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                }
            ]}>
                <SafeAreaView edges={['top']}>
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backBtn} onPress={handleClose}>
                            <Ionicons name="close-outline" size={28} color="#fff" />
                        </TouchableOpacity>
                        
                        <View style={styles.titleArea} />

                        <View style={styles.rightControls}>
                            <TouchableOpacity style={styles.fixBtn} onPress={handleFixStream}>
                                <Ionicons name="refresh" size={16} color={Colors.red} />
                                <HText variant="tiny" bold color="#fff" style={{ marginLeft: 6 }}>RELOAD</HText>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.fixBtn, { marginLeft: 12 }]} 
                                onPress={() => setShowInstructions(true)}
                            >
                                <Ionicons name="help-circle-outline" size={20} color="rgba(255,255,255,0.8)" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </SafeAreaView>
            </Animated.View>



            {/* Main Center Area fills the remaining space */}
            <Pressable 
                onPress={showControls}
                style={[
                    styles.centerWrapper, 
                    isLandscape && styles.fullscreenWrapper
                ]}
            >
                <View 
                    style={[
                        styles.playerCard, 
                        isLandscape ? styles.playerFullscreen : styles.playerFloating
                    ]}
                >
                    <StreamPlayer
                        tmdbId={tmdbId}
                        mediaType={mediaType}
                        season={season}
                        episode={episode}
                        provider={provider}
                        workerUrl={workerUrl}
                        refreshKey={refreshKey}
                        onProgress={handleProgress}
                    />

                    {/* Immediate Feedback on Exit */}
                    {isClosing && (
                        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', zIndex: 999 }]}>
                            <FireLoader scale={0.8} />
                        </View>
                    )}

                    {/* Reloading Overlay */}
                    {isReloading && (
                        <View style={styles.reloadingOverlay}>
                            <ActivityIndicator size="large" color={Colors.red} />
                            <HText variant="bodyBold" color="#fff" style={{ marginTop: 15 }}>Refreshing Identity...</HText>
                        </View>
                    )}
                </View>
                
                {/* Visual Cue */}
                {!isLandscape && !isHeaderVisible && (
                    <View style={styles.cueContainer}>
                        <Ionicons name="scan-outline" size={20} color="rgba(255,255,255,0.2)" />
                        <HText variant="tiny" color="rgba(255,255,255,0.2)" style={{ marginTop: 8 }}>
                            Use player controls for full screen
                        </HText>
                    </View>
                )}

                {/* Instructions Overlay */}
                {showInstructions && (
                    <Animated.View style={[styles.instructionOverlay, { opacity: instructionsOpacity }]}>
                        <BlurView 
                            intensity={40} 
                            experimentalBlurMethod="dimezisBlurView" 
                            style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'android' ? 'rgba(0,0,0,0.5)' : 'transparent' }]} 
                            tint="dark" 
                        />
                        <View style={styles.instructionContent}>
                            <BlurView 
                                intensity={95} 
                                tint="dark" 
                                experimentalBlurMethod="dimezisBlurView"
                                style={[StyleSheet.absoluteFill, { borderRadius: 32, backgroundColor: Platform.OS === 'android' ? 'rgba(15,15,15,0.85)' : 'transparent' }]} 
                            />
                            <View style={styles.instructionInner}>
                                <Ionicons name="information-circle" size={isLandscape ? 32 : 48} color={Colors.red} style={{ marginBottom: isLandscape ? 4 : 12 }} />
                                <HText variant={isLandscape ? "bodyBold" : "h3"} bold color="#fff" style={{ marginBottom: isLandscape ? 8 : 16, textAlign: 'center' }}>Player Controls</HText>
                                
                                <ScrollView 
                                    style={{ width: '100%', maxHeight: isLandscape ? 120 : 250 }} 
                                    contentContainerStyle={styles.tipList}
                                    showsVerticalScrollIndicator={false}
                                >
                                    <View style={styles.tipItem}>
                                        <Ionicons name="expand-outline" size={20} color={Colors.red} />
                                        <View style={styles.tipTextCol}>
                                            <HText variant="bodyBold" color="#fff">Native Fullscreen</HText>
                                            <HText variant="tiny" color="rgba(255,255,255,0.5)">Use the player's bottom-right icon for the best cinema experience.</HText>
                                        </View>
                                    </View>

                                    <View style={styles.tipItem}>
                                        <Ionicons name="shield-checkmark-outline" size={20} color={Colors.red} />
                                        <View style={styles.tipTextCol}>
                                            <HText variant="bodyBold" color="#fff">Ad-Shield Active</HText>
                                            <HText variant="tiny" color="rgba(255,255,255,0.5)">If a click does nothing, click again. We are blocking hidden ads!</HText>
                                        </View>
                                    </View>

                                    <View style={styles.tipItem}>
                                        <Ionicons name="flash-outline" size={20} color={Colors.red} />
                                        <View style={styles.tipTextCol}>
                                            <HText variant="bodyBold" color="#fff">Stuck? Press RELOAD</HText>
                                            <HText variant="tiny" color="rgba(255,255,255,0.5)">Rotating identities helps bypass server restrictions.</HText>
                                        </View>
                                    </View>
                                </ScrollView>

                                <TouchableOpacity 
                                    style={styles.dismissBtn} 
                                    onPress={() => {
                                        Animated.timing(instructionsOpacity, {
                                            toValue: 0,
                                            duration: 300,
                                            useNativeDriver: true,
                                        }).start(() => setShowInstructions(false));
                                    }}
                                >
                                    <HText variant="bodyBold" color="#fff" style={{ fontSize: isLandscape ? 13 : 15 }}>GOT IT</HText>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Animated.View>
                )}
            </Pressable>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    persistentHeaderSafe: {
        backgroundColor: 'rgba(0,0,0,0.6)',
        zIndex: 100,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    titleArea: {
        flex: 1,
        marginLeft: 15,
    },
    rightControls: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    fixBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    centerWrapper: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullscreenWrapper: {
        width: '100%',
        height: '100%',
    },
    playerCard: {
        width: '100%',
        aspectRatio: 16 / 9,
        backgroundColor: '#000',
        overflow: 'hidden',
    },
    playerFloating: {
        // Controlled by playerCard base
    },
    playerFullscreen: {
        width: '100%',
        height: '100%',
    },
    cueContainer: {
        position: 'absolute',
        bottom: 30,
        alignItems: 'center',
    },
    reloadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    sideControlLeft: {
        position: 'absolute',
        left: 30,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        zIndex: 150,
    },
    sideControlRight: {
        position: 'absolute',
        right: 30,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 150,
    },
    sideBtn: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        ...Shadows.l3,
    },
    landscapeTitleOverlay: {
        position: 'absolute',
        bottom: 30,
        left: 40,
        zIndex: 140,
    },
    instructionOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 200,
    },
    instructionContent: {
        padding: 20,
        borderRadius: 24,
        width: '85%',
        maxWidth: 480,
        maxHeight: '85%',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        ...Shadows.l4,
    },
    instructionInner: {
        alignItems: 'center',
    },
    tipList: {
        width: '100%',
        gap: 20,
        marginBottom: 32,
    },
    tipItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 20,
        width: '100%',
    },
    tipTextCol: {
        marginLeft: 12,
        flex: 1,
    },
    dismissBtn: {
        backgroundColor: Colors.red,
        paddingHorizontal: 30,
        paddingVertical: 10,
        borderRadius: 14,
        marginTop: 0,
        ...Shadows.l2,
    },
});
