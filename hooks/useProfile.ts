import { useState, useEffect, useCallback, useRef } from 'react';
import { api, ApiError } from '../lib/api';
import { supabase } from '../lib/supabase';

export interface Profile {
  displayName?: string;
  avatar?: string;
  email?: string;
  bio?: string;
  preferences?: Record<string, unknown>;
}

interface OnboardingStatus {
  needsOnboarding: boolean;
  profile: {
    displayName: string | null;
    avatar: string | null;
  };
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const fetchProfile = useCallback(async () => {
    if (!mounted.current) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/v1/user/profile');
      if (res.success && mounted.current) {
        setProfile(res.data);
      } else if (mounted.current) {
        setError('Failed to load profile');
      }
    } catch (e) {
      if (mounted.current) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  const fetchOnboardingStatus = useCallback(async (): Promise<OnboardingStatus> => {
    try {
      const res = await api.get('/v1/user/profile/onboarding-status');
      if (res.success) {
        return res.data as OnboardingStatus;
      }
    } catch {
      // Fail open — assume onboarding needed to be safe
    }
    return {
      needsOnboarding: true,
      profile: { displayName: null, avatar: null },
    };
  }, []);

  const updateProfile = useCallback(async (data: Partial<Profile>): Promise<boolean> => {
    try {
      const res = await api.put('/v1/user/profile', data);
      if (res.success) {
        setProfile(prev => ({ ...prev, ...res.data }));
        // Sync with Supabase auth metadata for consistency
        await supabase.auth.updateUser({
          data: {
            display_name: data.displayName,
            avatar: data.avatar,
          },
        });
        return true;
      }
      return false;
    } catch (e) {
      console.error('Update profile error:', e);
      return false;
    }
  }, []);

  const uploadAvatar = useCallback(async (uri: string): Promise<string | null> => {
    try {
      const res = await api.uploadFile('/v1/user/me/avatar', uri, 'avatar.jpg', 'avatar');
      if (res.success) {
        const url = res.data.avatar as string;
        setProfile(prev => ({ ...prev, avatar: url }));
        await supabase.auth.updateUser({ data: { avatar: url } });
        return url;
      }
      return null;
    } catch (e) {
      console.error('Upload avatar error:', e);
      throw e instanceof ApiError ? e : new Error('Upload failed');
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    fetchProfile();
    return () => { mounted.current = false; };
  }, [fetchProfile]);

  return {
    profile,
    loading,
    error,
    refresh: fetchProfile,
    fetchOnboardingStatus,
    updateProfile,
    uploadAvatar,
  };
}
