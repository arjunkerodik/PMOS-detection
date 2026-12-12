import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TouchableOpacity, Platform, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
import { ScreeningProvider } from '@/context/ScreeningContext';
import { Colors } from '@/constants/theme';

// Prevent splash screen from auto-hiding before resources are ready
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Always light theme as per user preference
  const theme = Colors.light;

  useEffect(() => {
    // Hide splash screen smoothly
    const hideSplash = async () => {
      try {
        await SplashScreen.hideAsync();
      } catch {
        // Splash already hidden
      }
    };
    hideSplash();
  }, []);

  return (
    <ScreeningProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.surface,
          },
          headerTintColor: theme.text,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 18,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: theme.background,
          },
          animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default',
        }}
      >
        <Stack.Screen
          name="login"
          options={{
            title: 'Sign In',
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="index"
          options={{
            title: 'PCOSDetect',
            headerRight: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => router.push('/sakhi' as any)}
                  style={{ padding: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel="Chat with Sakhi"
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={23} color={theme.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push('/about')}
                  style={{ padding: 6, marginRight: -4 }}
                  accessibilityRole="button"
                  accessibilityLabel="About AI and Project Info"
                >
                  <Ionicons name="information-circle-outline" size={23} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            ),
          }}
        />

        <Stack.Screen
          name="screening"
          options={{
            title: 'Ultrasound Screening',
            headerBackTitle: 'Home',
          }}
        />

        <Stack.Screen
          name="result"
          options={{
            title: 'Screening Results',
            headerBackTitle: 'Back',
            headerRight: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => router.push('/sakhi' as any)}
                  style={{ padding: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel="Ask Sakhi about results"
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={23} color={theme.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push('/about')}
                  style={{ padding: 6, marginRight: -4 }}
                  accessibilityRole="button"
                  accessibilityLabel="About Model & Explainability"
                >
                  <Ionicons name="help-circle-outline" size={23} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            ),
          }}
        />

        <Stack.Screen
          name="sakhi"
          options={{
            title: 'Sakhi • PCOS Companion',
            headerBackTitle: 'Back',
          }}
        />

        <Stack.Screen
          name="tracker"
          options={{
            title: 'Period Tracker',
            headerBackTitle: 'Back',
            headerRight: () => (
              <TouchableOpacity
                onPress={() => router.push('/sakhi' as any)}
                style={{ padding: 6, marginRight: -4 }}
                accessibilityRole="button"
                accessibilityLabel="Ask Sakhi about cycle"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={23} color={theme.primary} />
              </TouchableOpacity>
            ),
          }}
        />

        <Stack.Screen
          name="about"
          options={{
            title: 'About PCOS AI',
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
    </ScreeningProvider>
  );
}
