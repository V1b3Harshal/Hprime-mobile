import { supabase } from './supabase';
import * as Device from 'expo-device';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

// Switching to Hosted Backend for stability and real data
let BASE_URL = `https://hprime-backend.onrender.com`;

export function setApiBaseUrl(url: string) {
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
