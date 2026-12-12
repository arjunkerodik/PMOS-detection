import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { Radii, Spacing } from '@/constants/theme';

interface DemoModeBannerProps {
  style?: object;
  compact?: boolean;
}

export function DemoModeBanner({ style, compact = false }: DemoModeBannerProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.warningBg,
          borderColor: theme.warningBorder,
        },
        compact && styles.bannerCompact,
        style,
      ]}
      accessibilityRole="alert"
    >
      <Ionicons name="warning" size={compact ? 18 : 22} color={theme.warning} style={styles.icon} />
      <View style={styles.textContainer}>
        <Text
          style={[
            styles.title,
            { color: theme.warningText },
            compact && styles.titleCompact,
          ]}
        >
          DEMO MODE - results are random and not real
        </Text>
        {!compact && (
          <Text style={[styles.subtitle, { color: theme.warningText }]}>
            The server is currently running in simulation mode (ALLOW_DEMO=1). Synthetic labels are generated for UI testing.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginVertical: Spacing.sm,
  },
  bannerCompact: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  icon: {
    marginRight: Spacing.md,
    marginTop: 1,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  titleCompact: {
    fontSize: 12,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
    opacity: 0.9,
  },
});
