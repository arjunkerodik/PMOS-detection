/**
 * Period Tracker Screen
 * Features:
 * - Month calendar grid with period days highlighted
 * - Log new period (start date, flow, symptoms, notes)
 * - Cycle insight cards (avg length, next prediction, etc.)
 * - Diet & exercise quick tips from Sakhi without opening chat
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import { ANIMATED_EXERCISES, AnimatedExerciseCard } from '@/components/ExerciseAnimation';
import {
  CycleInsight,
  PeriodEntry,
  SYMPTOM_OPTIONS,
  addPeriodEntry,
  computeInsights,
  daysBetween,
  deletePeriodEntry,
  loadPeriodEntries,
  parseDateStr,
  toDateStr,
  updatePeriodEntry,
} from '@/services/periodTracker';
import { MaxContentWidth, Radii, Spacing } from '@/constants/theme';

// ─── Constants ───────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const FLOW_OPTIONS: { key: PeriodEntry['flow']; label: string; color: string }[] = [
  { key: 'light', label: '💧 Light', color: '#93C5FD' },
  { key: 'medium', label: '🩸 Medium', color: '#FB7185' },
  { key: 'heavy', label: '🔴 Heavy', color: '#B91C1C' },
];

const EXERCISE_TIPS = [
  { emoji: '🧘‍♀️', title: 'Morning Yoga', desc: 'Supta Baddha Konasana for 5 mins — opens pelvis, calms hormones.', duration: '10 min' },
  { emoji: '🚶‍♀️', title: 'Post-Meal Walk', desc: 'Walk for 10–15 min after each meal to lower post-meal glucose.', duration: '15 min' },
  { emoji: '💪', title: 'Resistance Training', desc: 'Bodyweight squats & lunges 3×/week to improve insulin sensitivity.', duration: '30 min' },
  { emoji: '🌊', title: 'Swimming or Cycling', desc: 'Low-impact cardio that avoids spiking cortisol levels.', duration: '20 min' },
  { emoji: '🧘', title: 'Deep Breathing', desc: '4-7-8 breathing technique to reduce adrenal androgen production.', duration: '5 min' },
];

const DIET_TIPS = [
  { emoji: '🫖', title: 'Spearmint Tea', desc: '2 cups daily — clinically shown to reduce excess androgens.', timing: 'Morning & Evening' },
  { emoji: '🥗', title: 'Anti-Inflammatory Plate', desc: 'Half plate leafy greens, quarter lean protein, quarter low-GI carbs.', timing: 'Every Meal' },
  { emoji: '🌰', title: 'Healthy Fats', desc: 'Walnuts, flaxseed, chia seeds help balance hormones.', timing: 'Snack' },
  { emoji: '🍳', title: 'High-Protein Breakfast', desc: 'Eggs or paneer + vegetables — prevents blood sugar crashes.', timing: 'Breakfast' },
  { emoji: '💊', title: 'Myo-Inositol', desc: '2g twice daily (with doctor guidance) — supports ovulation.', timing: 'Supplement' },
];

// ─── Animated Exercise/Diet Card ─────────────────────────────────────────────

function TipCard({ item, type }: { item: typeof EXERCISE_TIPS[0] | typeof DIET_TIPS[0]; type: 'exercise' | 'diet' }) {
  const scale = useRef(new Animated.Value(1)).current;
  const [expanded, setExpanded] = useState(false);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
    setExpanded((p) => !p);
  };

  const isExercise = type === 'exercise';
  const badge = isExercise ? (item as typeof EXERCISE_TIPS[0]).duration : (item as typeof DIET_TIPS[0]).timing;
  const badgeColor = isExercise ? '#8B5CF6' : '#DB2777';
  const badgeBg = isExercise ? '#F3E8FF' : '#FFF0F6';

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={styles.tipCard}
        accessibilityRole="button"
      >
        <View style={styles.tipCardRow}>
          <Text style={styles.tipEmoji}>{item.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>{item.title}</Text>
            {expanded && <Text style={styles.tipDesc}>{item.desc}</Text>}
          </View>
          <View style={[styles.tipBadge, { backgroundColor: badgeBg }]}>
            <Text style={[styles.tipBadgeText, { color: badgeColor }]}>{badge}</Text>
          </View>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color="#9CA3AF"
            style={{ marginLeft: 6 }}
          />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Log Form Modal ──────────────────────────────────────────────────────────

interface LogFormProps {
  visible: boolean;
  initial?: PeriodEntry | null;
  onClose: () => void;
  onSave: (entry: Omit<PeriodEntry, 'id'>, id?: string) => void;
}

function LogFormModal({ visible, initial, onClose, onSave }: LogFormProps) {
  const theme = useTheme();
  const today = toDateStr(new Date());

  const [startDate, setStartDate] = useState(initial?.startDate || today);
  const [endDate, setEndDate] = useState(initial?.endDate || '');
  const [flow, setFlow] = useState<PeriodEntry['flow']>(initial?.flow || 'medium');
  const [symptoms, setSymptoms] = useState<string[]>(initial?.symptoms || []);
  const [notes, setNotes] = useState(initial?.notes || '');

  useEffect(() => {
    if (visible) {
      setStartDate(initial?.startDate || today);
      setEndDate(initial?.endDate || '');
      setFlow(initial?.flow || 'medium');
      setSymptoms(initial?.symptoms || []);
      setNotes(initial?.notes || '');
    }
  }, [visible, initial]);

  const toggleSymptom = (key: string) => {
    setSymptoms((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const handleSave = () => {
    if (!startDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Please enter start date as YYYY-MM-DD.');
      return;
    }
    onSave({ startDate, endDate: endDate || undefined, flow, symptoms, notes: notes || undefined }, initial?.id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modalContainer, { backgroundColor: '#FFF7FA' }]}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{initial ? 'Edit Period' : 'Log Period'}</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn} accessibilityLabel="Close">
            <Ionicons name="close" size={22} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.lg }}>
          {/* Start Date */}
          <View>
            <Text style={styles.fieldLabel}>Start Date (YYYY-MM-DD) *</Text>
            <TextInput
              style={styles.dateInput}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="2025-01-15"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>

          {/* End Date */}
          <View>
            <Text style={styles.fieldLabel}>End Date (optional)</Text>
            <TextInput
              style={styles.dateInput}
              value={endDate}
              onChangeText={setEndDate}
              placeholder="Leave blank if ongoing"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>

          {/* Flow */}
          <View>
            <Text style={styles.fieldLabel}>Flow</Text>
            <View style={styles.flowRow}>
              {FLOW_OPTIONS.map((f) => (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setFlow(f.key)}
                  style={[
                    styles.flowChip,
                    flow === f.key && { backgroundColor: f.color, borderColor: f.color },
                    flow !== f.key && { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: flow === f.key }}
                >
                  <Text style={[styles.flowChipText, { color: flow === f.key ? '#FFFFFF' : '#374151' }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Symptoms */}
          <View>
            <Text style={styles.fieldLabel}>Symptoms (tap to select)</Text>
            <View style={styles.symptomsGrid}>
              {SYMPTOM_OPTIONS.map((s) => {
                const active = symptoms.includes(s.key);
                return (
                  <TouchableOpacity
                    key={s.key}
                    onPress={() => toggleSymptom(s.key)}
                    style={[
                      styles.symptomChip,
                      active
                        ? { backgroundColor: s.color, borderColor: s.color }
                        : { backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' },
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                  >
                    <Text style={[styles.symptomText, { color: active ? '#FFFFFF' : '#374151' }]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Notes */}
          <View>
            <Text style={styles.fieldLabel}>Notes (optional)</Text>
            <TextInput
              style={[styles.dateInput, { minHeight: 72, textAlignVertical: 'top' }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any observations, doctor notes..."
              multiline
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity onPress={handleSave} style={styles.saveBtn} accessibilityRole="button">
            <LinearGradient
              colors={['#DB2777', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveBtnGradient}
            >
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>{initial ? 'Update Period' : 'Save Period'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Mini Calendar ────────────────────────────────────────────────────────────

function MiniCalendar({
  year, month, entries,
  onDayPress,
}: {
  year: number;
  month: number; // 0-indexed
  entries: PeriodEntry[];
  onDayPress: (dateStr: string) => void;
}) {
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Build a Set of all dates that are within a logged period
  const periodDates = new Set<string>();
  const startDates = new Set<string>();
  for (const e of entries) {
    startDates.add(e.startDate);
    const endStr = e.endDate || e.startDate;
    let cursor = e.startDate;
    while (cursor <= endStr) {
      periodDates.add(cursor);
      const d = parseDateStr(cursor);
      d.setDate(d.getDate() + 1);
      cursor = toDateStr(d);
    }
  }

  const todayStr = toDateStr(new Date());
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  // Pad to complete last row
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <View style={styles.calendar}>
      {/* Day labels */}
      <View style={styles.calendarRow}>
        {DAY_LABELS.map((d) => (
          <Text key={d} style={styles.calDayLabel}>{d}</Text>
        ))}
      </View>
      {/* Cells */}
      {Array.from({ length: cells.length / 7 }, (_, wi) => (
        <View key={wi} style={styles.calendarRow}>
          {cells.slice(wi * 7, wi * 7 + 7).map((day, di) => {
            if (day === null) return <View key={di} style={styles.calCell} />;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isPeriod = periodDates.has(dateStr);
            const isStart = startDates.has(dateStr);
            const isToday = dateStr === todayStr;
            return (
              <TouchableOpacity
                key={di}
                style={[
                  styles.calCell,
                  isPeriod && styles.calCellPeriod,
                  isStart && styles.calCellStart,
                  isToday && !isPeriod && styles.calCellToday,
                ]}
                onPress={() => onDayPress(dateStr)}
                accessibilityRole="button"
                accessibilityLabel={`${dateStr}${isPeriod ? ' — period day' : ''}`}
              >
                <Text style={[
                  styles.calDayNum,
                  isPeriod && { color: '#FFFFFF', fontWeight: '700' },
                  isToday && !isPeriod && { color: '#DB2777', fontWeight: '700' },
                ]}>
                  {day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function TrackerScreen() {
  const theme = useTheme();
  const { user, sendUserNotification } = useScreening();
  const today = new Date();
  const [displayYear, setDisplayYear] = useState(today.getFullYear());
  const [displayMonth, setDisplayMonth] = useState(today.getMonth());
  const [entries, setEntries] = useState<PeriodEntry[]>([]);
  const [insights, setInsights] = useState<CycleInsight>(() => computeInsights([]));
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState<PeriodEntry | null>(null);
  const [activeTab, setActiveTab] = useState<'tracker' | 'exercise' | 'diet'>('tracker');
  const [quickDate, setQuickDate] = useState(toDateStr(today));
  const [quickError, setQuickError] = useState<string | null>(null);

  const refreshEntries = useCallback(async () => {
    const data = await loadPeriodEntries();
    setEntries(data);
    setInsights(computeInsights(data));
  }, []);

  useEffect(() => { refreshEntries(); }, [refreshEntries]);

  const handleSave = async (entry: Omit<PeriodEntry, 'id'>, id?: string) => {
    if (id) {
      await updatePeriodEntry({ ...entry, id });
    } else {
      await addPeriodEntry(entry);
    }
    const updated = await loadPeriodEntries();
    setEntries(updated);
    const nextInsights = computeInsights(updated);
    setInsights(nextInsights);

    if (user) {
      const msg = nextInsights.nextPredictedStart
        ? `Period logged (${entry.startDate}). Next period predicted around ${nextInsights.nextPredictedStart}.${nextInsights.isIrregular ? ' Irregular cycle pattern detected — consider discussing with your doctor.' : ''}`
        : `Period logged (${entry.startDate}). Add one more cycle date to unlock full regularity analysis & predictions.`;
      await sendUserNotification('period', 'Period Tracker Updated', msg);
    }
  };

  const handleQuickAddDate = async () => {
    const trimmed = quickDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      setQuickError('Please enter date as YYYY-MM-DD (e.g. 2026-12-01).');
      return;
    }
    setQuickError(null);
    await handleSave({
      startDate: trimmed,
      flow: 'medium',
      symptoms: [],
    });
  };

  const getCycleAnalysisSummary = () => {
    if (entries.length === 0) return null;
    const latest = insights.lastPeriodStart!;
    const daysSinceLast = daysBetween(latest, toDateStr(new Date()));
    let phase = 'Follicular Phase';
    if (daysSinceLast <= 5) phase = 'Menstrual Phase';
    else if (daysSinceLast >= 12 && daysSinceLast <= 16) phase = 'Ovulation Window';
    else if (daysSinceLast > 16 && daysSinceLast <= 35) phase = 'Luteal Phase';
    else if (daysSinceLast > 35) phase = 'Delayed / Prolonged Cycle';

    const regularityLabel =
      insights.totalCycles < 2
        ? 'Need 2+ dates for cycle length'
        : insights.isIrregular
          ? `Irregular (${insights.shortestCycle}–${insights.longestCycle} days)`
          : `Regular (~${insights.averageCycleLength} days)`;

    return { daysSinceLast, phase, regularityLabel };
  };
  const cycleAnalysis = getCycleAnalysisSummary();

  const handleDelete = (id: string) => {
    Alert.alert('Delete Entry', 'Remove this period log?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await deletePeriodEntry(id);
          await refreshEntries();
        },
      },
    ]);
  };

  const handleDayPress = (dateStr: string) => {
    // Find if a period entry already starts on that day
    const existing = entries.find((e) => e.startDate === dateStr);
    if (existing) {
      setEditEntry(existing);
    } else {
      setEditEntry(null);
    }
    setShowForm(true);
  };

  const navigateMonth = (dir: -1 | 1) => {
    let m = displayMonth + dir;
    let y = displayYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setDisplayMonth(m);
    setDisplayYear(y);
  };

  const formatDate = (str: string | null) => {
    if (!str) return '—';
    const d = parseDateStr(str);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const daysUntilNext = (): string => {
    if (!insights.nextPredictedStart) return '';
    const diff = daysBetween(toDateStr(new Date()), insights.nextPredictedStart);
    const isPast = insights.nextPredictedStart < toDateStr(new Date());
    if (isPast) return `${diff}d overdue`;
    return `in ${diff} days`;
  };

  return (
    <View style={[styles.root, { backgroundColor: '#FFF7FA' }]}>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {(['tracker', 'exercise', 'diet'] as const).map((tab) => {
          const icons = { tracker: 'calendar', exercise: 'fitness', diet: 'nutrition' } as const;
          const labels = { tracker: 'Cycle', exercise: 'Exercise', diet: 'Diet' };
          const active = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabItem, active && styles.tabItemActive]}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Ionicons name={icons[tab] as any} size={18} color={active ? '#DB2777' : '#9CA3AF'} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{labels[tab]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── TRACKER TAB ─────────────────────────────────────────────────── */}
      {activeTab === 'tracker' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.lg, alignItems: 'center', paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: '100%', maxWidth: MaxContentWidth }}>
            {/* Step 1: Date-First Period Entry Card */}
            <View style={styles.quickDateCard}>
              <View style={styles.quickDateHeader}>
                <Ionicons name="calendar-number" size={20} color="#DB2777" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.quickDateTitle}>
                    {entries.length === 0 ? 'Step 1: Add Your Period Date' : 'Quick Log Period Start Date'}
                  </Text>
                  <Text style={styles.quickDateSub}>
                    Enter your period start date (YYYY-MM-DD) to analyze your cycle & receive alerts
                  </Text>
                </View>
              </View>
              <View style={styles.quickDateRow}>
                <TextInput
                  value={quickDate}
                  onChangeText={(t) => {
                    setQuickDate(t);
                    if (quickError) setQuickError(null);
                  }}
                  placeholder="YYYY-MM-DD"
                  style={styles.quickDateInput}
                />
                <TouchableOpacity onPress={handleQuickAddDate} style={styles.quickDateBtn} accessibilityRole="button">
                  <Text style={styles.quickDateBtnText}>Analyze</Text>
                </TouchableOpacity>
              </View>
              {quickError && <Text style={styles.quickErrorText}>{quickError}</Text>}
            </View>

            {/* Period Analysis Summary Card */}
            {cycleAnalysis && (
              <View style={styles.analysisCard}>
                <View style={styles.analysisHeader}>
                  <Ionicons name="analytics" size={18} color="#8B5CF6" />
                  <Text style={styles.analysisTitle}>Your Period Analysis</Text>
                </View>
                <View style={styles.analysisRow}>
                  <Text style={styles.analysisLabel}>Current Cycle Day:</Text>
                  <Text style={styles.analysisVal}>Day {cycleAnalysis.daysSinceLast + 1} ({cycleAnalysis.phase})</Text>
                </View>
                <View style={styles.analysisRow}>
                  <Text style={styles.analysisLabel}>Regularity Status:</Text>
                  <Text style={[styles.analysisVal, insights.isIrregular && { color: '#DC2626' }]}>
                    {cycleAnalysis.regularityLabel}
                  </Text>
                </View>
                {insights.isIrregular && (
                  <Text style={styles.analysisAlert}>
                    ⚠️ Cycles outside 21–35 days are common in PCOS. Ask Sakhi to review your period & scan reports together.
                  </Text>
                )}
              </View>
            )}

            {/* Insight Cards Row */}
            <View style={styles.insightRow}>
              <View style={[styles.insightCard, { backgroundColor: '#FFF0F6', borderColor: '#FBCFE8' }]}>
                <Ionicons name="repeat" size={18} color="#DB2777" />
                <Text style={styles.insightValue}>
                  {insights.averageCycleLength ? `${insights.averageCycleLength}d` : '—'}
                </Text>
                <Text style={styles.insightLabel}>Avg Cycle</Text>
              </View>
              <View style={[styles.insightCard, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                <Ionicons name="time" size={18} color="#D97706" />
                <Text style={[styles.insightValue, { color: '#92400E' }]}>
                  {insights.averagePeriodLength ? `${insights.averagePeriodLength}d` : '—'}
                </Text>
                <Text style={[styles.insightLabel, { color: '#92400E' }]}>Avg Duration</Text>
              </View>
              <View style={[styles.insightCard, { backgroundColor: '#F3E8FF', borderColor: '#DDD6FE' }]}>
                <Ionicons name="calendar" size={18} color="#8B5CF6" />
                <Text style={[styles.insightValue, { color: '#6D28D9' }]}>
                  {insights.totalCycles}
                </Text>
                <Text style={[styles.insightLabel, { color: '#6D28D9' }]}>Logged</Text>
              </View>
            </View>

            {/* Next Period Prediction Banner */}
            {insights.nextPredictedStart && (
              <View style={styles.predictionBanner}>
                <LinearGradient
                  colors={['#DB2777', '#8B5CF6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.predictionGradient}
                >
                  <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.predictionTitle}>Next Period Predicted</Text>
                    <Text style={styles.predictionDate}>
                      {formatDate(insights.nextPredictedStart)}
                      {'  '}
                      <Text style={styles.predictionSub}>{daysUntilNext()}</Text>
                    </Text>
                    {insights.predictedWindow && insights.shortestCycle !== insights.longestCycle && (
                      <Text style={styles.predictionSub}>
                        Likely between {formatDate(insights.predictedWindow.earliest)} and{' '}
                        {formatDate(insights.predictedWindow.latest)}
                      </Text>
                    )}
                    {insights.isIrregular && (
                      <Text style={styles.predictionSub}>
                        ⚠️ Your cycles look irregular ({insights.shortestCycle}–{insights.longestCycle} days).
                        Worth mentioning to your doctor.
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push('/sakhi' as any)}
                    style={styles.predictionSakhiBtn}
                    accessibilityLabel="Ask Sakhi"
                  >
                    <Text style={styles.predictionSakhiBtnText}>Ask Sakhi</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            )}

            {/* Mini Calendar */}
            <View style={styles.calendarCard}>
              {/* Month nav */}
              <View style={styles.calNavRow}>
                <TouchableOpacity onPress={() => navigateMonth(-1)} style={styles.calNavBtn} accessibilityLabel="Previous month">
                  <Ionicons name="chevron-back" size={20} color="#DB2777" />
                </TouchableOpacity>
                <Text style={styles.calMonthLabel}>
                  {MONTH_NAMES[displayMonth]} {displayYear}
                </Text>
                <TouchableOpacity onPress={() => navigateMonth(1)} style={styles.calNavBtn} accessibilityLabel="Next month">
                  <Ionicons name="chevron-forward" size={20} color="#DB2777" />
                </TouchableOpacity>
              </View>
              <MiniCalendar
                year={displayYear}
                month={displayMonth}
                entries={entries}
                onDayPress={handleDayPress}
              />
              <Text style={styles.calHint}>Tap a date to log or view a period entry</Text>
            </View>

            {/* Log Button */}
            <TouchableOpacity
              onPress={() => { setEditEntry(null); setShowForm(true); }}
              style={styles.logBtn}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Log new period"
            >
              <LinearGradient
                colors={['#DB2777', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.logBtnGradient}
              >
                <Ionicons name="add-circle" size={20} color="#FFFFFF" />
                <Text style={styles.logBtnText}>Log Period</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* History List */}
            {entries.length > 0 && (
              <View style={styles.historySection}>
                <Text style={styles.sectionTitle}>History</Text>
                {entries.slice(0, 10).map((e) => (
                  <View key={e.id} style={styles.historyCard}>
                    <View style={styles.historyCardLeft}>
                      <Text style={styles.historyDate}>{formatDate(e.startDate)}</Text>
                      {e.endDate && (
                        <Text style={styles.historyDuration}>
                          → {formatDate(e.endDate)}  ({daysBetween(e.startDate, e.endDate)}d)
                        </Text>
                      )}
                      <View style={styles.historyTagRow}>
                        <View style={[
                          styles.flowTag,
                          { backgroundColor: FLOW_OPTIONS.find(f => f.key === e.flow)?.color + '22' },
                        ]}>
                          <Text style={[styles.flowTagText, { color: FLOW_OPTIONS.find(f => f.key === e.flow)?.color }]}>
                            {FLOW_OPTIONS.find(f => f.key === e.flow)?.label}
                          </Text>
                        </View>
                        {e.symptoms.slice(0, 2).map((s) => {
                          const opt = SYMPTOM_OPTIONS.find((o) => o.key === s);
                          return opt ? (
                            <View key={s} style={[styles.flowTag, { backgroundColor: opt.color + '22' }]}>
                              <Text style={[styles.flowTagText, { color: opt.color }]}>{opt.label.split(' ')[0]}</Text>
                            </View>
                          ) : null;
                        })}
                        {e.symptoms.length > 2 && (
                          <Text style={styles.moreSymptoms}>+{e.symptoms.length - 2}</Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.historyActions}>
                      <TouchableOpacity
                        onPress={() => { setEditEntry(e); setShowForm(true); }}
                        style={styles.historyActionBtn}
                        accessibilityLabel="Edit entry"
                      >
                        <Ionicons name="pencil-outline" size={16} color="#8B5CF6" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDelete(e.id)}
                        style={styles.historyActionBtn}
                        accessibilityLabel="Delete entry"
                      >
                        <Ionicons name="trash-outline" size={16} color="#E11D48" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {entries.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={52} color="#FBCFE8" />
                <Text style={styles.emptyTitle}>No periods logged yet</Text>
                <Text style={styles.emptyDesc}>
                  Tap "Log Period" to start tracking your cycle.{'\n'}
                  PCOSDetect stores everything privately on your phone.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ── EXERCISE TAB ─────────────────────────────────────────────────── */}
      {activeTab === 'exercise' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.md, alignItems: 'center', paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: '100%', maxWidth: MaxContentWidth }}>
            {/* Hero */}
            <View style={styles.tipsHero}>
              <LinearGradient
                colors={['#8B5CF6', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tipsHeroGradient}
              >
                <Ionicons name="fitness" size={28} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipsHeroTitle}>Exercise for PCOS</Text>
                  <Text style={styles.tipsHeroSub}>
                    Sakhi's personalised movement plan — balance cortisol, improve insulin
                  </Text>
                </View>
              </LinearGradient>
            </View>

            <Text style={styles.tipsNote}>
              💡 Live animated PCOS exercises below — tap Pause/Play to follow along or tap a card for clinical guidance.
            </Text>

            {ANIMATED_EXERCISES.map((ex) => (
              <AnimatedExerciseCard key={ex.key} item={ex} />
            ))}

            {/* Weekly Schedule */}
            <View style={styles.scheduleCard}>
              <Text style={styles.scheduleTitle}>🗓 Weekly Schedule</Text>
              {[
                { day: 'Mon', plan: 'Strength Training (30 min)' },
                { day: 'Tue', plan: 'Brisk Walk + Yoga (30 min)' },
                { day: 'Wed', plan: 'Swimming / Cycling (20 min)' },
                { day: 'Thu', plan: 'Strength Training (30 min)' },
                { day: 'Fri', plan: 'Walk + Breathing Exercises' },
                { day: 'Sat', plan: 'Yoga or Dance (fun!)' },
                { day: 'Sun', plan: 'Rest & Gentle Stretching' },
              ].map(({ day, plan }) => (
                <View key={day} style={styles.scheduleRow}>
                  <View style={styles.scheduleDayBadge}>
                    <Text style={styles.scheduleDayText}>{day}</Text>
                  </View>
                  <Text style={styles.schedulePlan}>{plan}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => router.push('/sakhi' as any)}
              style={styles.askSakhiBtn}
              accessibilityRole="button"
            >
              <Ionicons name="chatbubble-ellipses" size={18} color="#8B5CF6" />
              <Text style={styles.askSakhiText}>Ask Sakhi for personalised advice →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* ── DIET TAB ─────────────────────────────────────────────────────── */}
      {activeTab === 'diet' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.md, alignItems: 'center', paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: '100%', maxWidth: MaxContentWidth }}>
            {/* Hero */}
            <View style={styles.tipsHero}>
              <LinearGradient
                colors={['#DB2777', '#9D174D']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tipsHeroGradient}
              >
                <Ionicons name="nutrition" size={28} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipsHeroTitle}>PCOS Nutrition Plan</Text>
                  <Text style={styles.tipsHeroSub}>
                    Anti-inflammatory, low-GI eating curated by Sakhi
                  </Text>
                </View>
              </LinearGradient>
            </View>

            <Text style={styles.tipsNote}>
              💡 Tap any card for the full recommendation. Food is medicine — consistency matters more than perfection.
            </Text>

            {DIET_TIPS.map((tip, i) => (
              <TipCard key={i} item={tip} type="diet" />
            ))}

            {/* Plate Visual */}
            <View style={styles.plateCard}>
              <Text style={styles.scheduleTitle}>🥗 The PCOS Plate Method</Text>
              <View style={styles.plateRow}>
                <View style={[styles.plateSector, { backgroundColor: '#D1FAE5' }]}>
                  <Text style={styles.plateSectorEmoji}>🥬</Text>
                  <Text style={styles.plateSectorLabel}>50%{'\n'}Veggies</Text>
                </View>
                <View style={[styles.plateSector, { backgroundColor: '#DBEAFE' }]}>
                  <Text style={styles.plateSectorEmoji}>🍗</Text>
                  <Text style={styles.plateSectorLabel}>25%{'\n'}Protein</Text>
                </View>
                <View style={[styles.plateSector, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={styles.plateSectorEmoji}>🌾</Text>
                  <Text style={styles.plateSectorLabel}>25%{'\n'}Low-GI Carbs</Text>
                </View>
              </View>
              <Text style={styles.plateNote}>Always pair carbs with protein + fiber to prevent blood sugar spikes.</Text>
            </View>

            {/* Foods to Avoid */}
            <View style={[styles.plateCard, { backgroundColor: '#FFF5F5' }]}>
              <Text style={styles.scheduleTitle}>⚠️ Limit / Avoid</Text>
              {[
                'Refined flour (maida) — white bread, pastries',
                'Sugary drinks — sodas, fruit juices, packaged drinks',
                'Trans fats — fried fast food, packaged snacks',
                'Dairy excess — can raise IGF-1, worsening acne',
                'Alcohol — disrupts estrogen clearance in the liver',
              ].map((item, i) => (
                <View key={i} style={styles.avoidRow}>
                  <Text style={styles.avoidDot}>✕</Text>
                  <Text style={styles.avoidText}>{item}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => router.push('/sakhi' as any)}
              style={styles.askSakhiBtn}
              accessibilityRole="button"
            >
              <Ionicons name="chatbubble-ellipses" size={18} color="#DB2777" />
              <Text style={[styles.askSakhiText, { color: '#9D174D' }]}>Ask Sakhi for a custom meal plan →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Log Form Modal */}
      <LogFormModal
        visible={showForm}
        initial={editEntry}
        onClose={() => { setShowForm(false); setEditEntry(null); }}
        onSave={handleSave}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#FCE7F3',
    paddingHorizontal: Spacing.lg,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: '#DB2777' },
  tabLabel: { fontSize: 13, fontWeight: '600', color: '#9CA3AF' },
  tabLabelActive: { color: '#DB2777' },

  // Insights
  insightRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  insightCard: {
    flex: 1, alignItems: 'center', padding: Spacing.md,
    borderRadius: Radii.lg, borderWidth: 1, gap: 4,
  },
  insightValue: { fontSize: 20, fontWeight: '800', color: '#DB2777' },
  insightLabel: { fontSize: 11, fontWeight: '600', color: '#BE185D', textAlign: 'center' },

  // Prediction
  predictionBanner: { borderRadius: Radii.lg, overflow: 'hidden', marginBottom: Spacing.md },
  predictionGradient: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.md },
  predictionTitle: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  predictionDate: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  predictionSub: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.75)' },
  predictionSakhiBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10,
    paddingVertical: 6, borderRadius: Radii.full,
  },
  predictionSakhiBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // Calendar
  calendarCard: {
    backgroundColor: '#FFFFFF', borderRadius: Radii.lg,
    borderWidth: 1, borderColor: '#FCE7F3',
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  calNavRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  calNavBtn: { padding: 6 },
  calMonthLabel: { fontSize: 17, fontWeight: '800', color: '#1F2937' },
  calendar: { gap: 2 },
  calendarRow: { flexDirection: 'row' },
  calDayLabel: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#9CA3AF', paddingBottom: 4 },
  calCell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', margin: 1, borderRadius: 6 },
  calCellPeriod: { backgroundColor: '#FB7185' },
  calCellStart: { backgroundColor: '#DB2777' },
  calCellToday: { backgroundColor: '#FFF0F6', borderWidth: 1, borderColor: '#F9A8D4' },
  calDayNum: { fontSize: 13, color: '#374151' },
  calHint: { fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: Spacing.sm },

  // Log button
  logBtn: { borderRadius: Radii.lg, overflow: 'hidden', marginBottom: Spacing.lg },
  logBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  logBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // History
  historySection: { gap: Spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1F2937', marginBottom: 4 },
  historyCard: {
    backgroundColor: '#FFFFFF', borderRadius: Radii.md,
    borderWidth: 1, borderColor: '#FCE7F3',
    padding: Spacing.md, flexDirection: 'row', alignItems: 'flex-start',
  },
  historyCardLeft: { flex: 1, gap: 4 },
  historyDate: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
  historyDuration: { fontSize: 12, color: '#6B7280' },
  historyTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  flowTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radii.full },
  flowTagText: { fontSize: 11, fontWeight: '600' },
  moreSymptoms: { fontSize: 11, color: '#9CA3AF', alignSelf: 'center' },
  historyActions: { flexDirection: 'row', gap: 8, marginLeft: 8 },
  historyActionBtn: { padding: 6 },

  // Empty state
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxxl, gap: Spacing.md },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#9CA3AF' },
  emptyDesc: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', lineHeight: 20 },

  // Tips
  tipsHero: { borderRadius: Radii.lg, overflow: 'hidden', marginBottom: Spacing.sm },
  tipsHeroGradient: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, gap: Spacing.md },
  tipsHeroTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  tipsHeroSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  tipsNote: { fontSize: 13, color: '#6B7280', backgroundColor: '#F9FAFB', padding: Spacing.md, borderRadius: Radii.md, marginBottom: Spacing.sm },
  tipCard: {
    backgroundColor: '#FFFFFF', borderRadius: Radii.md,
    borderWidth: 1, borderColor: '#F3F4F6',
    padding: Spacing.md, marginBottom: 8,
  },
  tipCardRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  tipEmoji: { fontSize: 26 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937', marginBottom: 2 },
  tipDesc: { fontSize: 13, color: '#6B7280', lineHeight: 18, marginTop: 4 },
  tipBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radii.full },
  tipBadgeText: { fontSize: 11, fontWeight: '700' },

  // Schedule
  scheduleCard: {
    backgroundColor: '#FFFFFF', borderRadius: Radii.lg,
    borderWidth: 1, borderColor: '#E5E7EB',
    padding: Spacing.md, gap: Spacing.sm, marginTop: Spacing.sm,
  },
  scheduleTitle: { fontSize: 15, fontWeight: '800', color: '#1F2937', marginBottom: 4 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  scheduleDayBadge: {
    width: 36, alignItems: 'center',
    backgroundColor: '#F3E8FF', paddingVertical: 4, borderRadius: 6,
  },
  scheduleDayText: { fontSize: 11, fontWeight: '800', color: '#8B5CF6' },
  schedulePlan: { fontSize: 13, color: '#374151', flex: 1 },

  // Ask Sakhi
  askSakhiBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, backgroundColor: '#F3E8FF',
    borderRadius: Radii.lg, marginTop: Spacing.sm,
  },
  askSakhiText: { fontSize: 14, fontWeight: '700', color: '#8B5CF6' },

  // Plate
  plateCard: {
    backgroundColor: '#FFFFFF', borderRadius: Radii.lg,
    borderWidth: 1, borderColor: '#E5E7EB',
    padding: Spacing.md, gap: Spacing.sm, marginTop: Spacing.sm,
  },
  plateRow: { flexDirection: 'row', gap: Spacing.sm },
  plateSector: { flex: 1, alignItems: 'center', padding: Spacing.md, borderRadius: Radii.md, gap: 4 },
  plateSectorEmoji: { fontSize: 24 },
  plateSectorLabel: { fontSize: 12, fontWeight: '700', color: '#374151', textAlign: 'center' },
  plateNote: { fontSize: 12, color: '#6B7280', textAlign: 'center' },
  avoidRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  avoidDot: { fontSize: 12, color: '#EF4444', fontWeight: '800', marginTop: 2 },
  avoidText: { fontSize: 13, color: '#374151', flex: 1, lineHeight: 18 },

  // Modal
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingTop: Platform.OS === 'ios' ? 16 : Spacing.lg,
    paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: '#FCE7F3',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1F2937' },
  modalCloseBtn: { padding: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 6 },
  dateInput: {
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: Radii.md, paddingHorizontal: Spacing.md, paddingVertical: 10,
    fontSize: 14, color: '#1F2937',
  },
  flowRow: { flexDirection: 'row', gap: Spacing.sm },
  flowChip: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: Radii.md, borderWidth: 1,
  },
  flowChipText: { fontSize: 14, fontWeight: '700' },
  symptomsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symptomChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1 },
  symptomText: { fontSize: 12, fontWeight: '600' },
  saveBtn: { borderRadius: Radii.lg, overflow: 'hidden' },
  saveBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // Quick Date & Analysis Cards
  quickDateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#FBCFE8',
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  quickDateHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickDateTitle: { fontSize: 15, fontWeight: '800', color: '#1F2937' },
  quickDateSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  quickDateRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  quickDateInput: {
    flex: 1,
    backgroundColor: '#FFF7FA',
    borderWidth: 1,
    borderColor: '#FBCFE8',
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
  },
  quickDateBtn: {
    backgroundColor: '#DB2777',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  quickDateBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  quickErrorText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  analysisCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#DDD6FE',
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: 6,
  },
  analysisHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  analysisTitle: { fontSize: 14, fontWeight: '800', color: '#4C1D95' },
  analysisRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  analysisLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  analysisVal: { fontSize: 12, color: '#1F2937', fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  analysisAlert: { fontSize: 12, color: '#B91C1C', lineHeight: 17, marginTop: 4, fontWeight: '500' },
});
