import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
    View, StyleSheet, TouchableOpacity, ActivityIndicator,
    Platform, StatusBar, Text, useWindowDimensions, BackHandler,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ScreenOrientation from 'expo-screen-orientation';
import StreamPlayer from '../../components/StreamPlayer';
import { api } from '../../lib/api';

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
    const sessionIdRef = useRef<string | null>(null);
    const lastProgressRef = useRef({ seconds: 0, duration: 0 });

    // ─── Session management ──────────────────────────────────────────────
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
        
        // Clear immediately to prevent double-firing if user double-clicks back or unmounts concurrently
        sessionIdRef.current = null; 
        
        try {
            await api.post(`/v1/user/session/${sid}/end`, {
                watchedDuration: lastProgressRef.current.seconds,
                totalDuration: lastProgressRef.current.duration,
            });
        } catch (e) {
            console.error('End session error:', e);
        }
    }, []);

    // ─── Hardware back button ────────────────────────────────────────────
    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            handleClose();
            return true; // consume the event
        });
        return () => sub.remove();
    }, []);

    // ─── Screen orientation + init ───────────────────────────────────────
    useEffect(() => {
        async function init() {
            // Hide system UI
            StatusBar.setHidden(true, 'fade');
            if (Platform.OS !== 'web') {
                await ScreenOrientation.unlockAsync();
            }
            setIsReady(true);
            await startSession();
        }
        init();

        return () => {
            StatusBar.setHidden(false, 'fade');
            endSession();
            if (Platform.OS !== 'web') {
                ScreenOrientation.unlockAsync();
            }
        };
    }, []);

    // ─── Close handler ───────────────────────────────────────────────────
    const handleClose = useCallback(async () => {
        await endSession();
        StatusBar.setHidden(false, 'fade');
        if (Platform.OS !== 'web') {
            await ScreenOrientation.unlockAsync();
        }
        router.back();
    }, [endSession, router]);

    // ─── Progress handler ────────────────────────────────────────────────
    const handleProgress = (seconds: number, duration: number) => {
        lastProgressRef.current = { seconds, duration };
        const sid = sessionIdRef.current;
        if (sid && Math.floor(seconds) % 15 === 0 && seconds > 0) {
            api.put(`/v1/user/session/${sid}/progress`, {
                watchedDuration: seconds,
                totalDuration: duration,
            }).catch(() => {});
        }
    };

    // ─── Loading state ───────────────────────────────────────────────────
    if (!isReady) {
        return (
            <View style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <StatusBar hidden />
                <ActivityIndicator size="large" color="#e50914" />
            </View>
        );
    }

    // ─── Render ──────────────────────────────────────────────────────────
    return (
        <View style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar hidden />

            {/* Static Header (Hidden in landscape) */}
            {!isLandscape && (
                <View style={styles.staticHeader}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={handleClose}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.titleText} numberOfLines={1}>
                        {title}
                        {mediaType === 'tv' && season && episode
                            ? ` · S${season}E${episode}`
                            : ''}
                    </Text>
                </View>
            )}

            {/* Video Player Box Container */}
            <View style={[styles.playerBox, isLandscape && styles.playerBoxLandscape]}>
                <StreamPlayer
                    tmdbId={tmdbId}
                    mediaType={mediaType}
                    season={season}
                    episode={episode}
                    provider={provider}
                    workerUrl={workerUrl}
                    refreshKey={0}
                    onProgress={handleProgress}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center', // Center the "box" vertically
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    playerBox: {
        flex: 1, // Adaptive: take all available space below header
        width: '100%',
        backgroundColor: '#000',
    },
    playerBoxLandscape: {
        flex: 1, 
    },
    staticHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 40, // Add safe area padding manually since we hide status bar
        paddingHorizontal: 16,
        paddingBottom: 16,
        backgroundColor: '#000',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    titleText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        flex: 1,
    },
});
