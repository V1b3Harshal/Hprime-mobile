import { useState, useEffect } from 'react';
import { setApiBaseUrl } from '../lib/api';

// Pointing to Hosted Backend
const FALLBACK_CONFIG_URL = `https://hprime-backend.onrender.com/api/config`;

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
                
                if (data.apiBaseUrl && !data.apiBaseUrl.includes('localhost')) {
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
                        vidapi: { active: true, mode: 'proxy' }
                    },
                    version: { min: '1.0.0', latest: '1.0.0' },
                    workerUrl: 'https://embed-proxy.v1b3-content.workers.dev',
                    apiBaseUrl: `https://hprime-backend.onrender.com`
                });
            } finally {
                setLoading(false);
            }
        }
        fetchConfig();
    }, []);

    return { config, loading, error };
}
