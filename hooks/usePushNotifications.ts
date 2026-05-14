import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function usePushNotifications() {
  useEffect(() => {
    async function registerForPushNotificationsAsync() {
      if (Platform.OS === 'web') return;
      
      if (!Device.isDevice || Constants.appOwnership === 'expo') {
        console.log('[Push] Push Notifications are not supported in Expo Go or simulators');
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return;
      }

      const token = (await Notifications.getDevicePushTokenAsync()).data;
      console.log('[Push] Token:', token);

      try {
        await api.post('/v1/user/device-token', {
          fcmToken: token,
          platform: Platform.OS,
        });
        console.log('[Push] Registered successfully');
      } catch (error) {
        console.error('[Push] Registration error:', error);
      }
    }

    registerForPushNotificationsAsync();
  }, []);
}
