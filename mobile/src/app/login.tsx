import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import { MaxContentWidth, MinTouchTarget, Radii, Spacing } from '@/constants/theme';

export default function LoginScreen() {
  const theme = useTheme();
  const { loginUser } = useScreening();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cleanedPhone = phone.replace(/[^\d+]/g, '');
  const digitsOnly = phone.replace(/\D/g, '');

  const handleLogin = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      setError('Please enter a valid 10-digit phone number for notifications.');
      return;
    }

    setError(null);
    setSubmitting(true);

    // Request browser notification permission if on web
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
      } catch {
        // Ignore if blocked
      }
    }

    try {
      await loginUser(trimmedName, cleanedPhone || digitsOnly);
      router.replace('/');
    } catch (err: any) {
      setError(err?.message || 'Could not sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {/* Hero Icon & Title */}
          <View style={styles.hero}>
            <View style={[styles.logoCircle, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <LinearGradient
                colors={['#8B5CF6', '#EC4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoGradient}
              >
                <Ionicons name="pulse" size={38} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text style={[styles.title, { color: theme.text }]}>Welcome to PCOSDetect</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Sign in with your name and phone number to personalize your screening reports, period tracker alerts, and Sakhi companion.
            </Text>
          </View>

          {/* Login Form Card */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.text }]}>Full Name</Text>
            <View style={[styles.inputRow, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
              <Ionicons name="person-outline" size={18} color={theme.primary} />
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (error) setError(null);
                }}
                placeholder="Enter your name (e.g. Ananya Sharma)"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text }]}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>

            <Text style={[styles.label, { color: theme.text, marginTop: Spacing.md }]}>
              Phone Number (for Alerts & Reminders)
            </Text>
            <View style={[styles.inputRow, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
              <Ionicons name="call-outline" size={18} color={theme.primary} />
              <TextInput
                value={phone}
                onChangeText={(t) => {
                  setPhone(t);
                  if (error) setError(null);
                }}
                placeholder="e.g. +91 9876543210"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text }]}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
            </View>

            {error && (
              <View style={[styles.errorBox, { backgroundColor: theme.dangerBg, borderColor: theme.dangerBorder }]}>
                <Ionicons name="alert-circle" size={16} color={theme.danger} />
                <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text>
              </View>
            )}

            <View style={[styles.notifInfoBox, { backgroundColor: theme.primaryLight }]}>
              <Ionicons name="notifications-outline" size={16} color={theme.primary} />
              <Text style={[styles.notifInfoText, { color: theme.primary }]}>
                We use your name & phone number to send period prediction reminders, irregular cycle alerts, and screening report notifications.
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleLogin}
              disabled={submitting}
              style={styles.submitBtn}
              accessibilityRole="button"
              accessibilityLabel="Continue to PCOSDetect"
            >
              <LinearGradient
                colors={['#8B5CF6', '#EC4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitGradient}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.submitText}>Continue & Enable Alerts</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    padding: 5,
    borderWidth: 1,
    marginBottom: Spacing.md,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 5,
  },
  logoGradient: {
    flex: 1,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 340,
  },
  card: {
    width: '100%',
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: MinTouchTarget,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  notifInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginTop: Spacing.lg,
  },
  notifInfoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  submitBtn: {
    marginTop: Spacing.lg,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    minHeight: MinTouchTarget,
  },
  submitGradient: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
