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
import StreamPlayer from '@/components/StreamPlayer';
import { api } from '@/lib/api';
import { Colors, Shadows, R } from '@/constants/Theme';
import { HText } from '@/components/base/HText';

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
    const [showInstructions, setShowInstructions] = useState(false);
    const [adBlockedNotice, setAdBlockedNotice] = useState(false);
    const noticeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const instructionsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const headerOpacity = useRef(new Animated.Value(1)).current;
    const headerTranslateY = useRef(new Animated.Value(0)).current;
    const instructionsOpacity = useRef(new Animated.Value(0)).current;
    const exitOpacity = useRef(new Animated.Value(1)).current;
    const exitScale = useRef(new Animated.Value(1)).current;
    const exitCoverOpacity = useRef(new Animated.Value(0)).current;
    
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
        const isClosingRef = { value: false };

        async function init() {
            if (Platform.OS !== 'web') {
                // Force Landscape for the player
                await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
            }
            setIsReady(true);
            await startSession();
        }
        init();

        // ─── Re-lock landscape if anything (e.g. iframe fullscreen) drifts us to portrait ─
        // The iframe's own fullscreen button can temporarily unlock orientation;
        // we counter it by listening for orientation changes and snapping back.
        let orientationSub: { remove: () => void } | null = null;
        if (Platform.OS !== 'web') {
            orientationSub = ScreenOrientation.addOrientationChangeListener((evt) => {
                if (isClosingRef.value) return; // don't fight our own exit sequence
                const o = evt.orientationInfo.orientation;
                // If we somehow landed in portrait, snap back to landscape
                if (
                    o === ScreenOrientation.Orientation.PORTRAIT_UP ||
                    o === ScreenOrientation.Orientation.PORTRAIT_DOWN
                ) {
                    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
                }
            });
        }

        const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
            isClosingRef.value = true;
            handleClose();
            return true;
        });

        return () => {
            isClosingRef.value = true;
            orientationSub?.remove();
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
        
        // Removed auto-show of instructions as per user request
        
        return () => { 
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
            if (instructionsTimeoutRef.current) clearTimeout(instructionsTimeoutRef.current);
            if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
        };
    }, [showControls]);

    const [isClosing, setIsClosing] = useState(false);

    const handleClose = useCallback(async () => {
        if (isClosing) return; // prevent double-tap
        setIsClosing(true);

        // STEP 1: Instantly slam a black cover over everything.
        // This hides the orientation rotation snap from the user.
        Animated.timing(exitCoverOpacity, {
            toValue: 1,
            duration: 80,
            useNativeDriver: true,
        }).start(async () => {
            // STEP 2: Now safely do orientation + cleanup underneath the black cover
            if (Platform.OS === 'web' && document.fullscreenElement) {
                await document.exitFullscreen().catch(() => {});
            }
            await endSession();

            if (Platform.OS !== 'web') {
                // Lock portrait — the rotation now happens UNDER the black cover
                await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
                // Give the OS a frame to settle the rotation
                await new Promise(resolve => setTimeout(resolve, 120));
            }

            // STEP 3: Navigate back. The destination screen renders behind the cover.
            router.back();
        });
    }, [endSession, router, isClosing]);

    const handleAdBlocked = useCallback(() => {
        setAdBlockedNotice(true);
        if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
        noticeTimeoutRef.current = setTimeout(() => {
            setAdBlockedNotice(false);
        }, 2500);
    }, []);

    const lastSentProgressRef = useRef(0);

    const handleProgress = (seconds: number, duration: number) => {
        lastProgressRef.current = { seconds, duration };
        const sid = sessionIdRef.current;
        
        const currentInterval = Math.floor(seconds / 15);
        const lastInterval = Math.floor(lastSentProgressRef.current / 15);
        
        if (sid && currentInterval > lastInterval && seconds > 0) {
            lastSentProgressRef.current = seconds;
            api.put(`/v1/user/session/${sid}/progress`, {
                currentTime: seconds,
                totalDuration: duration,
            }).catch(() => {});
        }
    };

    if (!isReady) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: '#000' }]}>
                <Stack.Screen options={{ headerShown: false }} />
                <StatusBar hidden />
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
            <StatusBar hidden={true} barStyle="light-content" />

            {/* Instant black exit cover — renders on top of everything to hide orientation rotation */}
            <Animated.View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: '#000', opacity: exitCoverOpacity, zIndex: 9999 }
                ]}
            />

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
                            <TouchableOpacity style={styles.reloadBtn} onPress={handleFixStream}>
                                <Ionicons name="refresh" size={16} color="#fff" />
                                <HText variant="tiny" bold color="#fff" style={{ marginLeft: 6 }}>RELOAD</HText>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.reloadBtn, { marginLeft: 12 }]} 
                                onPress={() => setShowInstructions(true)}
                            >
                                <Ionicons name="information-circle-outline" size={18} color="#fff" />
                                <HText variant="tiny" bold color="#fff" style={{ marginLeft: 6 }}>GUIDE</HText>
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
                        onAdBlocked={handleAdBlocked}
                        onFullscreenRequest={() => {
                            // Re-lock landscape when the iframe requests fullscreen
                            if (Platform.OS !== 'web') {
                                ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
                            }
                        }}
                    />
                    
                    {/* Ads Blocked Feedback */}
                    {adBlockedNotice && (
                        <View style={styles.adNoticeOverlay} pointerEvents="none">
                            <Animated.View style={styles.adNoticeContent}>
                                <Ionicons name="shield-checkmark" size={24} color={Colors.red} />
                                <HText variant="bodyBold" color="#fff" style={{ marginLeft: 10 }}>ADS SKIPPED CLICK AGAIN TO PLAY</HText>
                            </Animated.View>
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
                
                {/* Main center content */}

                {/* Instructions Overlay */}
                {showInstructions && (
                    <View style={styles.instructionOverlay}>
                        <View style={[styles.instructionContent, isLandscape && { width: '70%', padding: 20 }]}>
                            <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />
                            
                            <View style={styles.instructionHeader}>
                                <HText variant="h3" style={{ color: '#fff' }}>Player Guide</HText>
                                <HText variant="tiny" style={{ color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>
                                    Tips for the best viewing experience
                                </HText>
                            </View>

                            <ScrollView 
                                style={styles.instructionScroll}
                                contentContainerStyle={styles.instructionScrollContent}
                                showsVerticalScrollIndicator={false}
                            >
                                <View style={styles.instructionList}>
                                    <View style={styles.guideItem}>
                                        <View style={styles.guideIcon}>
                                            <Ionicons name="shield-checkmark" size={20} color={Colors.red} />
                                        </View>
                                        <View style={styles.guideText}>
                                            <HText variant="body" bold style={{ color: '#fff' }}>Ad-Free Experience</HText>
                                            <HText variant="tiny" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                Our advanced filters automatically block intrusive ads and popups.
                                            </HText>
                                        </View>
                                    </View>

                                    <View style={styles.guideItem}>
                                        <View style={styles.guideIcon}>
                                            <Ionicons name="expand-outline" size={20} color={Colors.red} />
                                        </View>
                                        <View style={styles.guideText}>
                                            <HText variant="body" bold style={{ color: '#fff' }}>Display Scaling</HText>
                                            <HText variant="tiny" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                Double tap the video to toggle between "Fit to Screen" and "Fill Screen".
                                            </HText>
                                        </View>
                                    </View>

                                    <View style={styles.guideItem}>
                                        <View style={styles.guideIcon}>
                                            <Ionicons name="server-outline" size={20} color={Colors.red} />
                                        </View>
                                        <View style={styles.guideText}>
                                            <HText variant="body" bold style={{ color: '#fff' }}>Buffering Issues</HText>
                                            <HText variant="tiny" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                If playback is slow, try switching to a different server for better speed.
                                            </HText>
                                        </View>
                                    </View>

                                    <View style={styles.guideItem}>
                                        <View style={styles.guideIcon}>
                                            <Ionicons name="refresh-circle-outline" size={20} color={Colors.red} />
                                        </View>
                                        <View style={styles.guideText}>
                                            <HText variant="body" bold style={{ color: '#fff' }}>Player Stuck?</HText>
                                            <HText variant="tiny" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                Use the reload button to refresh the stream without losing your progress.
                                            </HText>
                                        </View>
                                    </View>
                                </View>
                            </ScrollView>

                            <TouchableOpacity 
                                style={styles.closeGuideBtn}
                                onPress={() => setShowInstructions(false)}
                                activeOpacity={0.7}
                            >
                                <HText variant="body" bold style={{ color: '#fff' }}>CLOSE GUIDE</HText>
                            </TouchableOpacity>
                        </View>
                    </View>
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
        zIndex: 1000,
        padding: 10,
    },
    instructionContent: {
        width: '90%',
        maxWidth: 600,
        backgroundColor: 'rgba(20, 20, 20, 0.95)',
        borderRadius: 24,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        maxHeight: '90%',
        ...Shadows.l4,
        overflow: 'hidden',
    },
    instructionInner: {
        width: '100%',
    },
    instructionHeader: {
        alignItems: 'center',
        marginBottom: 12,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    instructionScroll: {
        width: '100%',
        marginBottom: 12,
    },
    instructionScrollContent: {
        paddingVertical: 5,
    },
    instructionList: {
        width: '100%',
        gap: 12,
    },
    guideItem: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.03)',
        padding: 12,
        borderRadius: 16,
        alignItems: 'center',
        gap: 14,
    },
    guideIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    guideText: {
        flex: 1,
    },
    closeGuideBtn: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
        marginTop: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    reloadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    adNoticeOverlay: {
        position: 'absolute',
        top: '20%',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 500,
    },
    adNoticeContent: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.85)',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 30,
        borderWidth: 1,
        borderColor: 'rgba(229, 9, 20, 0.4)',
    },
});
