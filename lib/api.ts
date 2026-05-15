import { supabase } from './supabase';
import * as Device from 'expo-device';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

export interface MediaItem {
  id: number | string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  content_id?: number | string;
  content_type?: 'movie' | 'tv';
  media_type?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_count?: number;
  progress?: number; // 0–1 for continue watching
  logo_path?: string | null;
  is_in_watchlist?: boolean;
}

import Constants from 'expo-constants';

// Automatic Local IP Detection for physical devices
const getBaseUrl = () => {
    if (Platform.OS === 'web') return 'http://localhost:3000';
    
    // Expo Go / Dev Client: Try to get host machine IP
    const hostUri = Constants.expoConfig?.hostUri || Constants.dbgHost || '';
    const host = hostUri.split(':')[0];
    
    if (host) return `http://${host}:3000`;
    
    // Emulator Fallbacks
    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};

let BASE_URL = `https://hprime-backend.onrender.com`;
// let BASE_URL = getBaseUrl();

export function setApiBaseUrl(url: string) {
    // On web, we always want localhost for local development, never the emulator alias 10.0.2.2
    if (Platform.OS === 'web' && url.includes('10.0.2.2')) {
        console.log('[API] Ignoring emulator URL on web, keeping localhost');
        return;
    }
    
    if (url.startsWith('http')) {
        BASE_URL = url;
    } else {
        BASE_URL = `https://${url}`;
    }
}

export async function getDeviceFingerprint() {
    const raw = `${Device.osBuildId || 'unknown'}-${Device.modelId || 'unknown'}-${Device.osVersion || 'unknown'}-${Platform.OS}`;
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
}

export const api = {
    async get(endpoint: string) {
        return this.request(endpoint, { method: 'GET' });
    },
    async post(endpoint: string, body?: any) {
        return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
    },
    async put(endpoint: string, body?: any) {
        return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
    },
    async request(endpoint: string, options: RequestInit = {}) {
        const { data: { session } } = await supabase.auth.getSession();
        const fingerprint = await getDeviceFingerprint();

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'X-App-Platform': Platform.OS,
            'X-Fingerprint': fingerprint,
            ...((options.headers as Record<string, string>) || {}),
        };

        if (session?.access_token) {
            headers['Authorization'] = `Bearer ${session.access_token}`;
        }

        const url = `${BASE_URL}${endpoint}`;
        console.log(`[API] ${options.method || 'GET'} ${url}`);

        const res = await fetch(url, { ...options, headers });
        let data;
        try {
            data = await res.json();
        } catch {
            data = await res.text();
        }

        if (!res.ok) {
            throw { status: res.status, data };
        }
        return data;
    }
};

// ─────────────────────────────────────────────────────────
// Media Helpers
// ─────────────────────────────────────────────────────────

export function getTmdbImage(path: string | null | undefined, size: 'w342' | 'w500' | 'w780' | 'w1280' | 'original' = 'w500') {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function getMediaTitle(media: any, type: 'movie' | 'tv') {
  if (!media) return '';
  return type === 'movie' ? media.title || media.name : media.name || media.title;
}
