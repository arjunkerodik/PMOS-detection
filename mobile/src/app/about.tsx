import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { MaxContentWidth, Radii, Spacing } from '@/constants/theme';

export default function AboutScreen() {
  const theme = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.centerWrapper}>
        {/* Hackathon Badge */}
        <View style={[styles.badge, { backgroundColor: theme.primaryLight }]}>
          <Ionicons name="ribbon-outline" size={16} color={theme.primary} />
          <Text style={[styles.badgeText, { color: theme.primary }]}>
            Smart India Hackathon 2026 • PS 26198
          </Text>
        </View>

        <Text style={[styles.mainTitle, { color: theme.text }]}>
          PCOSDetect Architecture
        </Text>
        <Text style={[styles.mainSubtitle, { color: theme.textSecondary }]}>
          Explainable Deep Learning for Ultrasound-Assisted Polycystic Ovary Syndrome Screening
        </Text>

        {/* Section 1: How the AI Works */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: theme.primaryLight }]}>
              <Ionicons name="hardware-chip-outline" size={20} color={theme.primary} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              1. Convolutional Neural Network (CNN)
            </Text>
          </View>

          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The system employs a Convolutional Neural Network trained on transvaginal and transabdominal B-mode ovarian ultrasound imagery.
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.primary }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Morphological Feature Extraction: </Text>
                Detects hallmark ultrasonic patterns including subcapsular follicular distribution (&quot;string of pearls&quot;), hyperdense central stroma, and ovarian enlargement.
              </Text>
            </View>

            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.primary }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Normalized Preprocessing: </Text>
                Images are standardized, contrast-normalized, and passed through feature maps to compute class probabilities.
              </Text>
            </View>
          </View>
        </View>

        {/* Section 2: Explainable AI with Grad-CAM */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: theme.accentLight }]}>
              <Ionicons name="color-filter-outline" size={20} color={theme.accent} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              2. Visual Explainability via Grad-CAM
            </Text>
          </View>

          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            To eliminate black-box AI opacity in healthcare, PCOSDetect integrates Gradient-weighted Class Activation Mapping (Grad-CAM).
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.accent }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Saliency Localization: </Text>
                Grad-CAM utilizes gradients from the final convolutional layer flowing into the target class to compute a 2D spatial importance map.
              </Text>
            </View>

            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.accent }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Clinician Verification: </Text>
                The resulting thermal color map is superimposed over the raw ultrasound, enabling sonographers and physicians to inspect exactly which pelvic regions drove the screening score.
              </Text>
            </View>
          </View>
        </View>

        {/* Section 3: Privacy & Security Architecture */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: theme.tealLight }]}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.teal} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              3. Privacy-First Health Data Handling
            </Text>
          </View>

          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Protected health information (PHI) and patient ultrasound scans must be guarded with highest rigor:
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.teal }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Zero Local Storage: </Text>
                The mobile app does not write patient ultrasound images or screening results to permanent device storage (no AsyncStorage / local database persistence).
              </Text>
            </View>

            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.teal }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Ephemeral Server Inference: </Text>
                Uploaded files are processed in isolated memory and automatically purged from server disks following prediction generation.
              </Text>
            </View>
          </View>
        </View>

        {/* Section 4: Clinical Limitations & Disclaimer */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: theme.warningBg }]}>
              <Ionicons name="warning-outline" size={20} color={theme.warning} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              4. Clinical Limitations & Ethics
            </Text>
          </View>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.warning }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Screening Aid Only: </Text>
                This software is an auxiliary clinical decision-support tool. It is not an autonomous diagnostic instrument and does not replace certified medical professionals.
              </Text>
            </View>

            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.warning }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Ultrasonic Image Quality: </Text>
                Probe frequency, acoustic shadowing, bowel gas artifacts, operator skill, and patient body habitus directly impact scan resolution and neural network predictions.
              </Text>
            </View>

            <View style={styles.bulletItem}>
              <View style={[styles.bulletDot, { backgroundColor: theme.warning }]} />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Multi-Criteria Correlation: </Text>
                Formal diagnosis of PCOS requires holistic evaluation under international clinical guidelines (such as the Rotterdam 2003 criteria), correlating ultrasound findings with menstrual history and endocrine biochemical panels.
              </Text>
            </View>
          </View>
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mainSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.sm,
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
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  bulletList: {
    gap: Spacing.md,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
});
