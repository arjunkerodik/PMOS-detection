import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import { DemoModeBanner } from '@/components/DemoModeBanner';
import { ProbabilityBars } from '@/components/ProbabilityBars';
import { ScanViewer } from '@/components/ScanViewer';
import { MaxContentWidth, MinTouchTarget, Radii, Spacing } from '@/constants/theme';

export default function ResultScreen() {
  const theme = useTheme();
  const { result, imageUri, patientData, clearSession } = useScreening();

  // If session is empty (e.g. reload), provide graceful redirect
  if (!result) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="document-text-outline" size={48} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.text }]}>No Active Screening</Text>
        <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
          Please run an ultrasound screening analysis to view results.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace('/screening')}
          style={[styles.startNewButton, { backgroundColor: theme.primary }]}
          accessibilityRole="button"
        >
          <Text style={styles.startNewButtonText}>Go to Screening</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isPcosDetected = result.prediction.toLowerCase().includes('pcos detected');
  const clinical = result.clinical_data || patientData || { age: 'N/A', weight: 'N/A', symptoms: 'None' };

  const handleAnalyzeAnother = () => {
    // Clear scans and results from RAM
    clearSession();
    router.replace('/screening');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.centerWrapper}>
        {/* Prominent Demo Mode Banner */}
        {result.demo_mode && (
          <DemoModeBanner style={{ marginBottom: Spacing.sm }} />
        )}

        {/* Primary Classification Badge */}
        <View
          style={[
            styles.badgeCard,
            {
              backgroundColor: isPcosDetected ? theme.dangerBg : theme.successBg,
              borderColor: isPcosDetected ? theme.dangerBorder : theme.successBorder,
            },
          ]}
        >
          <View style={styles.badgeTopRow}>
            <View
              style={[
                styles.badgeIconCircle,
                { backgroundColor: isPcosDetected ? theme.danger : theme.success },
              ]}
            >
              <Ionicons
                name={isPcosDetected ? 'alert-circle' : 'checkmark-circle'}
                size={32}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.badgeTextColumn}>
              <Text
                style={[
                  styles.badgeClassification,
                  { color: isPcosDetected ? theme.danger : theme.success },
                ]}
              >
                {result.prediction}
              </Text>
              <Text
                style={[
                  styles.confidenceLabel,
                  { color: isPcosDetected ? theme.danger : theme.success },
                ]}
              >
                {result.confidence.toFixed(1)}% Model Confidence
              </Text>
            </View>
          </View>

          <View style={styles.badgeDivider} />

          <Text style={[styles.badgeHelper, { color: theme.textSecondary }]}>
            {isPcosDetected
              ? 'CNN features indicate morphology aligned with polycystic ovarian patterns.'
              : 'CNN features indicate standard ovarian morphology without dominant follicular rings.'}
          </Text>
        </View>

        {/* Probability Bars (PCOS vs Normal) */}
        <ProbabilityBars
          pcosProb={result.probabilities?.pcos ?? (isPcosDetected ? result.confidence : 100 - result.confidence)}
          normalProb={result.probabilities?.normal ?? (isPcosDetected ? 100 - result.confidence : result.confidence)}
        />

        {/* Ultrasound Scan & Grad-CAM Heatmap Viewer */}
        <ScanViewer
          originalImageUri={imageUri}
          heatmapUrl={result.heatmap_url}
        />

        {/* Patient Clinical Profile Summary */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="clipboard-outline" size={18} color={theme.teal} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Patient Summary</Text>
          </View>

          <View style={styles.summaryGrid}>
            <View style={[styles.summaryTile, { backgroundColor: theme.surfaceSubtle }]}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Age</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>{clinical.age} yrs</Text>
            </View>

            <View style={[styles.summaryTile, { backgroundColor: theme.surfaceSubtle }]}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Weight</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>{clinical.weight} kg</Text>
            </View>

            <View style={[styles.summaryTileFull, { backgroundColor: theme.surfaceSubtle }]}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Reported Symptoms</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>{clinical.symptoms || 'None'}</Text>
            </View>
          </View>
        </View>

        {/* Medical Recommendations & Disclaimer Card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="medkit-outline" size={18} color={theme.accent} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Clinical Recommendations</Text>
          </View>

          <View style={styles.recommendationList}>
            <View style={styles.recommendationItem}>
              <Ionicons name="checkmark-circle-outline" size={18} color={theme.primary} style={{ marginTop: 2 }} />
              <Text style={[styles.recommendationText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Physician Consultation: </Text>
                Consult a qualified gynecologist or endocrinologist for clinical confirmation, pelvic examination, and hormonal profile testing (LH/FSH ratio, testosterone, and AMH).
              </Text>
            </View>

            <View style={styles.recommendationItem}>
              <Ionicons name="checkmark-circle-outline" size={18} color={theme.primary} style={{ marginTop: 2 }} />
              <Text style={[styles.recommendationText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Rotterdam Criteria: </Text>
                Clinical diagnosis of PCOS requires correlation across multiple diagnostic criteria (anovulation, biochemical hyperandrogenism, and ultrasound morphology).
              </Text>
            </View>

            <View style={styles.recommendationItem}>
              <Ionicons name="checkmark-circle-outline" size={18} color={theme.primary} style={{ marginTop: 2 }} />
              <Text style={[styles.recommendationText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Lifestyle & Nutrition: </Text>
                Discuss balanced low-glycemic dietary planning, regular exercise, stress management, and sleep consistency with your medical provider.
              </Text>
            </View>
          </View>

          {/* Official Disclaimer Box */}
          <View style={[styles.disclaimerBox, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
            <Ionicons name="shield-outline" size={16} color={theme.textMuted} style={{ marginTop: 1 }} />
            <Text style={[styles.disclaimerText, { color: theme.textSecondary }]}>
              {result.disclaimer || 'Screening aid only - not a medical diagnosis. Please consult a qualified doctor.'}
            </Text>
          </View>
        </View>

        {/* Primary Action: Analyze Another Image */}
        <TouchableOpacity
          onPress={handleAnalyzeAnother}
          style={styles.anotherButton}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Analyze another ultrasound image"
        >
          <LinearGradient
            colors={['#8B5CF6', '#EC4899']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.anotherButtonGradient}
          >
            <Ionicons name="refresh" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.anotherButtonText}>Analyze Another Image</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Secondary Action: Discuss with Sakhi */}
        <TouchableOpacity
          onPress={() => router.push('/sakhi' as any)}
          style={[styles.homeButton, { borderColor: theme.border, marginBottom: 2 }]}
          accessibilityRole="button"
          accessibilityLabel="Discuss results with Sakhi"
        >
          <Ionicons name="chatbubble-ellipses-outline" size={17} color={theme.accent} style={{ marginRight: 6 }} />
          <Text style={[styles.homeButtonText, { color: theme.text }]}>Discuss Results with Sakhi</Text>
        </TouchableOpacity>

        {/* Return to Home Secondary Button */}
        <TouchableOpacity
          onPress={() => {
            clearSession();
            router.replace('/');
          }}
          style={[styles.homeButton, { borderColor: theme.border }]}
          accessibilityRole="button"
        >
          <Ionicons name="home-outline" size={16} color={theme.textSecondary} style={{ marginRight: 6 }} />
          <Text style={[styles.homeButtonText, { color: theme.textSecondary }]}>Back to Home</Text>
        </TouchableOpacity>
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 300,
  },
  startNewButton: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  startNewButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  badgeCard: {
    width: '100%',
    borderRadius: Radii.xl,
    borderWidth: 2,
    padding: Spacing.lg,
  },
  badgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  badgeIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeTextColumn: {
    flex: 1,
  },
  badgeClassification: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  confidenceLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  badgeDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginVertical: Spacing.md,
  },
  badgeHelper: {
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    width: '100%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  summaryTile: {
    flex: 1,
    minWidth: 120,
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  summaryTileFull: {
    width: '100%',
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  recommendationList: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  recommendationText: {
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  disclaimerText: {
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
    fontStyle: 'italic',
  },
  anotherButton: {
    width: '100%',
    minHeight: MinTouchTarget,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    marginTop: Spacing.sm,
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  anotherButtonGradient: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  anotherButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  homeButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: MinTouchTarget,
    borderWidth: 1,
    borderRadius: Radii.lg,
    width: '100%',
  },
  homeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
