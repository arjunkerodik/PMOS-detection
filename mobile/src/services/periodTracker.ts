/**
 * Period Tracker Service
 * Stores cycle data locally on-device using AsyncStorage.
 * No data is sent to any server.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'pcos_period_logs_v1';

export interface PeriodEntry {
  id: string;
  startDate: string; // ISO date string 'YYYY-MM-DD'
  endDate?: string;  // undefined if ongoing
  flow: 'light' | 'medium' | 'heavy';
  symptoms: string[]; // e.g. ['cramps', 'bloating', 'headache']
  notes?: string;
}

export interface CycleInsight {
  averageCycleLength: number | null;
  averagePeriodLength: number | null;
  lastPeriodStart: string | null;
  nextPredictedStart: string | null;
  // Window around the prediction, from the shortest/longest cycle seen
  predictedWindow: { earliest: string; latest: string } | null;
  shortestCycle: number | null;
  longestCycle: number | null;
  // Cycles <21 or >35 days, or varying by more than 7 days (common in PCOS)
  isIrregular: boolean;
  totalCycles: number;
}

// Gaps longer than this are treated as missed logging, not a real cycle
const MAX_CYCLE_DAYS = 120;

// ── Storage helpers ──────────────────────────────────────────────────────────

export async function loadPeriodEntries(): Promise<PeriodEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function savePeriodEntries(entries: PeriodEntry[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export async function addPeriodEntry(entry: Omit<PeriodEntry, 'id'>): Promise<PeriodEntry> {
  const entries = await loadPeriodEntries();
  const newEntry: PeriodEntry = { ...entry, id: `period_${Date.now()}` };
  entries.push(newEntry);
  entries.sort((a, b) => b.startDate.localeCompare(a.startDate));
  await savePeriodEntries(entries);
  return newEntry;
}

export async function updatePeriodEntry(updated: PeriodEntry): Promise<void> {
  const entries = await loadPeriodEntries();
  const idx = entries.findIndex((e) => e.id === updated.id);
  if (idx !== -1) {
    entries[idx] = updated;
    await savePeriodEntries(entries);
  }
}

export async function deletePeriodEntry(id: string): Promise<void> {
  const entries = await loadPeriodEntries();
  await savePeriodEntries(entries.filter((e) => e.id !== id));
}

// ── Date utilities ───────────────────────────────────────────────────────────

// Local calendar date. toISOString() would convert to UTC and shift the day
// backwards in timezones ahead of UTC (e.g. IST midnight -> previous day).
export function toDateStr(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function parseDateStr(str: string): Date {
  return new Date(str + 'T00:00:00');
}

export function daysBetween(a: string, b: string): number {
  const msA = parseDateStr(a).getTime();
  const msB = parseDateStr(b).getTime();
  return Math.round(Math.abs(msB - msA) / 86400000);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

// ── Cycle insights ───────────────────────────────────────────────────────────

export function computeInsights(entries: PeriodEntry[]): CycleInsight {
  if (entries.length === 0) {
    return {
      averageCycleLength: null,
      averagePeriodLength: null,
      lastPeriodStart: null,
      nextPredictedStart: null,
      predictedWindow: null,
      shortestCycle: null,
      longestCycle: null,
      isIrregular: false,
      totalCycles: 0,
    };
  }

  const sorted = [...entries].sort((a, b) => a.startDate.localeCompare(b.startDate));

  const cycleLengths: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const len = daysBetween(sorted[i - 1].startDate, sorted[i].startDate);
    if (len > 0 && len <= MAX_CYCLE_DAYS) cycleLengths.push(len);
  }

  // Inclusive: a period from the 1st to the 5th lasts 5 days
  const periodLengths: number[] = sorted
    .filter((e) => e.endDate)
    .map((e) => daysBetween(e.startDate, e.endDate!) + 1);

  const avg = (arr: number[]) =>
    arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : null;
  // Median is robust to one very long/short cycle, which is common with PCOS
  const median = (arr: number[]) => {
    if (!arr.length) return null;
    const s = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
  };

  const typicalCycle = median(cycleLengths);
  const shortest = cycleLengths.length ? Math.min(...cycleLengths) : null;
  const longest = cycleLengths.length ? Math.max(...cycleLengths) : null;
  const lastStart = sorted[sorted.length - 1].startDate;
  const nextPredicted = typicalCycle !== null ? addDays(lastStart, typicalCycle) : null;
  const isIrregular =
    shortest !== null &&
    longest !== null &&
    (shortest < 21 || longest > 35 || longest - shortest > 7);

  return {
    averageCycleLength: typicalCycle,
    averagePeriodLength: avg(periodLengths),
    lastPeriodStart: lastStart,
    nextPredictedStart: nextPredicted,
    predictedWindow:
      shortest !== null && longest !== null
        ? { earliest: addDays(lastStart, shortest), latest: addDays(lastStart, longest) }
        : null,
    shortestCycle: shortest,
    longestCycle: longest,
    isIrregular,
    totalCycles: entries.length,
  };
}

// ── Available symptom tags ───────────────────────────────────────────────────

export const SYMPTOM_OPTIONS = [
  { key: 'cramps', label: '😣 Cramps', color: '#F43F5E' },
  { key: 'bloating', label: '🫧 Bloating', color: '#F59E0B' },
  { key: 'headache', label: '🤕 Headache', color: '#8B5CF6' },
  { key: 'mood_swings', label: '🌊 Mood Swings', color: '#3B82F6' },
  { key: 'fatigue', label: '😴 Fatigue', color: '#6366F1' },
  { key: 'acne', label: '🫦 Acne', color: '#EC4899' },
  { key: 'back_pain', label: '🔻 Back Pain', color: '#DC2626' },
  { key: 'nausea', label: '🤢 Nausea', color: '#059669' },
  { key: 'breast_pain', label: '💗 Breast Tenderness', color: '#DB2777' },
  { key: 'spotting', label: '🩸 Spotting', color: '#B91C1C' },
];
