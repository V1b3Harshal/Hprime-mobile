import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import { View } from 'react-native';
import { AuthTransition } from '../lib/authTransition';

/**
 * Root Index — Auth Gate
 * 
 * This screen performs the auth check and immediately redirects.
 * The LDR cinematic animation is handled by the ROOT _layout.tsx overlay,
 * so this screen renders nothing visible — just a black screen 
 * that sits behind the overlay while the redirect happens.
 */
export default function Index() {
    const [status, setStatus] = useState<'loading' | 'unauth' | 'onboarding' | 'ready'>('loading');

    useEffect(() => {
        async function checkStatus() {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                setStatus('unauth');
                return;
            }

            try {
                const profileRes = await api.get('/v1/user/profile');
                if (profileRes.success && profileRes.data.onboarding_complete === false) {
                    setStatus('onboarding');
                } else {
                    setStatus('ready');
                }
            } catch (e) {
                // If profile fetch fails, assume ready to avoid blocking user
                setStatus('ready');
            }
        }
        checkStatus();
    }, []);

    if (status === 'loading') {
        return <View style={{ flex: 1, backgroundColor: '#000' }} />;
    }

    if (status === 'unauth') return <Redirect href="/(auth)/login" />;
    if (status === 'onboarding') return <Redirect href="/(auth)/onboarding" />;

    // Trigger post-auth dissolve if this navigation came from login
    AuthTransition.trigger();
    return <Redirect href="/(tabs)" />;
}
