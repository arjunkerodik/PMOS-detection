import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { MinTouchTarget, Radii, Spacing } from '@/constants/theme';

interface ScanViewerProps {
  originalImageUri: string | null;
  heatmapUrl: string | null;
}

type ViewMode = 'original' | 'heatmap' | 'sideBySide';

export function ScanViewer({ originalImageUri, heatmapUrl }: ScanViewerProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<ViewMode>(heatmapUrl ? 'heatmap' : 'original');
  const [heatmapLoading, setHeatmapLoading] = useState(true);
  const [originalLoading, setOriginalLoading] = useState(false);
  const [hasHeatmapError, setHasHeatmapError] = useState(false);

  // If heatmap_url is null, do NOT show heatmap controls or sections
  const hasHeatmap = Boolean(heatmapUrl);

  const cardWidth = Math.min(width - 48, 540);
  const imageHeight = Math.round(cardWidth * 0.72);

  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="scan-outline" size={20} color={theme.primary} />
          <Text style={[styles.headerTitle, { color: theme.text }]}>Ultrasound Imaging</Text>
        </View>

        {hasHeatmap && (
          <View style={[styles.segmentContainer, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
            <TouchableOpacity
              onPress={() => setMode('original')}
              style={[
                styles.segmentButton,
                mode === 'original' && [styles.segmentButtonActive, { backgroundColor: theme.primary }],
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'original' }}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: mode === 'original' ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                Scan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMode('heatmap')}
              style={[
                styles.segmentButton,
                mode === 'heatmap' && [styles.segmentButtonActive, { backgroundColor: theme.primary }],
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'heatmap' }}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: mode === 'heatmap' ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                Grad-CAM
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMode('sideBySide')}
              style={[
                styles.segmentButton,
                mode === 'sideBySide' && [styles.segmentButtonActive, { backgroundColor: theme.primary }],
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'sideBySide' }}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: mode === 'sideBySide' ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                Split
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Single View: Original or Heatmap */}
      {(!hasHeatmap || mode !== 'sideBySide') && (
        <View style={styles.imageWrapper}>
          {mode === 'original' || !hasHeatmap ? (
            originalImageUri ? (
              <View style={[styles.imageCard, { height: imageHeight }]}>
                <Image
                  source={{ uri: originalImageUri }}
                  style={styles.image}
                  resizeMode="contain"
                  onLoadStart={() => setOriginalLoading(true)}
                  onLoadEnd={() => setOriginalLoading(false)}
                />
                {originalLoading && (
                  <View style={styles.loaderOverlay}>
                    <ActivityIndicator size="small" color={theme.primary} />
                  </View>
                )}
                <View style={[styles.imageBadge, { backgroundColor: 'rgba(0,0,0,0.65)' }]}>
                  <Text style={styles.badgeText}>Original Ultrasound Scan</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.placeholderBox, { height: imageHeight, backgroundColor: theme.surfaceSubtle }]}>
                <Ionicons name="image-outline" size={36} color={theme.textMuted} />
                <Text style={[styles.placeholderText, { color: theme.textSecondary }]}>No scan in session</Text>
              </View>
            )
          ) : (
            /* Heatmap Mode */
            <View style={[styles.imageCard, { height: imageHeight }]}>
              {hasHeatmapError ? (
                <View style={[styles.placeholderBox, { height: imageHeight, backgroundColor: theme.surfaceSubtle }]}>
                  <Ionicons name="alert-circle-outline" size={32} color={theme.danger} />
                  <Text style={[styles.placeholderText, { color: theme.textSecondary }]}>
                    Unable to load Grad-CAM heatmap
                  </Text>
                </View>
              ) : (
                <>
                  <Image
                    source={{ uri: heatmapUrl! }}
                    style={styles.image}
                    resizeMode="contain"
                    onLoadStart={() => setHeatmapLoading(true)}
                    onLoadEnd={() => setHeatmapLoading(false)}
                    onError={() => {
                      setHeatmapLoading(false);
                      setHasHeatmapError(true);
                    }}
                  />
                  {heatmapLoading && (
                    <View style={styles.loaderOverlay}>
                      <ActivityIndicator size="small" color={theme.primary} />
                      <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                        Loading Grad-CAM overlay...
                      </Text>
                    </View>
                  )}
                  <View style={[styles.imageBadge, { backgroundColor: 'rgba(124, 58, 237, 0.85)' }]}>
                    <Text style={styles.badgeText}>Grad-CAM Activation Map</Text>
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      )}

      {/* Side-by-Side Mode */}
      {hasHeatmap && mode === 'sideBySide' && (
        <View style={styles.sideBySideRow}>
          <View style={[styles.splitCard, { height: Math.round(imageHeight * 0.75) }]}>
            {originalImageUri && (
              <Image source={{ uri: originalImageUri }} style={styles.image} resizeMode="contain" />
            )}
            <View style={[styles.imageBadge, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
              <Text style={styles.badgeText}>Original</Text>
            </View>
          </View>

          <View style={[styles.splitCard, { height: Math.round(imageHeight * 0.75) }]}>
            <Image
              source={{ uri: heatmapUrl! }}
              style={styles.image}
              resizeMode="contain"
              onError={() => setHasHeatmapError(true)}
            />
            <View style={[styles.imageBadge, { backgroundColor: 'rgba(124, 58, 237, 0.85)' }]}>
              <Text style={styles.badgeText}>Grad-CAM</Text>
            </View>
          </View>
        </View>
      )}

      {/* Explainability Caption */}
      {hasHeatmap ? (
        <View style={styles.captionContainer}>
          <Ionicons name="sparkles" size={15} color={theme.primary} style={{ marginTop: 2 }} />
          <Text style={[styles.captionText, { color: theme.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: theme.text }}>Explainable AI (Grad-CAM): </Text>
            Warmer highlights (red/yellow) indicate anatomical ultrasound regions (follicle periphery & stroma) that strongly influenced the model prediction.
          </Text>
        </View>
      ) : (
        <View style={styles.captionContainer}>
          <Ionicons name="information-circle-outline" size={15} color={theme.textMuted} style={{ marginTop: 2 }} />
          <Text style={[styles.captionText, { color: theme.textSecondary }]}>
            Ultrasound scan analyzed directly via deep feature maps. Grad-CAM visualizer was not triggered.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginVertical: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  segmentContainer: {
    flexDirection: 'row',
    borderRadius: Radii.full,
    borderWidth: 1,
    padding: 3,
  },
  segmentButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  imageWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  imageCard: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
  },
  placeholderBox: {
    width: '100%',
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 13,
  },
  imageBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  sideBySideRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
  },
  splitCard: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  captionContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: Spacing.md,
  },
  captionText: {
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
