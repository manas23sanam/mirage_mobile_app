import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useGameStore } from '../../store/useGameStore';
import { Trophy, Flame, Zap, Target } from 'lucide-react-native';
import { Colors } from '../../theme/colors';

const MILESTONES = [7, 14, 30, 60, 100];

export default function StreakTab() {
  const router = useRouter();
  const { streak, totalXP, level, dailyCaloriesBurned } = useGameStore();

  const nextMilestone = MILESTONES.find(m => m > streak) ?? 100;
  const prevMilestone = MILESTONES.filter(m => m <= streak).pop() ?? 0;
  const progress = ((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100;

  const achievements = [
    { label: '7-Day Streak', target: 7, icon: '⚡' },
    { label: '14-Day Streak', target: 14, icon: '🔥' },
    { label: '30-Day Streak', target: 30, icon: '🏆' },
    { label: '60-Day Streak', target: 60, icon: '💎' },
    { label: '100-Day Streak', target: 100, icon: '👑' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Streak</Text>
        <Text style={styles.subtitle}>Consistency is the ultimate skill</Text>
      </View>

      {/* Main streak card — cinematic gold */}
      <LinearGradient
        colors={['#1a1200', '#0d0900', '#050505']}
        style={styles.heroCard}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      >
        <View style={styles.heroInner}>
          <Text style={styles.streakBig}>{streak}</Text>
          <Text style={styles.streakUnit}>day streak</Text>

          {/* Progress to next milestone */}
          <View style={styles.milestoneRow}>
            <Text style={styles.milestoneLabel}>{streak} / {nextMilestone} days to next milestone</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
        </View>
      </LinearGradient>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Zap color="#00d2ff" size={20} />
          <Text style={styles.statNum}>{totalXP.toLocaleString()}</Text>
          <Text style={styles.statLbl}>Total XP</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Flame color="#ffb800" size={20} />
          <Text style={styles.statNum}>{Math.round(dailyCaloriesBurned)}</Text>
          <Text style={styles.statLbl}>Kcal Today</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Target color="#00d2ff" size={20} />
          <Text style={styles.statNum}>Lv {level}</Text>
          <Text style={styles.statLbl}>Level</Text>
        </View>
      </View>

      {/* Milestones */}
      <Text style={styles.sectionTitle}>Milestones</Text>
      {achievements.map(a => {
        const done = streak >= a.target;
        return (
          <View key={a.label} style={[styles.milestone, done && styles.milestoneDone]}>
            <View style={[styles.milestoneDot, { backgroundColor: done ? '#ffb800' : '#1a1a1a' }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.milestoneName, done && { color: '#ffb800' }]}>{a.label}</Text>
              <Text style={styles.milestoneSub}>{done ? 'Achieved' : `${a.target - streak} days to go`}</Text>
            </View>
            {done && <Trophy color="#ffb800" size={18} />}
          </View>
        );
      })}

      {/* Share progress button */}
      <Pressable
        style={styles.shareBtn}
        onPress={() => router.push('/(tabs)/profile' as any)}
      >
        <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.shareBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Text style={styles.shareBtnText}>Share My Progress</Text>
        </LinearGradient>
      </Pressable>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  content: { padding: 20, paddingTop: 20, paddingBottom: 120 },

  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#444', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },

  heroCard: {
    borderRadius: 24, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,184,0,0.15)',
    overflow: 'hidden',
  },
  heroInner: { padding: 32, alignItems: 'center' },
  streakBig: {
    fontSize: 96, fontWeight: '900', color: '#ffb800',
    letterSpacing: -4,
    textShadowColor: 'rgba(255,184,0,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  streakUnit: { fontSize: 16, color: '#ffb800', opacity: 0.7, marginBottom: 24, letterSpacing: 2, textTransform: 'uppercase' },
  milestoneRow: { marginBottom: 10 },
  milestoneLabel: { fontSize: 12, color: '#555', textAlign: 'center' },
  progressBg: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: '#ffb800', borderRadius: 2 },

  statsRow: {
    flexDirection: 'row', backgroundColor: '#111',
    borderRadius: 20, padding: 20, marginBottom: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  statBox: { flex: 1, alignItems: 'center', gap: 6 },
  statNum: { fontSize: 20, fontWeight: '900', color: '#fff' },
  statLbl: { fontSize: 10, color: '#444', textTransform: 'uppercase', letterSpacing: 0.5 },
  statDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.07)' },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 12 },

  milestone: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#111', borderRadius: 16, padding: 16,
    marginBottom: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  milestoneDone: { borderColor: 'rgba(255,184,0,0.15)', backgroundColor: 'rgba(255,184,0,0.03)' },
  milestoneDot: { width: 10, height: 10, borderRadius: 5 },
  milestoneName: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 2 },
  milestoneSub: { fontSize: 12, color: '#444' },

  shareBtn: { marginTop: 8, borderRadius: 16, overflow: 'hidden' },
  shareBtnGrad: { padding: 18, alignItems: 'center' },
  shareBtnText: { color: '#000', fontSize: 16, fontWeight: '900' },
});
