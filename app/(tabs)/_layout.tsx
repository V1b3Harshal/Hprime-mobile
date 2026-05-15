import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Tabs } from 'expo-router';
import { IS_TV } from '../../hooks/useTVDetection';
import { TVSidebar } from '../../components/tv/TVSidebar';
import { CustomTabBar } from '../../components/CustomTabBar';

/**
 * TabLayout — Clean layout with NO loader logic.
 * 
 * The cinematic LDR overlay is now handled exclusively at the root _layout.tsx level,
 * so this layout is free of any loading state management.
 */
export default function TabLayout() {
    return (
        <View style={styles.container}>
            {IS_TV && <TVSidebar />}

            <Tabs
                tabBar={(props) => <CustomTabBar {...props} />}
                screenOptions={{
                    headerShown: false,
                    sceneStyle: { backgroundColor: '#000' },
                }}
            >
                <Tabs.Screen name="index" options={{ title: 'Home' }} />
                <Tabs.Screen name="browse" options={{ title: 'Search' }} />
                <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
                
                <Tabs.Screen name="notifications" options={{ href: null }} />
                
                {/* Hidden Media Screens (to keep the bottom dock) */}
                <Tabs.Screen name="media" options={{ href: null }} />
            </Tabs>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
});
