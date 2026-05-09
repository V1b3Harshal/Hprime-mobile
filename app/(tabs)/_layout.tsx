import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IS_TV } from '../../hooks/useTVDetection';
import { TVSidebar } from '../../components/tv/TVSidebar';

/**
 * Tab Layout — matches the webapp's dark aesthetic:
 * - Pure black (#000) background
 * - #e50914 active tint (matches webapp primary color)
 * - #666 inactive (matches webapp muted-foreground)
 * - Subtle #181818 border (matches webapp card color)
 */
export default function TabLayout() {
    return (
        <View style={styles.container}>
            {IS_TV && <TVSidebar />}

            <Tabs
                screenOptions={{
                    headerShown: false,
                    tabBarStyle: IS_TV
                        ? { display: 'none' }
                        : {
                            backgroundColor: '#000',
                            borderTopColor: '#181818',
                            borderTopWidth: 1,
                            height: 56,
                            paddingBottom: 6,
                            paddingTop: 6,
                          },
                    tabBarActiveTintColor: '#e50914',
                    tabBarInactiveTintColor: '#666',
                    tabBarLabelStyle: {
                        fontSize: 10,
                        fontWeight: '600',
                    },
                    sceneStyle: { backgroundColor: '#000' },
                }}
            >
                <Tabs.Screen
                    name="index"
                    options={{
                        title: 'Home',
                        tabBarIcon: ({ color, size }) => <Ionicons name="home" size={22} color={color} />,
                    }}
                />
                <Tabs.Screen
                    name="browse"
                    options={{
                        title: 'Search',
                        tabBarIcon: ({ color, size }) => <Ionicons name="search" size={22} color={color} />,
                    }}
                />
                <Tabs.Screen
                    name="profile"
                    options={{
                        title: 'Profile',
                        tabBarIcon: ({ color, size }) => <Ionicons name="person" size={22} color={color} />,
                    }}
                />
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
