import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import { submitPrediction } from '@/services/api';
import { AnalysisLoadingModal } from '@/components/AnalysisLoadingModal';
import { MaxContentWidth, MinTouchTarget, Radii, Spacing } from '@/constants/theme';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const SYMPTOM_OPTIONS = [
  'Irregular periods',
  'Excess hair growth/acne',
  'Unexplained weight gain',
  'Hair thinning',
  'None',
];

interface SelectedImage {
  uri: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export default function ScreeningScreen() {
  const theme = useTheme();
  const { user, setSessionResult, sendUserNotification } = useScreening();

  // Form Fields
  const [ageInput, setAgeInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Irregular periods']);
  const [image, setImage] = useState<SelectedImage | null>(null);

  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Field Validation
  const ageNum = parseFloat(ageInput.trim());
  const isAgeValid = !isNaN(ageNum) && ageNum >= 1 && ageNum <= 120;

  const weightNum = parseFloat(weightInput.trim());
  const isWeightValid = !isNaN(weightNum) && weightNum >= 10 && weightNum <= 300;

  const areSymptomsValid = selectedSymptoms.length > 0;
  const isImageValid = Boolean(image && image.uri);

  const isFormValid = isAgeValid && isWeightValid && areSymptomsValid && isImageValid;

  // Validation helper message
  const getValidationHint = (): string | null => {
    if (!image) return 'Select or photograph an ovarian ultrasound scan image';
    if (!ageInput) return 'Enter patient age (1 - 120)';
    if (!isAgeValid) return 'Age must be between 1 and 120 years';
    if (!weightInput) return 'Enter patient weight in kg (10 - 300)';
    if (!isWeightValid) return 'Weight must be between 10 and 300 kg';
    if (!areSymptomsValid) return 'Select at least one symptom or "None"';
    return null;
  };

  // Symptoms Selection Toggle
  const toggleSymptom = (symptom: string) => {
    if (symptom === 'None') {
      setSelectedSymptoms(['None']);
      return;
    }

    let updated = selectedSymptoms.filter((s) => s !== 'None');
    if (updated.includes(symptom)) {
      updated = updated.filter((s) => s !== symptom);
      if (updated.length === 0) {
        updated = ['None'];
      }
    } else {
      updated.push(symptom);
    }
    setSelectedSymptoms(updated);
  };

  // Check file size and save image
  const processImageResult = async (asset: ImagePicker.ImagePickerAsset) => {
    let size = asset.fileSize;

    // Fallback size check if fileSize was not supplied by platform
    if (!size) {
      try {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        size = blob.size;
      } catch {
        // If size cannot be measured, allow client to proceed to backend check
      }
    }

    if (size && size > MAX_IMAGE_SIZE_BYTES) {
      const mb = (size / (1024 * 1024)).toFixed(1);
      Alert.alert(
        'Image File Too Large',
        `The chosen image is ${mb} MB, which exceeds the 5 MB limit. Please select or capture a smaller scan file.`,
        [{ text: 'OK' }]
      );
      return;
    }

    setImage({
      uri: asset.uri,
      name: asset.fileName || `scan_${Date.now()}.jpg`,
      mimeType: asset.mimeType || 'image/jpeg',
      sizeBytes: size,
    });
  };

  // Gallery Picker
  const pickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Photo library access is required to choose ultrasound scan images.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        await processImageResult(result.assets[0]);
      }
    } catch (err: any) {
      Alert.alert('Image Picker Error', err.message || 'Unable to open photo gallery.');
    }
  };

  // Camera Capture
  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Camera access is required to capture ultrasound scan images.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        await processImageResult(result.assets[0]);
      }
    } catch (err: any) {
      Alert.alert('Camera Error', err.message || 'Unable to open camera.');
    }
  };

  // Run Analysis Submission
  const runAnalysis = async () => {
    if (!isFormValid || !image) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    const symptomString = selectedSymptoms.join(', ');

    try {
      const prediction = await submitPrediction({
        imageUri: image.uri,
        fileName: image.name,
        mimeType: image.mimeType,
        age: ageNum,
        weight: weightNum,
        symptoms: symptomString,
      });

      // Save to in-memory session only (no AsyncStorage)
      setSessionResult(prediction, image.uri, {
        age: ageNum,
        weight: weightNum,
        symptoms: symptomString,
      });

      if (user) {
        sendUserNotification(
          'screening',
          'Ultrasound Report Ready',
          `Hi ${user.name}, your screening result is ${prediction.prediction} (${prediction.confidence.toFixed(1)}% confidence). Ask Sakhi to explain your report.`
        );
      }

      setIsAnalyzing(false);
      router.push('/result');
    } catch (err: any) {
      setAnalysisError(err.message || 'Analysis request failed.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {/* Section 1: Ultrasound Scan Upload */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.primaryLight }]}>
                <Ionicons name="scan-outline" size={20} color={theme.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  1. Ultrasound Scan Image
                </Text>
                <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>
                  Upload high-clarity ovarian B-mode ultrasound (JPG/PNG, max 5 MB)
                </Text>
              </View>
            </View>

            {image ? (
              /* Image Preview Card */
              <View style={[styles.previewContainer, { backgroundColor: '#000000' }]}>
                <Image source={{ uri: image.uri }} style={styles.previewImage} resizeMode="contain" />
                <View style={styles.previewOverlay}>
                  <View style={[styles.sizePill, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
                    <Text style={styles.sizeText}>
                      {image.sizeBytes
                        ? `${(image.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
                        : 'Attached'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setImage(null)}
                    style={[styles.removeButton, { backgroundColor: theme.danger }]}
                    accessibilityRole="button"
                    accessibilityLabel="Remove image"
                  >
                    <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Upload Buttons */
              <View style={styles.uploadRow}>
                <TouchableOpacity
                  onPress={pickFromGallery}
                  style={[styles.uploadButton, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
                  accessibilityRole="button"
                >
                  <Ionicons name="images-outline" size={26} color={theme.primary} />
                  <Text style={[styles.uploadButtonText, { color: theme.text }]}>Photo Gallery</Text>
                  <Text style={[styles.uploadButtonSub, { color: theme.textMuted }]}>Choose JPG/PNG</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={takePhoto}
                  style={[styles.uploadButton, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
                  accessibilityRole="button"
                >
                  <Ionicons name="camera-outline" size={26} color={theme.accent} />
                  <Text style={[styles.uploadButtonText, { color: theme.text }]}>Take Photo</Text>
                  <Text style={[styles.uploadButtonSub, { color: theme.textMuted }]}>Scan directly</Text>
                </TouchableOpacity>
              </View>
            )}

            {image && (
              <View style={styles.changeActionRow}>
                <TouchableOpacity
                  onPress={pickFromGallery}
                  style={[styles.smallActionButton, { borderColor: theme.border }]}
                >
                  <Ionicons name="images-outline" size={14} color={theme.textSecondary} />
                  <Text style={[styles.smallActionText, { color: theme.textSecondary }]}>Change from Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={takePhoto}
                  style={[styles.smallActionButton, { borderColor: theme.border }]}
                >
                  <Ionicons name="camera-outline" size={14} color={theme.textSecondary} />
                  <Text style={[styles.smallActionText, { color: theme.textSecondary }]}>Retake Photo</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={[styles.scanHintBox, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
              <Ionicons name="shield-checkmark-outline" size={16} color={theme.primary} style={{ marginTop: 1 }} />
              <Text style={[styles.scanHintText, { color: theme.textSecondary }]}>
                Only authentic ovarian B-mode ultrasound scans are accepted. Non-medical photos, personal portraits, and selfies are automatically rejected.
              </Text>
            </View>
          </View>

          {/* Section 2: Clinical Vitals (Age & Weight) */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.tealLight }]}>
                <Ionicons name="person-outline" size={20} color={theme.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  2. Patient Vitals
                </Text>
                <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>
                  Recorded alongside imaging for clinical verification
                </Text>
              </View>
            </View>

            <View style={styles.inputsRow}>
              {/* Age Field */}
              <View style={styles.inputColumn}>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Age (Years)</Text>
                <TextInput
                  value={ageInput}
                  onChangeText={setAgeInput}
                  placeholder="e.g. 24"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="number-pad"
                  maxLength={3}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: ageInput && !isAgeValid ? theme.danger : theme.border,
                      color: theme.text,
                    },
                  ]}
                />
                {ageInput.length > 0 && !isAgeValid && (
                  <Text style={[styles.fieldError, { color: theme.danger }]}>Valid range: 1 - 120</Text>
                )}
              </View>

              {/* Weight Field */}
              <View style={styles.inputColumn}>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Weight (kg)</Text>
                <TextInput
                  value={weightInput}
                  onChangeText={setWeightInput}
                  placeholder="e.g. 62"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  maxLength={5}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: weightInput && !isWeightValid ? theme.danger : theme.border,
                      color: theme.text,
                    },
                  ]}
                />
                {weightInput.length > 0 && !isWeightValid && (
                  <Text style={[styles.fieldError, { color: theme.danger }]}>Valid range: 10 - 300</Text>
                )}
              </View>
            </View>
          </View>

          {/* Section 3: Symptoms Multi-Select Chips */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.accentLight }]}>
                <Ionicons name="medical-outline" size={20} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  3. Reported Symptoms
                </Text>
                <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>
                  Select all that currently apply (multi-select)
                </Text>
              </View>
            </View>

            <View style={styles.chipsContainer}>
              {SYMPTOM_OPTIONS.map((symptom) => {
                const isSelected = selectedSymptoms.includes(symptom);
                return (
                  <TouchableOpacity
                    key={symptom}
                    onPress={() => toggleSymptom(symptom)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected ? theme.primary : theme.surfaceSubtle,
                        borderColor: isSelected ? theme.primary : theme.border,
                      },
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    )}
                    <Text
                      style={[
                        styles.chipText,
                        { color: isSelected ? '#FFFFFF' : theme.text },
                      ]}
                    >
                      {symptom}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Submit Action Button */}
          <View style={styles.submitSection}>
            <TouchableOpacity
              onPress={runAnalysis}
              disabled={!isFormValid || isAnalyzing}
              style={[
                styles.submitButton,
                !isFormValid && styles.submitButtonDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Run PCOS Analysis"
            >
              <LinearGradient
                colors={isFormValid ? ['#8B5CF6', '#EC4899'] : [theme.border, theme.border]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitGradient}
              >
                <Ionicons
                  name="analytics"
                  size={20}
                  color={isFormValid ? '#FFFFFF' : theme.textMuted}
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.submitText,
                    { color: isFormValid ? '#FFFFFF' : theme.textMuted },
                  ]}
                >
                  Run Analysis
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {!isFormValid && (
              <View style={styles.validationHintRow}>
                <Ionicons name="information-circle-outline" size={14} color={theme.textMuted} />
                <Text style={[styles.validationHintText, { color: theme.textMuted }]}>
                  {getValidationHint()}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Analysis Modal with 60s timeout handling */}
      <AnalysisLoadingModal
        visible={isAnalyzing}
        errorMessage={analysisError}
        onRetry={runAnalysis}
        onCancel={() => {
          setIsAnalyzing(false);
          setAnalysisError(null);
        }}
      />
    </KeyboardAvoidingView>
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
  card: {
    width: '100%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  uploadRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  uploadButton: {
    flex: 1,
    minHeight: 110,
    borderRadius: Radii.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
    gap: 4,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  uploadButtonSub: {
    fontSize: 11,
  },
  previewContainer: {
    width: '100%',
    height: 220,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    left: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sizePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  sizeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  smallActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scanHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  scanHintText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  inputColumn: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    minHeight: MinTouchTarget,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 15,
  },
  fieldError: {
    fontSize: 11,
    marginTop: 4,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.full,
    borderWidth: 1,
    minHeight: MinTouchTarget,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  submitButton: {
    width: '100%',
    minHeight: MinTouchTarget,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  submitGradient: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
  },
  validationHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  validationHintText: {
    fontSize: 12,
  },
});
