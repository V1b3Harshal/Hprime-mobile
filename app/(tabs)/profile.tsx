import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { supabase } from '../../lib/supabase';
import { api } from '../../lib/api';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IS_TV, TV } from '../../hooks/useTVDetection';
import { HText } from '../../components/base/HText';

export default function ProfileScreen() {
    const [profile, setProfile] = useState<any>(null);
    const [stats, setStats] = useState<any>(null);

    useEffect(() => {
        async function fetchProfileData() {
            try {
                const [profileRes, statsRes] = await Promise.all([
                    api.get('/v1/user/profile'),
                    api.get('/v1/user/profile/statistics').catch(() => ({ data: { totalHours: 0, moviesWatched: 0, tvShowsWatched: 0 } }))
                ]);
                if (profileRes.success) setProfile(profileRes.data);
                if (statsRes.success) setStats(statsRes.data);
            } catch (e) {
                console.error("Profile fetch error", e);
            }
        }
        fetchProfileData();
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.replace('/(auth)/login');
    };

    return (
        <ScrollView 
            className="flex-1 bg-netflix-bg"
            style={IS_TV ? { paddingLeft: TV.sidebarWidth } : {}}
        >
            <View className={`items-center border-b border-[#222] ${IS_TV ? "p-12" : "p-8"}`}>
                <View className={`bg-[#333] justify-center items-center mb-4 ${IS_TV ? "w-[120px] h-[120px] rounded-[60px]" : "w-20 h-20 rounded-full"}`}>
                    <HText className={`font-bold ${IS_TV ? "text-5xl" : "text-3xl"}`}>
                        {profile?.display_name?.charAt(0)?.toUpperCase() || '?'}
                    </HText>
                </View>
                <HText className={`font-bold mb-1 ${IS_TV ? "text-[36px]" : "text-2xl"}`}>
                    {profile?.display_name || 'Loading...'}
                </HText>
                <HText className={`text-[#888] ${IS_TV ? "text-xl" : "text-sm"}`}>
                    {profile?.email}
                </HText>
            </View>

            {stats && (
                <View className={`flex-row border-b border-[#222] ${IS_TV ? "p-12" : "p-6"}`}>
                    <View className="flex-1 items-center">
                        <HText className={`font-bold mb-1 ${IS_TV ? "text-[36px]" : "text-2xl"}`}>{stats.totalHours || 0}h</HText>
                        <HText className={`text-[#888] ${IS_TV ? "text-lg" : "text-xs"}`}>Watched</HText>
                    </View>
                    <View className="flex-1 items-center">
                        <HText className={`font-bold mb-1 ${IS_TV ? "text-[36px]" : "text-2xl"}`}>{stats.moviesWatched || 0}</HText>
                        <HText className={`text-[#888] ${IS_TV ? "text-lg" : "text-xs"}`}>Movies</HText>
                    </View>
                    <View className="flex-1 items-center">
                        <HText className={`font-bold mb-1 ${IS_TV ? "text-[36px]" : "text-2xl"}`}>{stats.tvShowsWatched || 0}</HText>
                        <HText className={`text-[#888] ${IS_TV ? "text-lg" : "text-xs"}`}>Shows</HText>
                    </View>
                </View>
            )}

            <View className={IS_TV ? "p-8" : "p-4"}>
                <TouchableOpacity 
                    className="flex-row items-center py-4 border-b border-[#111]" 
                    onPress={() => Alert.alert('Coming Soon', 'Settings will be available soon.')}
                    // @ts-ignore
                    isTVSelectable={true}
                    hasTVPreferredFocus={IS_TV}
                >
                    <Ionicons name="settings-outline" size={IS_TV ? 32 : 24} color="#fff" />
                    <HText className={`ml-4 ${IS_TV ? "text-2xl ml-6" : "text-base"}`}>Settings</HText>
                </TouchableOpacity>

                <TouchableOpacity 
                    className="flex-row items-center py-4 border-b border-[#111]" 
                    onPress={() => Alert.alert('Coming Soon', 'Feedback form will be available soon.')}
                    // @ts-ignore
                    isTVSelectable={true}
                >
                    <Ionicons name="chatbubble-ellipses-outline" size={IS_TV ? 32 : 24} color="#fff" />
                    <HText className={`ml-4 ${IS_TV ? "text-2xl ml-6" : "text-base"}`}>Send Feedback</HText>
                </TouchableOpacity>

                <TouchableOpacity 
                    className="flex-row items-center py-4 mt-4" 
                    onPress={handleLogout}
                    // @ts-ignore
                    isTVSelectable={true}
                >
                    <Ionicons name="log-out-outline" size={IS_TV ? 32 : 24} color="#e50914" />
                    <HText className={`font-bold text-netflix-red ml-4 ${IS_TV ? "text-2xl ml-6" : "text-base"}`}>Log Out</HText>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}
