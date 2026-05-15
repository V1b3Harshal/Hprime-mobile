import React from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Platform, useWindowDimensions, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Colors, R } from '../../constants/Theme';
import { HText } from '../base/HText';
import { router } from 'expo-router';
import Svg, { Path, G } from 'react-native-svg';
import { supabase } from '../../lib/supabase';
import { useNotifications } from '../../context/NotificationContext';

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

interface TopHeaderProps {
    scrollY: Animated.Value;
}

export function TopHeader({ scrollY }: TopHeaderProps) {
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isTablet = width > 768;

    // Entry animation
    const entryAnim = React.useRef(new Animated.Value(0)).current;
    
    React.useEffect(() => {
        Animated.timing(entryAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
    }, []);


    // Handle Android status bar spacing + iOS notch
    const safeTop = Math.max(insets.top, Platform.OS === 'android' ? 16 : 0);

    const handleLogout = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out',
                style: 'destructive',
                onPress: async () => {
                    await supabase.auth.signOut();
                    router.replace('/(auth)/login');
                },
            },
        ]);
    };
    const { unreadCount } = useNotifications();

    return (
        <Animated.View style={[
            styles.wrapper,
            { 
                top: 0,
                opacity: entryAnim,
                transform: [{
                    translateY: entryAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-20, 0]
                    })
                }]
            }
        ]}>
            <View style={[
                styles.container, 
                isTablet && styles.containerTablet,
                { 
                    height: safeTop + 60,
                    paddingTop: safeTop
                }
            ]}>
                <View style={[styles.floatingContainer, { backgroundColor: 'transparent' }]}>
                    <Animated.View style={[
                        StyleSheet.absoluteFill,
                        { 
                            backgroundColor: scrollY.interpolate({
                                inputRange: [0, 80],
                                outputRange: ['rgba(18, 8, 8, 0.4)', 'rgba(18, 8, 8, 0.85)'],
                                extrapolate: 'clamp',
                            }),
                        }
                    ]} />
                    <BlurView
                        tint="dark"
                        intensity={95}
                        experimentalBlurMethod="dimezisBlurView"
                        style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'android' ? 'rgba(12, 5, 5, 0.85)' : 'transparent' }]}
                    />
                </View>
                
                <View style={styles.contentWrapper}>
                    <View style={styles.content}>
                        <TouchableOpacity 
                            onPress={() => router.push('/')}
                            style={styles.logoContainer}
                            activeOpacity={0.7}
                        >
                            <Svg width={100} height={25} viewBox="0 0 68 17">
                                <G fill={Colors.red}>
                                    <Path d="m 4.960927,8.681629 v -0.82683 h -0.826821 v 0.82683 z m 5.787749,0 v -0.82683 h -4.960927 v 0.82683 z m -7.441391,0 v -0.82683 h -2.480464 v 0.82683 z m 0.826821,-2.06706 v -6.614568 h 0.826821 v 6.614568 h 3.307286 v -4.1341 h 3.307285 v 11.57549 H 8.268213 v -4.1341 H 4.960927 v 6.61457 H 4.134106 v -6.61457 H 3.307285 v 4.1341 H 0 V 2.480469 h 3.307285 v 4.1341 z" />
                                    <Path d="m 20.637459,2.050519 q 1.653644,0 2.819464,1.16582 1.17408,1.16581 1.17408,2.81946 0,1.65364 -1.17408,2.82773 -1.16582,1.16581 -2.819464,1.16581 h -4.754223 v 4.02662 h -3.19153 v -12.00544 h 3.19153 v 4.78729 h 4.770759 q 0.330729,0 0.562239,-0.23151 0.23151,-0.23977 0.23151,-0.5705 0,-0.33073 -0.23151,-0.56224 -0.23151,-0.23151 -0.562239,-0.23151 h -4.770759 v -3.19153 z m 15.172174,6.9701 2.97655,8.18553 h -3.59667 l -2.61275,-7.17681 h -2.6541 v -3.19153 h 3.27421 q 0.33073,0 0.56224,-0.23151 0.23151,-0.23977 0.23151,-0.5705 0,-0.33073 -0.23151,-0.56224 -0.23151,-0.23151 -0.56224,-0.23151 h -4.77076 v 8.81391 h -3.19153 v -12.00544 h 7.94575 q 1.2485,-0.008 2.27376,0.7028 1.02526,0.70279 1.46348,1.86861 0.43821,1.16582 0.13229,2.37298 -0.29766,1.20716 -1.24023,2.02571 z m 5.43221,5.03534 h -3.19153 v -12.00544 h 3.19153 z m 11.01326,-12.00544 h 3.84472 v 12.00544 h -3.19153 v -6.73032 l -4.06796,6.73032 -3.79511,-6.52362 v 6.52362 h -3.19153 v -12.00544 h 3.87779 l 3.10885,5.62238 z m 15.88324,0 v 3.19153 h -8.22687 v 5.62238 h 8.22687 v 3.19153 h -11.4184 v -12.00544 z m -1.09967,7.59849 h -5.73814 v -3.19153 h 5.73814 z" />
                                </G>
                            </Svg>
                        </TouchableOpacity>
                        
                        <View style={styles.rightSection}>
                            <TouchableOpacity 
                                style={styles.iconBtn} 
                                onPress={() => router.push('/notifications')}
                                activeOpacity={0.7}
                            >
                                <View style={styles.notificationWrap}>
                                    <Ionicons name="notifications-outline" size={24} color="#fff" />
                                    {unreadCount > 0 && (
                                        <View style={styles.badge}>
                                            <HText variant="tiny" bold color="#fff" style={{ fontSize: 9 }}>{unreadCount}</HText>
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>


                            <TouchableOpacity 
                                style={styles.iconBtn} 
                                onPress={handleLogout}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="log-out-outline" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        paddingHorizontal: 0,
    },
    container: {
        width: '100%',
    },
    containerTablet: {
        width: '100%',
    },
    floatingContainer: {
        ...StyleSheet.absoluteFillObject,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        overflow: 'hidden',
        borderBottomWidth: 1,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderColor: 'rgba(255,255,255,0.1)', // Universal structural border
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 10,
    },
    contentWrapper: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        width: '100%',
        maxWidth: 1200,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20, // Synchronized with global padding
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    iconBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    notificationWrap: {
        position: 'relative',
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -4,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: Colors.red,
        borderWidth: 1.5,
        borderColor: '#120808', // Match header dark background
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 2,
    },
});
