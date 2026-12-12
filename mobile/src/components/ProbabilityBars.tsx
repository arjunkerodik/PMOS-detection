import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/hooks/use-theme';
import { Radii, Spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface ProbabilityBarsProps {
  pcosProb: number; // e.g. 84.5
  normalProb: number; // e.g. 15.5
}

export function ProbabilityBars({ pcosProb, normalProb }: ProbabilityBarsProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  // Safe bounded percentage
  const safePcos = Math.max(0, Math.min(100, pcosProb));
  const safeNormal = Math.max(0, Math.min(100, normalProb));

  // Dynamic bar width inside container
  const trackWidth = Math.min(width - 64, 480);
  const barHeight = 22;

  const pcosWidth = Math.max(8, (safePcos / 100) * trackWidth);
  const normalWidth = Math.max(8, (safeNormal / 100) * trackWidth);

  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>
        Model Probability Breakdown
      </Text>
      <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
        Calculated class likelihood from CNN ultrasound feature map
      </Text>

      {/* PCOS Bar */}
      <View style={styles.barSection}>
        <View style={styles.labelRow}>
          <View style={styles.titleWithIcon}>
            <View style={[styles.dotIndicator, { backgroundColor: theme.danger }]} />
            <Text style={[styles.classLabel, { color: theme.text }]}>PCOS Likelihood</Text>
          </View>
          <Text style={[styles.percentageLabel, { color: theme.danger }]}>
            {safePcos.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.svgTrack}>
          <Svg width={trackWidth} height={barHeight}>
            <Defs>
              <LinearGradient id="pcosGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#F43F5E" stopOpacity="0.85" />
                <Stop offset="1" stopColor="#BE123C" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            {/* Background Track */}
            <Rect
              x="0"
              y="0"
              width={trackWidth}
              height={barHeight}
              rx={barHeight / 2}
              fill={theme.surfaceSubtle}
            />
            {/* Fill Bar */}
            <Rect
              x="0"
              y="0"
              width={pcosWidth}
              height={barHeight}
              rx={barHeight / 2}
              fill="url(#pcosGrad)"
            />
          </Svg>
        </View>
      </View>

      {/* Normal Bar */}
      <View style={styles.barSection}>
        <View style={styles.labelRow}>
          <View style={styles.titleWithIcon}>
            <View style={[styles.dotIndicator, { backgroundColor: theme.success }]} />
            <Text style={[styles.classLabel, { color: theme.text }]}>Normal / Healthy</Text>
          </View>
          <Text style={[styles.percentageLabel, { color: theme.success }]}>
            {safeNormal.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.svgTrack}>
          <Svg width={trackWidth} height={barHeight}>
            <Defs>
              <LinearGradient id="normalGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#34D399" stopOpacity="0.85" />
                <Stop offset="1" stopColor="#059669" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            {/* Background Track */}
            <Rect
              x="0"
              y="0"
              width={trackWidth}
              height={barHeight}
              rx={barHeight / 2}
              fill={theme.surfaceSubtle}
            />
            {/* Fill Bar */}
            <Rect
              x="0"
              y="0"
              width={normalWidth}
              height={barHeight}
              rx={barHeight / 2}
              fill="url(#normalGrad)"
            />
          </Svg>
        </View>
      </View>

      <View style={styles.footerNote}>
        <Ionicons name="information-circle-outline" size={14} color={theme.textMuted} />
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          Probabilities sum to 100% across the binary classification softmax output.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginVertical: Spacing.md,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    marginBottom: Spacing.md,
  },
  barSection: {
    marginBottom: Spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dotIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  classLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  percentageLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  svgTrack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.xs,
  },
  footerText: {
    fontSize: 11,
    flex: 1,
  },
});
