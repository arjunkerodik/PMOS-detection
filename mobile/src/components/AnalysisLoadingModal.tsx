import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { MinTouchTarget, Radii, Spacing } from '@/constants/theme';

interface AnalysisLoadingModalProps {
  visible: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onCancel: () => void;
}

export function AnalysisLoadingModal({
  visible,
  errorMessage,
  onRetry,
  onCancel,
}: AnalysisLoadingModalProps) {
  const theme = useTheme();
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    let timer: any = null;
    if (visible && !errorMessage) {
      setSecondsElapsed(0);
      timer = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      setSecondsElapsed(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [visible, errorMessage]);

  if (!visible) return null;

  const isError = Boolean(errorMessage);

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {!isError ? (
            /* Loading / In-Progress State */
            <View style={styles.content}>
              <View style={[styles.spinnerCircle, { backgroundColor: theme.primaryLight }]}>
                <ActivityIndicator size="large" color={theme.primary} />
              </View>

              <Text style={[styles.title, { color: theme.text }]}>Analyzing Ultrasound Scan...</Text>
              
              <Text style={[styles.secondsCounter, { color: theme.primary }]}>
                {secondsElapsed}s / 60s
              </Text>

              <Text style={[styles.description, { color: theme.textSecondary }]}>
                Running CNN feature extraction and Grad-CAM saliency generation on the backend.
              </Text>

              {secondsElapsed > 10 && (
                <View style={[styles.coldStartBox, { backgroundColor: theme.surfaceSubtle }]}>
                  <Ionicons name="hourglass-outline" size={16} color={theme.textMuted} />
                  <Text style={[styles.coldStartText, { color: theme.textSecondary }]}>
                    First requests often take longer while backend models warm up in memory.
                  </Text>
                </View>
              )}

              <TouchableOpacity
                onPress={onCancel}
                style={[styles.cancelButton, { borderColor: theme.border }]}
                accessibilityRole="button"
              >
                <Text style={[styles.cancelButtonText, { color: theme.textSecondary }]}>
                  Cancel Request
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Error / Timeout State */
            <View style={styles.content}>
              <View style={[styles.iconCircle, { backgroundColor: theme.dangerBg }]}>
                <Ionicons name="alert-circle" size={36} color={theme.danger} />
              </View>

              <Text style={[styles.title, { color: theme.text }]}>
                {errorMessage?.toLowerCase().includes('ultrasound') || errorMessage?.toLowerCase().includes('portrait') || errorMessage?.toLowerCase().includes('photo') || errorMessage?.toLowerCase().includes('invalid image')
                  ? 'Invalid Scan Detected'
                  : 'Analysis Unsuccessful'}
              </Text>

              <View style={[styles.errorBox, { backgroundColor: theme.dangerBg, borderColor: theme.dangerBorder }]}>
                <Text style={[styles.errorMessage, { color: theme.danger }]}>
                  {errorMessage}
                </Text>
              </View>

              <Text style={[styles.retryHint, { color: theme.textSecondary }]}>
                {errorMessage?.toLowerCase().includes('ultrasound') || errorMessage?.toLowerCase().includes('portrait') || errorMessage?.toLowerCase().includes('photo') || errorMessage?.toLowerCase().includes('invalid image')
                  ? 'Please select a genuine ovarian B-mode ultrasound scan. Personal portraits, selfies, and natural color photos cannot be screened.'
                  : 'Please check your Wi-Fi or backend connection, then try again.'}
              </Text>

              <View style={styles.actionRow}>
                {errorMessage?.toLowerCase().includes('ultrasound') || errorMessage?.toLowerCase().includes('portrait') || errorMessage?.toLowerCase().includes('photo') || errorMessage?.toLowerCase().includes('invalid image') ? (
                  <TouchableOpacity
                    onPress={onCancel}
                    style={[styles.retryButton, { backgroundColor: theme.primary }]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="images-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.retryButtonText}>Select Another Scan</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={onRetry}
                      style={[styles.retryButton, { backgroundColor: theme.primary }]}
                      accessibilityRole="button"
                    >
                      <Ionicons name="refresh" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.retryButtonText}>Retry Analysis</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={onCancel}
                      style={[styles.secondaryButton, { borderColor: theme.border }]}
                      accessibilityRole="button"
                    >
                      <Text style={[styles.secondaryButtonText, { color: theme.textSecondary }]}>
                        Dismiss & Edit Form
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  content: {
    alignItems: 'center',
  },
  spinnerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  secondsCounter: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  coldStartBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    marginBottom: Spacing.lg,
  },
  coldStartText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  cancelButton: {
    minHeight: MinTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderRadius: Radii.md,
    width: '100%',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    width: '100%',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginVertical: Spacing.md,
  },
  errorMessage: {
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 18,
  },
  retryHint: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  actionRow: {
    width: '100%',
    gap: Spacing.sm,
  },
  retryButton: {
    flexDirection: 'row',
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
