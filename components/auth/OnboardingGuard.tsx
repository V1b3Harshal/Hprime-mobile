import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { HText } from '../base/HText';
import { Logo } from '../Logo';
import { useProfile } from '../../hooks/useProfile';
import { Colors } from '../../constants/Theme';
import * as ImagePicker from 'expo-image-picker';

/**
 * OnboardingGuard — Full-screen modal that appears after the homepage loads.
 *
 * REQUIRED DEPENDENCY:
 *   npx expo install expo-image-picker
 *
 * Behaviour:
 *   1. Waits 3.5s after mount, then pings /v1/user/profile/onboarding-status
 *   2. If needsOnboarding === true, fades in this overlay
 *   3. User must set display name + avatar before they can proceed
 *   4. Existing name/avatar is respected (only missing fields are required)
 *   5. Back button is blocked until completed
 */
export default function OnboardingGuard() {
  const { fetchOnboardingStatus, updateProfile, uploadAvatar } = useProfile();

  const [checked, setChecked] = useState(false);
  const [visible, setVisible] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [existingAvatar, setExistingAvatar] = useState<string | null>(null);
  const [pickedImageUri, setPickedImageUri] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameFocused, setNameFocused] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // ── 1. Check onboarding status after homepage has settled ──
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const status = await fetchOnboardingStatus();
        if (status.needsOnboarding) {
          setExistingAvatar(status.profile.avatar);
          if (status.profile.displayName && status.profile.displayName.toLowerCase() !== 'user') {
            setDisplayName(status.profile.displayName);
          }
          setVisible(true);
          // Entrance animation
          Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
          ]).start();
        }
      } finally {
        setChecked(true);
      }
    }, 3500);

    return () => clearTimeout(timer);
  }, [fetchOnboardingStatus, fadeAnim, scaleAnim]);

  // ── 2. Block hardware back button while modal is open ──
  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [visible]);

  // ── 3. Pick image from library ──
  const handlePickImage = useCallback(async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to your photo library to select a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPickedImageUri(result.assets[0].uri);
        setError(null);
      }
    } catch (e) {
      console.error('Image picker error:', e);
      setError('Failed to open photo library');
    }
  }, []);

  // ── 4. Complete onboarding ──
  const handleComplete = useCallback(async () => {
    setError(null);

    const trimmedName = displayName.trim();
    const hasExistingAvatar = !!existingAvatar && existingAvatar.length > 0;
    const hasPickedImage = !!pickedImageUri;

    // Require real name
    if (trimmedName.length < 2) {
      setError('Please enter a display name (at least 2 characters)');
      return;
    }

    // Require avatar if none exists
    if (!hasExistingAvatar && !hasPickedImage) {
      setError('Please upload a profile picture to continue');
      return;
    }

    setIsSaving(true);

    try {
      // Upload avatar if new image picked
      let finalAvatarUrl = existingAvatar || '';
      if (hasPickedImage) {
        setIsUploadingAvatar(true);
        const uploaded = await uploadAvatar(pickedImageUri);
        setIsUploadingAvatar(false);
        if (!uploaded) {
          setError('Avatar upload failed. Please try again.');
          return;
        }
        finalAvatarUrl = uploaded;
      }

      // Update name
      const ok = await updateProfile({ displayName: trimmedName });
      if (!ok) {
        setError('Failed to save your name. Please try again.');
        return;
      }

      // Dismiss modal
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 0.95, duration: 300, useNativeDriver: true }),
      ]).start(() => setVisible(false));
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setIsSaving(false);
      setIsUploadingAvatar(false);
    }
  }, [displayName, existingAvatar, pickedImageUri, uploadAvatar, updateProfile, fadeAnim, scaleAnim]);

  if (!visible) return null;

  const showAvatarPreview = pickedImageUri || existingAvatar;
  const hasExistingAvatar = !!existingAvatar && existingAvatar.length > 0;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[StyleSheet.absoluteFill, styles.overlay, { opacity: fadeAnim }]}
    >
      <LinearGradient colors={['#000', '#0a0a0a', '#141414']} style={StyleSheet.absoluteFill} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <Logo width={140} height={36} />
          </View>

          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <HText variant="h1" bold style={styles.title}>
              Complete Your Profile
            </HText>
            <HText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
              Upload a profile picture and set your name to get started
            </HText>

            {/* Error banner */}
            {error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={Colors.error} style={{ marginRight: 8 }} />
                <HText variant="body" color={Colors.error} style={{ flex: 1, fontSize: 13 }}>
                  {error}
                </HText>
              </View>
            )}

            {/* Avatar picker */}
            <View style={styles.avatarSection}>
              <View style={[styles.avatarCircle, error && !showAvatarPreview ? styles.avatarError : null]}>
                {showAvatarPreview ? (
                  <Animated.Image
                    source={{ uri: pickedImageUri || existingAvatar || undefined }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="person" size={40} color="rgba(255,255,255,0.2)" />
                )}

                {/* Uploading overlay */}
                {isUploadingAvatar && (
                  <View style={styles.avatarOverlay}>
                    <ActivityIndicator color="#fff" size="small" />
                  </View>
                )}
              </View>

              <TouchableOpacity style={styles.cameraBtn} onPress={handlePickImage} activeOpacity={0.8}>
                <Ionicons name="camera" size={18} color="#000" />
              </TouchableOpacity>
            </View>

            {!hasExistingAvatar && !pickedImageUri && (
              <HText variant="tiny" color="rgba(255,255,255,0.3)" align="center" style={{ marginTop: 8 }}>
                PROFILE PICTURE REQUIRED
              </HText>
            )}

            {/* Name input */}
            <HText variant="bodyBold" bold style={styles.inputLabel}>
              Display Name
            </HText>
            <View style={[styles.inputContainer, nameFocused && styles.inputFocused]}>
              <TextInput
                style={styles.input}
                placeholder="e.g. John Doe"
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={displayName}
                onChangeText={setDisplayName}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                autoCapitalize="words"
                maxLength={50}
              />
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, (isSaving || isUploadingAvatar) && { opacity: 0.7 }]}
              onPress={handleComplete}
              disabled={isSaving || isUploadingAvatar}
              activeOpacity={0.85}
            >
              {isSaving || isUploadingAvatar ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 18 }}>
                  Start Watching
                </HText>
              )}
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
    zIndex: 9999,
    elevation: 9999,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(229,9,20,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(229,9,20,0.25)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
  },
  avatarSection: {
    alignItems: 'center',
    alignSelf: 'center',
    position: 'relative',
    marginBottom: 8,
  },
  avatarCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarError: {
    borderColor: 'rgba(229,9,20,0.4)',
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraBtn: {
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
    borderColor: '#000',
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 10,
    marginTop: 24,
  },
  inputContainer: {
    height: 56,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
  },
  inputFocused: {
    borderColor: '#fff',
    borderWidth: 2,
  },
  input: {
    color: '#fff',
    fontSize: 16,
    paddingHorizontal: 16,
  },
  submitBtn: {
    height: 48,
    backgroundColor: Colors.red,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
  },
});
