import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { View } from 'react-native';
import { AuthTransition } from '../lib/authTransition';

/**
 * Root Index — Auth Gate
 *
 * This screen performs the auth check and immediately redirects.
 * The LDR cinematic animation is handled by the ROOT _layout.tsx overlay,
 * so this screen renders nothing visible — just a black screen
 * that sits behind the overlay while the redirect happens.
 *
 * Onboarding is now handled by OnboardingGuard on the Home tab so it
 * appears gracefully after the homepage has loaded.
 */
export default function Index() {
    const [authenticated, setAuthenticated] = useState<boolean | null>(null);

    useEffect(() => {
        async function checkAuth() {
            const { data: { session } } = await supabase.auth.getSession();
            setAuthenticated(!!session);
        }
        checkAuth();
    }, []);

    if (authenticated === null) {
        return <View style={{ flex: 1, backgroundColor: '#000' }} />;
    }

    if (!authenticated) return <Redirect href="/(auth)/login" />;

    // Trigger post-auth dissolve if this navigation came from login
    AuthTransition.trigger();
    return <Redirect href="/(tabs)" />;
}
