import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Radii, Spacing } from '@/constants/theme';

export type ExerciseKey = 'butterfly' | 'walk' | 'squat' | 'catcow' | 'breathing';

export interface AnimatedExerciseItem {
  key: ExerciseKey;
  title: string;
  duration: string;
  benefit: string;
  desc: string;
  accent: string;
  bg: string;
}

export const ANIMATED_EXERCISES: AnimatedExerciseItem[] = [
  {
    key: 'butterfly',
    title: 'Supta Baddha Konasana (Butterfly Pose)',
    duration: '10 min',
    benefit: 'Pelvic Blood Flow',
    desc: 'Lie or sit with soles together and gently flutter knees open & closed to relieve pelvic tension and support ovarian circulation.',
    accent: '#8B5CF6',
    bg: '#F3E8FF',
  },
  {
    key: 'walk',
    title: 'Post-Meal Brisk Walk',
    duration: '15 min',
    benefit: 'Lowers Glucose Spike',
    desc: 'Walk at a steady pace 10–15 minutes after meals to improve muscle glucose uptake and reduce insulin resistance.',
    accent: '#059669',
    bg: '#ECFDF5',
  },
  {
    key: 'squat',
    title: 'Bodyweight Squats',
    duration: '12 min',
    benefit: 'Insulin Sensitivity',
    desc: 'Perform 3 sets of 12 slow, controlled squats 3x/week to build lean muscle that naturally lowers androgen & insulin levels.',
    accent: '#DB2777',
    bg: '#FFF0F6',
  },
  {
    key: 'catcow',
    title: 'Cat-Cow Pelvic Mobility',
    duration: '8 min',
    benefit: 'Cramp & Stress Relief',
    desc: 'Alternate arching and dipping your spine with your breath to ease lower-back cramps and calm the nervous system.',
    accent: '#D97706',
    bg: '#FEF3C7',
  },
  {
    key: 'breathing',
    title: '4-7-8 Cortisol-Calming Breath',
    duration: '5 min',
    benefit: 'Lowers Cortisol',
    desc: 'Inhale 4s, hold 7s, exhale 8s. Slows adrenal cortisol spikes that trigger excess testosterone in PCOS.',
    accent: '#0284C7',
    bg: '#E0F2FE',
  },
];

function PoseSvg({ exerciseKey, phase }: { exerciseKey: ExerciseKey; phase: number }) {
  // phase oscillates smoothly 0 -> 1 -> 0
  const s = Math.sin(phase * Math.PI); // 0..1..0

  if (exerciseKey === 'butterfly') {
    const kneeOffset = 10 + s * 24;
    return (
      <Svg width={120} height={96} viewBox="0 0 120 96">
        <Rect x="10" y="78" width="100" height="6" rx="3" fill="#DDD6FE" />
        {/* Head & Torso */}
        <Circle cx="60" cy="24" r="9" fill="#8B5CF6" />
        <Line x1="60" y1="33" x2="60" y2="62" stroke="#8B5CF6" strokeWidth="5" strokeLinecap="round" />
        {/* Left & Right Knees flapping */}
        <Line x1="60" y1="62" x2={60 - kneeOffset} y2={68 - s * 10} stroke="#EC4899" strokeWidth="4.5" strokeLinecap="round" />
        <Line x1={60 - kneeOffset} y1={68 - s * 10} x2="60" y2="76" stroke="#EC4899" strokeWidth="4.5" strokeLinecap="round" />
        <Line x1="60" y1="62" x2={60 + kneeOffset} y2={68 - s * 10} stroke="#EC4899" strokeWidth="4.5" strokeLinecap="round" />
        <Line x1={60 + kneeOffset} y1={68 - s * 10} x2="60" y2="76" stroke="#EC4899" strokeWidth="4.5" strokeLinecap="round" />
        {/* Arms */}
        <Line x1="60" y1="42" x2="42" y2="56" stroke="#8B5CF6" strokeWidth="3.5" strokeLinecap="round" />
        <Line x1="60" y1="42" x2="78" y2="56" stroke="#8B5CF6" strokeWidth="3.5" strokeLinecap="round" />
      </Svg>
    );
  }

  if (exerciseKey === 'walk') {
    const stride = (phase - 0.5) * 28; // -14..14
    const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 3;
    return (
      <Svg width={120} height={96} viewBox="0 0 120 96">
        <Line x1="12" y1="84" x2="108" y2="84" stroke="#A7F3D0" strokeWidth="4" strokeLinecap="round" />
        {/* Head & Torso */}
        <Circle cx="60" cy={20 - bob} r="8" fill="#059669" />
        <Line x1="60" y1={28 - bob} x2="60" y2={54 - bob} stroke="#059669" strokeWidth="5" strokeLinecap="round" />
        {/* Swinging Arms */}
        <Line x1="60" y1={35 - bob} x2={60 - stride * 0.8} y2={50 - bob} stroke="#10B981" strokeWidth="3.5" strokeLinecap="round" />
        <Line x1="60" y1={35 - bob} x2={60 + stride * 0.8} y2={50 - bob} stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" />
        {/* Striding Legs */}
        <Line x1="60" y1={54 - bob} x2={60 + stride} y2="81" stroke="#059669" strokeWidth="4.5" strokeLinecap="round" />
        <Line x1="60" y1={54 - bob} x2={60 - stride} y2="81" stroke="#10B981" strokeWidth="4.5" strokeLinecap="round" />
      </Svg>
    );
  }

  if (exerciseKey === 'squat') {
    const drop = s * 18;
    const kneePush = s * 14;
    return (
      <Svg width={120} height={96} viewBox="0 0 120 96">
        <Line x1="16" y1="84" x2="104" y2="84" stroke="#FBCFE8" strokeWidth="4" strokeLinecap="round" />
        {/* Head & Torso */}
        <Circle cx={62 - s * 4} cy={18 + drop} r="8" fill="#DB2777" />
        <Line x1={62 - s * 4} y1={26 + drop} x2={56 - s * 8} y2={52 + drop} stroke="#DB2777" strokeWidth="5" strokeLinecap="round" />
        {/* Arms forward for balance */}
        <Line x1={60 - s * 5} y1={34 + drop} x2={82 + s * 6} y2={38 + drop * 0.6} stroke="#EC4899" strokeWidth="3.5" strokeLinecap="round" />
        {/* Thigh & Shin */}
        <Line x1={56 - s * 8} y1={52 + drop} x2={64 + kneePush} y2={66 + drop * 0.3} stroke="#DB2777" strokeWidth="4.5" strokeLinecap="round" />
        <Line x1={64 + kneePush} y1={66 + drop * 0.3} x2="62" y2="82" stroke="#DB2777" strokeWidth="4.5" strokeLinecap="round" />
      </Svg>
    );
  }

  if (exerciseKey === 'catcow') {
    const arch = (s - 0.5) * 20; // -10 (cow dip) to +10 (cat arch)
    return (
      <Svg width={120} height={96} viewBox="0 0 120 96">
        <Line x1="14" y1="80" x2="106" y2="80" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
        {/* Head */}
        <Circle cx="88" cy={46 + arch * 0.3} r="7.5" fill="#D97706" />
        {/* Arched / Dipped Spine */}
        <Path
          d={`M 36 50 Q 60 ${48 - arch} 82 50`}
          stroke="#D97706"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        {/* Arms & Knees */}
        <Line x1="80" y1="50" x2="82" y2="78" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        <Line x1="36" y1="50" x2="36" y2="78" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  // Breathing 4-7-8
  const radius = 16 + s * 20;
  return (
    <Svg width={120} height={96} viewBox="0 0 120 96">
      <Circle cx="60" cy="48" r={radius + 8} fill="#BAE6FD" opacity={0.45} />
      <Circle cx="60" cy="48" r={radius} fill="#38BDF8" opacity={0.65} />
      <Circle cx="60" cy="48" r={12} fill="#0284C7" />
    </Svg>
  );
}

export function AnimatedExerciseCard({ item }: { item: AnimatedExerciseItem }) {
  const [playing, setPlaying] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [phase, setPhase] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!playing) return;
    let t = 0;
    const interval = setInterval(() => {
      t = (t + 0.03) % 1;
      setPhase(t);
    }, 50);
    return () => clearInterval(interval);
  }, [playing]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.03, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ])
    );
    if (playing) loop.start();
    return () => loop.stop();
  }, [playing, pulse]);

  const breathPhaseLabel =
    item.key === 'breathing'
      ? phase < 0.25
        ? 'Inhale 4s'
        : phase < 0.6
        ? 'Hold 7s'
        : 'Exhale 8s'
      : null;

  return (
    <View style={[styles.card, { borderColor: item.accent + '33' }]}>
      <TouchableOpacity
        onPress={() => setExpanded((p) => !p)}
        activeOpacity={0.9}
        style={styles.headerRow}
        accessibilityRole="button"
      >
        <Animated.View style={[styles.animStage, { backgroundColor: item.bg, transform: [{ scale: pulse }] }]}>
          <PoseSvg exerciseKey={item.key} phase={phase} />
          {breathPhaseLabel && (
            <Text style={[styles.breathText, { color: item.accent }]}>{breathPhaseLabel}</Text>
          )}
        </Animated.View>

        <View style={{ flex: 1, gap: 4 }}>
          <View style={[styles.benefitPill, { backgroundColor: item.bg }]}>
            <Text style={[styles.benefitText, { color: item.accent }]}>{item.benefit}</Text>
          </View>
          <Text style={styles.title}>{item.title}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={13} color="#6B7280" />
            <Text style={styles.durationText}>{item.duration}</Text>
            <TouchableOpacity
              onPress={() => setPlaying((p) => !p)}
              style={[styles.playBtn, { backgroundColor: item.accent }]}
              accessibilityLabel={playing ? 'Pause animation' : 'Play animation'}
            >
              <Ionicons name={playing ? 'pause' : 'play'} size={12} color="#FFFFFF" />
              <Text style={styles.playBtnText}>{playing ? 'Pause' : 'Play'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>

      {expanded && <Text style={styles.desc}>{item.desc}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  animStage: {
    width: 120,
    height: 102,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  breathText: {
    position: 'absolute',
    bottom: 4,
    fontSize: 10,
    fontWeight: '800',
  },
  benefitPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  benefitText: {
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  durationText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginRight: 4,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  playBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  desc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
});
