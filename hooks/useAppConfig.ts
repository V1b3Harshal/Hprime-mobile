import { useState, useEffect } from 'react';
import Constants from 'expo-constants';
import { setApiBaseUrl } from '../lib/api';

// Pointing to Local Backend for dev
const getLocalIp = () => {
    // Expo Go / Dev Client: Try to get host machine IP
    const hostUri = Constants.expoConfig?.hostUri || Constants.dbgHost || '';
    const host = hostUri.split(':')[0];
    if (host) return host;
    
    // Fallback for Android Emulator
    return '10.0.2.2';
};

const FALLBACK_CONFIG_URL = `https://api.hprime.xyz/api/config`;
// const FALLBACK_CONFIG_URL = __DEV__ ? `http://${getLocalIp()}:3000/api/config` : `https://api.hprime.xyz/api/config`;

export interface AppConfig {
    maintenance: { enabled: boolean; message?: string };
    marquee: { enabled: boolean; message?: string; type?: string };
    providers: Record<string, { active: boolean; mode: 'direct' | 'proxy' }>;
    version: { min: string; latest: string; updateUrl?: string };
    workerUrl: string;
    apiBaseUrl: string;
}

export function useAppConfig() {
    const [config, setConfig] = useState<AppConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchConfig() {
            try {
                const res = await fetch(FALLBACK_CONFIG_URL);
                if (!res.ok) throw new Error('Failed to fetch config');
                const data = await res.json();
                
                // Only accept HTTPS production URLs — never local/emulator addresses
                const LOCAL_PATTERNS = ['localhost', '127.0.0.1', '10.0.2.2', '192.168.'];
                const isLocalUrl = (url: string) => LOCAL_PATTERNS.some(p => url.includes(p));
                
                // Allow local URLs in development
                if (data.apiBaseUrl && (__DEV__ || !isLocalUrl(data.apiBaseUrl))) {
                    setApiBaseUrl(data.apiBaseUrl);
                }

                
                setConfig(data);
            } catch (e) {
                console.error('Config fetch error:', e);
                setError('Using fallback config...');
                
                // Fallback to hosted URL even on error
                setConfig({
                    maintenance: { enabled: false },
                    marquee: { enabled: false },
                    providers: {
                        peachify: { active: true, mode: 'direct' },
                        embedmaster: { active: true, mode: 'direct' },
                        vidapi: { active: true, mode: 'proxy' },
                        vidsrc: { active: true, mode: 'proxy' },
                        vidrock: { active: true, mode: 'proxy' },
                        '111movies': { active: true, mode: 'proxy' }
                    },
                    version: { min: '1.0.0', latest: '1.0.0' },
                    workerUrl: 'https://embed-proxy.v1b3-content.workers.dev',
                    apiBaseUrl: `https://api.hprime.xyz`
                });
            } finally {
                setLoading(false);
            }
        }
        fetchConfig();
    }, []);

    return { config, loading, error };
}
