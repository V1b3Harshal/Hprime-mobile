import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import { Ionicons } from '@expo/vector-icons';
import { HText } from '../components/base/HText';
import { Colors, S, R, T } from '../constants/Theme';

interface Profile {
  display_name?: string;
  email?: string;
  avatar_url?: string;
}
interface Stats {
  totalHours?: number;
  moviesWatched?: number;
  tvShowsWatched?: number;
}

const MENU_ITEMS = [
  { icon: 'bookmark-outline' as const, label: 'My List', action: () => Alert.alert('Coming Soon') },
  { icon: 'settings-outline' as const, label: 'Settings', action: () => Alert.alert('Coming Soon') },
  { icon: 'chatbubble-ellipses-outline' as const, label: 'Send Feedback', action: () => Alert.alert('Coming Soon') },
  { icon: 'help-circle-outline' as const, label: 'Help & Support', action: () => Alert.alert('Coming Soon') },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/v1/user/profile'),
      api.get('/v1/user/profile/statistics').catch(() => null),
    ]).then(([p, s]) => {
      if (p?.success) setProfile(p.data);
      if (s?.success) setStats(s.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const initials = profile?.display_name
    ? profile.display_name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + S.lg, paddingBottom: 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.webContainer}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.red} />
        </View>
      ) : (
        <>
          {/* Avatar + Name */}
          <View style={styles.hero}>
            <View style={styles.avatar}>
              <HText variant="h2" bold color="#fff">{initials}</HText>
            </View>
            <HText variant="h3" bold style={{ marginTop: S.md }}>
              {profile?.display_name || 'Hprime User'}
            </HText>
            <HText variant="caption" color={Colors.textMuted} style={{ marginTop: 2 }}>
              {profile?.email || ''}
            </HText>
          </View>

          {/* Stats */}
          {stats && (
            <View style={styles.statsRow}>
              <StatBox value={`${stats.totalHours ?? 0}h`} label="Watched" />
              <View style={styles.divider} />
              <StatBox value={String(stats.moviesWatched ?? 0)} label="Movies" />
              <View style={styles.divider} />
              <StatBox value={String(stats.tvShowsWatched ?? 0)} label="Shows" />
            </View>
          )}

          {/* Menu */}
          <View style={styles.menu}>
            {MENU_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.menuItem}
                onPress={item.action}
                activeOpacity={0.7}
              >
                <View style={styles.menuIcon}>
                  <Ionicons name={item.icon} size={20} color={Colors.textSecondary} />
                </View>
                <HText variant="body" style={{ flex: 1 }}>{item.label}</HText>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Sign out */}
          <TouchableOpacity style={styles.signOut} onPress={handleLogout} activeOpacity={0.7}>
            <Ionicons name="log-out-outline" size={20} color={Colors.red} />
            <HText variant="body" bold color={Colors.red} style={{ marginLeft: S.md }}>
              Sign Out
            </HText>
          </TouchableOpacity>

          <HText variant="tiny" color={Colors.textMuted} align="center" style={{ marginTop: S.xl }}>
            Hprime v1.0.0
          </HText>
        </>
      )}
      </View>
    </ScrollView>
  );
}

function StatBox({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statBox}>
      <HText variant="h3" bold>{value}</HText>
      <HText variant="tiny" color={Colors.textMuted}>{label}</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    alignItems: 'center',
  },
  webContainer: {
    width: '100%',
    maxWidth: 600, // Narrower for profile look
  },
  center: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    paddingVertical: S.xl,
    paddingHorizontal: S.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.red,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: S.lg,
    marginBottom: S.xl,
    backgroundColor: Colors.surface,
    borderRadius: R.md,
    padding: S.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  divider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: S.xs,
  },
  menu: {
    marginHorizontal: S.lg,
    backgroundColor: Colors.surface,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: S.lg,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: S.md,
    paddingHorizontal: S.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuIcon: {
    width: 32,
    alignItems: 'center',
    marginRight: S.md,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: S.lg,
    paddingVertical: S.md,
    backgroundColor: Colors.surface,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: `${Colors.red}40`,
  },
});
