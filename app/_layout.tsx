import "../global.css";
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAppConfig } from '../hooks/useAppConfig';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { supabase } from '../lib/supabase';
import { View, Text, ActivityIndicator } from 'react-native';

export default function RootLayout() {
    const { config, loading: configLoading } = useAppConfig();
    usePushNotifications();
    const [sessionLoading, setSessionLoading] = useState(true);
    const [hasSession, setHasSession] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }: any) => {
            setHasSession(!!session);
            setSessionLoading(false);
        });

        const { data: authListener } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
            setHasSession(!!session);
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, []);

    if (configLoading || sessionLoading) {
        return (
            <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#e50914" />
                <Text style={{ color: '#fff', marginTop: 16 }}>Connecting to Hprime...</Text>
            </View>
        );
    }

    if (config?.maintenance?.enabled) {
        return (
            <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                <Text style={{ color: '#e50914', fontSize: 24, fontWeight: 'bold', marginBottom: 16 }}>Maintenance</Text>
                <Text style={{ color: '#aaa', textAlign: 'center' }}>
                    {config.maintenance.message || "We're currently down for maintenance. Please check back later."}
                </Text>
            </View>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="(auth)/login" options={{ animation: 'fade' }} />
            <Stack.Screen name="(auth)/signup" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="(auth)/onboarding" />
            <Stack.Screen name="media/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack>
    );
}
