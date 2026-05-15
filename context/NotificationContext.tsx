import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import { z } from 'zod';
import { useRouter } from 'expo-router';

// --- Types & Schemas ---
export const NotificationTypeSchema = z.enum([
    'info', 'warning', 'update', 'announcement', 'personal', 'celebration', 'promotion', 'error', 'other'
]);

export const NotificationSchema = z.object({
    id: z.string(),
    title: z.string(),
    body: z.string(),
    type: NotificationTypeSchema.default('other'),
    created_at: z.string(),
    is_personal: z.boolean().optional(),
    action_url: z.string().nullable().optional(),
    data: z.any().optional(),
});

export type HNotification = z.infer<typeof NotificationSchema>;

interface NotificationContextType {
    notifications: HNotification[];
    unreadCount: number;
    loading: boolean;
    activePopup: HNotification | null;
    readIds: Set<string>;
    fetchNotifications: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    handleAction: (notification: HNotification) => Promise<void>;
    dismissPopup: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const STORAGE_KEY = 'hprime_read_notifications';

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const [notifications, setNotifications] = useState<HNotification[]>([]);
    const [readIds, setReadIds] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const [activePopup, setActivePopup] = useState<HNotification | null>(null);
    const router = useRouter();

    // Load read IDs from storage
    useEffect(() => {
        const loadReadIds = async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved) {
                    setReadIds(new Set(JSON.parse(saved)));
                }
            } catch (err) {
                console.error('[Notification] Failed to load read IDs', err);
            }
        };
        loadReadIds();
    }, []);

    const fetchNotifications = useCallback(async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const endpoint = session ? '/v1/notifications/me' : '/v1/notifications/public';
            const response = await api.get(`${endpoint}?limit=20`);
            
            if (response.success) {
                const data = response.data || [];
                const validated = data.map((n: any) => {
                    try {
                        return NotificationSchema.parse(n);
                    } catch (e) {
                        console.error('[Notification] Parse error for item:', n.id, e);
                        return null;
                    }
                }).filter(Boolean) as HNotification[];
                setNotifications(validated);
            }
        } catch (err) {
            console.error('[Notification] Fetch error', err);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial fetch
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 5 * 60 * 1000); // 5 mins
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    // Supabase Realtime
    useEffect(() => {
        const channel = supabase
            .channel('public:notifications')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'notifications' },
                (payload) => {
                    try {
                        const newNotif = NotificationSchema.parse(payload.new);
                        setNotifications(prev => [newNotif, ...prev]);
                        setActivePopup(newNotif);
                    } catch (e) {
                        console.error('[Notification] Realtime parse error', e);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const unreadCount = useMemo(() => {
        return notifications.filter(n => !readIds.has(n.id)).length;
    }, [notifications, readIds]);

    const markAsRead = useCallback(async (id: string) => {
        if (readIds.has(id)) return;
        
        console.log('[Notification] Marking as read:', id);
        const newReadIds = new Set(readIds);
        newReadIds.add(id);
        setReadIds(newReadIds);
        
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(newReadIds)));
        } catch (err) {
            console.error('[Notification] Error saving read state', err);
        }
    }, [readIds]);

    const markAllAsRead = useCallback(async () => {
        console.log('[Notification] Marking all as read');
        const allIds = notifications.map(n => n.id);
        const newReadIds = new Set(allIds);
        setReadIds(newReadIds);
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(newReadIds)));
        } catch (err) {
            console.error('[Notification] Error clearing all', err);
        }
    }, [notifications]);

    const handleAction = useCallback(async (notification: HNotification) => {
        console.log('[Notification] Handling action:', notification.id);
        await markAsRead(notification.id);
        
        if (notification.action_url) {
            try {
                if (notification.action_url.startsWith('/')) {
                    router.push(notification.action_url as any);
                } else if (notification.action_url.startsWith('http')) {
                    await Linking.openURL(notification.action_url);
                }
            } catch (err) {
                console.error('[Notification] Navigation error', err);
            }
        }
    }, [markAsRead, router]);

    const dismissPopup = () => setActivePopup(null);

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            loading,
            activePopup,
            readIds,
            fetchNotifications,
            markAsRead,
            markAllAsRead,
            handleAction,
            dismissPopup,
        }}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
}
