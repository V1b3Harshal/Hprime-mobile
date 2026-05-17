import React, { useState, useRef, memo, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Animated,
  Image,
  Dimensions,
  ImageBackground,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HText } from '../../components/base/HText';
import { HSwitch } from '../../components/base/HSwitch';
import { TopHeader } from '../../components/layout/TopHeader';
import { Colors, S, R, Shadows } from '../../constants/Theme';
import { supabase } from '../../lib/supabase';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { useProfile } from '../../hooks/useProfile';
import * as ImagePicker from 'expo-image-picker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HERO_HEIGHT = SCREEN_WIDTH * 0.9;

/**
 * SettingsScreen — Cinematic Design.
 * Now wired to real backend profile (avatar, name, email).
 */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const { profile, loading: profileLoading, updateProfile, uploadAvatar, refresh } = useProfile();

  // Toggles
  const [notifications, setNotifications] = useState(true);
  const [isFeedbackVisible, setIsFeedbackVisible] = useState(false);

  // Name editing
  const [nameEditVisible, setNameEditVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  // Avatar editing
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Email from Supabase session
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user?.email) {
        setSessionEmail(session.user.email);
      }
    });
  }, []);

  useEffect(() => {
    if (profile?.displayName) {
      setNewName(profile.displayName);
    }
  }, [profile?.displayName]);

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

  const handlePickAvatar = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to your photo library to change your profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setIsUploadingAvatar(true);
        try {
          await uploadAvatar(result.assets[0].uri);
          Alert.alert('Success', 'Profile picture updated');
        } catch (e: any) {
          Alert.alert('Upload Failed', e?.message || 'Could not upload avatar');
        } finally {
          setIsUploadingAvatar(false);
        }
      }
    } catch (e) {
      console.error('Avatar picker error:', e);
      Alert.alert('Error', 'Failed to open photo library');
    }
  }, [uploadAvatar]);

  const handleSaveName = useCallback(async () => {
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      Alert.alert('Invalid Name', 'Name must be at least 2 characters');
      return;
    }
    setIsSavingName(true);
    const ok = await updateProfile({ displayName: trimmed });
    setIsSavingName(false);
    if (ok) {
      setNameEditVisible(false);
      Alert.alert('Saved', 'Your display name has been updated');
    } else {
      Alert.alert('Error', 'Failed to update name. Please try again.');
    }
  }, [newName, updateProfile]);

  // Determine what to show for avatar
  const avatarUri = profile?.avatar || null;

  return (
    <View style={styles.root}>
      <TopHeader scrollY={scrollY} />

      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* ── Immersive Profile Hero Section ── */}
        <View style={styles.heroContainer}>
          <ImageBackground
            source={require('../../assets/login-bg.jpg')}
            style={styles.heroImage}
            imageStyle={styles.heroImageInner}
            resizeMode="cover"
          >
            <LinearGradient
              colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)', Colors.bg]}
              style={StyleSheet.absoluteFill}
            />

            <View style={styles.profileHeroContent}>
              <View style={styles.avatarWrap}>
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={[styles.avatar, { backgroundColor: '#1a1a1a', justifyContent: 'center', alignItems: 'center' }]}>
                    <Ionicons name="person" size={40} color="rgba(255,255,255,0.2)" />
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.editAvatarBtn, isUploadingAvatar && { opacity: 0.7 }]}
                  activeOpacity={0.8}
                  onPress={handlePickAvatar}
                  disabled={isUploadingAvatar}
                >
                  {isUploadingAvatar ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Ionicons name="camera" size={16} color="#000" />
                  )}
                </TouchableOpacity>
              </View>

              <HText variant="h1" bold style={styles.userName}>
                {profile?.displayName || 'User'}
              </HText>
              <HText variant="body" color="rgba(255,255,255,0.6)">Premium Member</HText>
            </View>
          </ImageBackground>
        </View>

        {/* ── Settings Rows Container ── */}
        <View style={styles.rowsContainer}>

          <SettingsGroup title="Account Security" bgColor="rgba(255,255,255,0.12)">
            <SettingsItem
              icon="mail-outline"
              label="Email Address"
              value={sessionEmail || 'Loading...'}
              onPress={() => {}}
            />
            <SettingsItem
              icon="person-outline"
              label="Display Name"
              value={profile?.displayName || 'Not set'}
              onPress={() => setNameEditVisible(true)}
            />
            <SettingsItem
              icon="key-outline"
              label="Change Password"
              onPress={() => Alert.alert('Check Email', 'A reset link has been sent.')}
            />
          </SettingsGroup>

          <SettingsGroup title="App Preferences" bgColor="rgba(255,255,255,0.08)">
            <View style={styles.item}>
              <View style={styles.iconWrap}>
                <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
              </View>
              <HText variant="body" style={{ flex: 1 }}>Push Notifications</HText>
              <HSwitch
                value={notifications}
                onValueChange={setNotifications}
              />
            </View>
            <SettingsItem
              icon="globe-outline"
              label="App Language"
              value="English (US)"
              onPress={() => {}}
            />
          </SettingsGroup>

          <SettingsGroup title="Support & Feedback" bgColor="rgba(255, 255, 255, 0.05)">
            <SettingsItem
              icon="chatbubble-ellipses-outline"
              label="Send Feedback"
              onPress={() => setIsFeedbackVisible(true)}
            />
            <SettingsItem
              icon="document-text-outline"
              label="Privacy Policy"
              onPress={() => {}}
            />
          </SettingsGroup>

          <SettingsGroup title="App Information" bgColor="rgba(255, 255, 255, 0.02)">
            <View style={styles.item}>
               <View style={styles.iconWrap}>
                <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
              </View>
              <HText variant="body" style={{ flex: 1 }}>Version</HText>
              <HText variant="body" color={Colors.textSecondary}>1.0.4 (B-42)</HText>
            </View>
          </SettingsGroup>

          {/* ── Sign Out Button ── */}
          <View style={styles.logoutWrapper}>
            <TouchableOpacity style={styles.signOutBtn} onPress={handleLogout} activeOpacity={0.8}>
              <Ionicons name="log-out" size={18} color="#000" />
              <HText variant="body" bold color="#000" style={{ marginLeft: 8 }}>Sign Out</HText>
            </TouchableOpacity>
          </View>

          <HText variant="tiny" color="rgba(255,255,255,0.1)" align="center" style={{ marginTop: 40 }}>
            Hprime Cinematic v1.0 • Build 42
          </HText>
        </View>
      </Animated.ScrollView>

      {/* ── Feedback Overlay ── */}
      {isFeedbackVisible && (
        <View style={StyleSheet.absoluteFill} pointerEvents="auto">
          <BlurView intensity={90} tint="dark" experimentalBlurMethod="dimezisBlurView" style={[styles.feedbackOverlay, { backgroundColor: 'transparent' }]}>
            <View style={styles.feedbackCard}>
              <HText variant="h3" bold>Feedback</HText>
              <HText variant="body" color={Colors.textSecondary} style={{ marginTop: 8, marginBottom: 24, textAlign: 'center' }}>
                Help us improve the Hprime experience
              </HText>

              <View style={styles.feedbackInput}>
                <HText variant="body" color="rgba(255,255,255,0.2)">Type your message...</HText>
              </View>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={() => {
                  setIsFeedbackVisible(false);
                  Alert.alert('Success', 'Feedback submitted.');
                }}
              >
                <HText variant="body" bold color="#fff">Submit</HText>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setIsFeedbackVisible(false)} style={{ marginTop: 16 }}>
                <HText variant="body" color={Colors.textSecondary}>Cancel</HText>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      )}

      {/* ── Name Edit Overlay ── */}
      {nameEditVisible && (
        <View style={StyleSheet.absoluteFill} pointerEvents="auto">
          <BlurView intensity={90} tint="dark" experimentalBlurMethod="dimezisBlurView" style={[styles.feedbackOverlay, { backgroundColor: 'transparent' }]}>
            <View style={styles.feedbackCard}>
              <HText variant="h3" bold>Edit Display Name</HText>
              <HText variant="body" color={Colors.textSecondary} style={{ marginTop: 8, marginBottom: 24, textAlign: 'center' }}>
                This is how other users will see you
              </HText>

              <View style={[styles.inputContainer, { marginBottom: 24 }]}>
                <TextInput
                  style={styles.input}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Enter your name"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="words"
                  maxLength={50}
                />
              </View>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSaveName}
                disabled={isSavingName}
              >
                {isSavingName ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <HText variant="body" bold color="#fff">Save</HText>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setNameEditVisible(false)} style={{ marginTop: 16 }}>
                <HText variant="body" color={Colors.textSecondary}>Cancel</HText>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      )}
    </View>
  );
}

/**
 * Group wrapper with title - Memoized for performance
 */
const SettingsGroup = memo(({ title, children, bgColor }: { title: string, children: React.ReactNode, bgColor?: string }) => (
  <View style={styles.group}>
    <HText variant="tiny" bold color={Colors.textSecondary} style={styles.groupTitle}>
      {title.toUpperCase()}
    </HText>
    <View style={[styles.groupContent, bgColor ? { backgroundColor: bgColor } : null]}>
      {children}
    </View>
  </View>
));

/**
 * Single settings row - Memoized for performance
 */
const SettingsItem = memo(({ icon, label, value, onPress }: {
  icon: React.ComponentProps<typeof Ionicons>['name'],
  label: string,
  value?: string,
  onPress: () => void
}) => (
  <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.6}>
    <View style={styles.iconWrap}>
      <Ionicons name={icon} size={20} color={Colors.textSecondary} />
    </View>
    <HText variant="body" style={{ flex: 1 }}>{label}</HText>
    {value && (
      <HText variant="tiny" color="rgba(255,255,255,0.4)" style={{ marginRight: 8 }}>{value}</HText>
    )}
    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.1)" />
  </TouchableOpacity>
));

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scroll: {
    flex: 1,
  },
  heroContainer: {
    height: HERO_HEIGHT,
    width: '100%',
    backgroundColor: '#000',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 60,
  },
  heroImageInner: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  profileHeroContent: {
    alignItems: 'center',
    zIndex: 10,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: S.lg,
    ...Shadows.l4,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  editAvatarBtn: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: '#fff',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.bg,
  },
  userName: {
    fontSize: 32,
    letterSpacing: -0.5,
    color: '#fff',
  },
  rowsContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    paddingTop: S.xl,
    paddingHorizontal: 20,
  },
  group: {
    marginBottom: S.xxl,
  },
  groupTitle: {
    marginLeft: 4,
    marginBottom: 12,
    letterSpacing: 1.5,
    fontSize: 10,
  },
  groupContent: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  iconWrap: {
    width: 32,
    marginRight: S.sm,
    alignItems: 'center',
  },
  logoutWrapper: {
    alignItems: 'center',
    marginTop: S.xl,
  },
  signOutBtn: {
    width: 160,
    height: 52,
    borderRadius: R.pill,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.l3,
  },
  feedbackOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  feedbackCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#121212',
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    ...Shadows.l4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  feedbackInput: {
    width: '100%',
    height: 140,
    backgroundColor: '#000',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  submitBtn: {
    width: '100%',
    height: 54,
    backgroundColor: Colors.red,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  inputContainer: {
    width: '100%',
    height: 56,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
  },
  input: {
    color: '#fff',
    fontSize: 16,
    paddingHorizontal: 16,
  },
});
