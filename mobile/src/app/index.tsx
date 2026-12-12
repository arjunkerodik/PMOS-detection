import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import { getApiBaseUrl, isApiConfigured } from '@/config/env';
import { checkBackendHealth } from '@/services/api';
import { DemoModeBanner } from '@/components/DemoModeBanner';
import { MaxContentWidth, MinTouchTarget, Radii, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const theme = useTheme();
  const { user, isAuthLoading, notifications, logoutUser, sendUserNotification } = useScreening();
  const [healthStatus, setHealthStatus] = useState<{
    checking: boolean;
    online: boolean;
    demoMode: boolean;
    error?: string;
  }>({
    checking: true,
    online: false,
    demoMode: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  const testConnection = useCallback(async () => {
    setHealthStatus((prev) => ({ ...prev, checking: true }));
    const result = await checkBackendHealth();
    setHealthStatus({
      checking: false,
      online: result.ok,
      demoMode: Boolean(result.demo_mode),
      error: result.error,
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      testConnection();
    }, [testConnection])
  );

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace('/login' as any);
    }
  }, [isAuthLoading, user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await testConnection();
    setRefreshing(false);
  };

  if (isAuthLoading || !user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const configuredUrl = getApiBaseUrl();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.centerWrapper}>
        {/* Signed-In User Profile & Alert Bar */}
        <View style={[styles.userBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.userBarLeft}>
            <View style={[styles.userAvatar, { backgroundColor: theme.primaryLight }]}>
              <Ionicons name="person" size={16} color={theme.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.userNameText, { color: theme.text }]} numberOfLines={1}>
                Hi, {user.name}
              </Text>
              <Text style={[styles.userPhoneText, { color: theme.textSecondary }]} numberOfLines={1}>
                Alerts active: {user.phone}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={async () => {
              await logoutUser();
              router.replace('/login' as any);
            }}
            style={[styles.logoutBtn, { borderColor: theme.border }]}
            accessibilityRole="button"
            accessibilityLabel="Switch user"
          >
            <Ionicons name="log-out-outline" size={15} color={theme.textSecondary} />
            <Text style={[styles.logoutText, { color: theme.textSecondary }]}>Switch</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Branding Section */}
        <View style={styles.heroSection}>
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

          <Text style={[styles.appName, { color: theme.text }]}>PCOSDetect</Text>
          <Text style={[styles.appTagline, { color: theme.textSecondary }]}>
            AI-powered ultrasound screening and clinical decision support for Polycystic Ovary Syndrome.
          </Text>
        </View>

        {/* Demo Mode Notice Banner if active */}
        {healthStatus.demoMode && (
          <DemoModeBanner style={{ marginBottom: Spacing.md }} />
        )}

        {/* Backend Connectivity Status Card */}
        <View
          style={[
            styles.statusCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.statusHeaderRow}>
            <View style={styles.statusLabelRow}>
              <View
                style={[
                  styles.statusIndicatorDot,
                  {
                    backgroundColor: healthStatus.checking
                      ? theme.warning
                      : healthStatus.online
                      ? theme.success
                      : theme.danger,
                  },
                ]}
              />
              <Text style={[styles.statusTitle, { color: theme.text }]}>
                Backend Service:{' '}
                {healthStatus.checking
                  ? 'Connecting...'
                  : healthStatus.online
                  ? 'Connected'
                  : 'Offline / Unreachable'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={testConnection}
              disabled={healthStatus.checking}
              style={[styles.pingButton, { borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel="Retry backend ping"
            >
              {healthStatus.checking ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Ionicons name="refresh" size={14} color={theme.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.urlText, { color: theme.textMuted }]} numberOfLines={1}>
            Endpoint: {configuredUrl || 'Not configured (check .env)'}
          </Text>

          {!healthStatus.checking && !healthStatus.online && (
            <View style={[styles.warningBox, { backgroundColor: theme.dangerBg, borderColor: theme.dangerBorder }]}>
              <Ionicons name="alert-circle-outline" size={16} color={theme.danger} style={{ marginTop: 2 }} />
              <Text style={[styles.warningText, { color: theme.danger }]}>
                {healthStatus.error || 'Ensure phone & laptop are on the same Wi-Fi with matching EXPO_PUBLIC_API_URL.'}
              </Text>
            </View>
          )}
        </View>

        {/* Primary Action Button */}
        <TouchableOpacity
          onPress={() => router.push('/screening')}
          style={styles.primaryButtonTouchable}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Start PCOS Screening"
        >
          <LinearGradient
            colors={['#8B5CF6', '#EC4899']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.primaryButtonGradient}
          >
            <Ionicons name="scan" size={22} color="#FFFFFF" style={{ marginRight: 10 }} />
            <Text style={styles.primaryButtonText}>Start Screening</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </LinearGradient>
        </TouchableOpacity>

        {/* Secondary Action: Period Tracker */}
        <TouchableOpacity
          onPress={() => router.push('/tracker' as any)}
          style={[styles.secondaryButton, { backgroundColor: '#FFF0F6', borderColor: '#F9A8D4', marginBottom: Spacing.sm }]}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Open Period Tracker"
        >
          <Ionicons name="calendar-outline" size={18} color="#DB2777" style={{ marginRight: 8 }} />
          <Text style={[styles.secondaryButtonText, { color: '#9D174D' }]}>
            Period Tracker • Cycle Insights
          </Text>
        </TouchableOpacity>

        {/* Secondary Action 2: Ask Sakhi Chatbot */}
        <TouchableOpacity
          onPress={() => router.push('/sakhi' as any)}
          style={[styles.secondaryButton, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: Spacing.sm }]}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.accent} style={{ marginRight: 8 }} />
          <Text style={[styles.secondaryButtonText, { color: theme.text }]}>
            Chat with Sakhi • PCOS Companion
          </Text>
        </TouchableOpacity>

        {/* Secondary Action 3: About AI & Project */}
        <TouchableOpacity
          onPress={() => router.push('/about')}
          style={[styles.secondaryButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Ionicons name="sparkles-outline" size={18} color={theme.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.secondaryButtonText, { color: theme.text }]}>
            How AI & Grad-CAM Work
          </Text>
        </TouchableOpacity>

        {/* Clinical Value Props Grid */}
        <View style={styles.featuresGrid}>
          <View style={[styles.featureCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.featureIconBox, { backgroundColor: theme.primaryLight }]}>
              <Ionicons name="images-outline" size={20} color={theme.primary} />
            </View>
            <Text style={[styles.featureCardTitle, { color: theme.text }]}>Ultrasound CNN</Text>
            <Text style={[styles.featureCardDesc, { color: theme.textSecondary }]}>
              Analyzes follicle distribution and ovarian stromal density from pelvic scans.
            </Text>
          </View>

          <View style={[styles.featureCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.featureIconBox, { backgroundColor: theme.accentLight }]}>
              <Ionicons name="eye-outline" size={20} color={theme.accent} />
            </View>
            <Text style={[styles.featureCardTitle, { color: theme.text }]}>Grad-CAM Overlay</Text>
            <Text style={[styles.featureCardDesc, { color: theme.textSecondary }]}>
              Visual activation heatmaps illustrate anatomical areas influencing predictions.
            </Text>
          </View>

          <View style={[styles.featureCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.featureIconBox, { backgroundColor: theme.tealLight }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={theme.teal} />
            </View>
            <Text style={[styles.featureCardTitle, { color: theme.text }]}>Zero Persistence</Text>
            <Text style={[styles.featureCardDesc, { color: theme.textSecondary }]}>
              Ultrasound scans and patient data are kept strictly in RAM and cleared after the session.
            </Text>
          </View>
        </View>

        {/* Personal Notifications Card */}
        <View style={[styles.notifCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.notifHeader}>
            <View style={styles.notifTitleRow}>
              <Ionicons name="notifications" size={18} color={theme.primary} />
              <Text style={[styles.notifTitle, { color: theme.text }]}>
                Notifications for {user.name}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                sendUserNotification(
                  'general',
                  'PCOSDetect Reminder',
                  `Hi ${user.name}, remember to log your period dates and stay hydrated today!`
                )
              }
              style={[styles.testNotifBtn, { backgroundColor: theme.primaryLight }]}
            >
              <Text style={[styles.testNotifText, { color: theme.primary }]}>Send Alert</Text>
            </TouchableOpacity>
          </View>
          {notifications.length === 0 ? (
            <Text style={[styles.notifEmpty, { color: theme.textSecondary }]}>
              No alerts yet. Log a period date or run a scan to receive personalized notifications on {user.phone}.
            </Text>
          ) : (
            notifications.slice(0, 3).map((n) => (
              <View key={n.id} style={[styles.notifItem, { borderTopColor: theme.border }]}>
                <Text style={[styles.notifItemTitle, { color: theme.text }]}>{n.title}</Text>
                <Text style={[styles.notifItemBody, { color: theme.textSecondary }]}>{n.message}</Text>
                <Text style={[styles.notifItemMeta, { color: theme.textMuted }]}>
                  To {n.phone} • {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {n.deliveredViaBackend ? ' • Dispatched' : ''}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Mandatory Non-Diagnostic Disclaimer Note */}
        <View style={styles.disclaimerContainer}>
          <Ionicons name="shield-outline" size={15} color={theme.textMuted} style={{ marginTop: 2 }} />
          <Text style={[styles.disclaimerText, { color: theme.textSecondary }]}>
            Screening aid, not a diagnosis. Intended to support clinical workflow under medical supervision.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    width: '100%',
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    padding: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  logoGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginBottom: 6,
  },
  appTagline: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
    maxWidth: 460,
  },
  statusCard: {
    width: '100%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusIndicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  pingButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  urlText: {
    fontSize: 12,
    marginTop: 2,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  warningText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  primaryButtonTouchable: {
    width: '100%',
    minHeight: MinTouchTarget,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonGradient: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  secondaryButton: {
    width: '100%',
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  featuresGrid: {
    width: '100%',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  featureCard: {
    width: '100%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },
  featureIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  featureCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureCardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.xs,
  },
  disclaimerText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  userBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  userBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  userAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userNameText: {
    fontSize: 14,
    fontWeight: '700',
  },
  userPhoneText: {
    fontSize: 11,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notifCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  testNotifBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  testNotifText: {
    fontSize: 11,
    fontWeight: '700',
  },
  notifEmpty: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  notifItem: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginTop: Spacing.sm,
  },
  notifItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  notifItemBody: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  notifItemMeta: {
    fontSize: 10,
    marginTop: 4,
  },
});
