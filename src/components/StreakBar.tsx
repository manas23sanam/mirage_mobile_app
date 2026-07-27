import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useGameStore } from '../store/useGameStore';

export default function StreakBar() {
  const { streak, totalXP, level } = useGameStore();
  
  const milestones = [7, 14, 30, 60, 100];
  const nextMilestone = milestones.find(m => m > streak) || 100;
  const progress = Math.min((streak / nextMilestone) * 100, 100);
  
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.streakNum}>{streak}</Text>
        <Text style={styles.streakLbl}>day streak</Text>
      </View>
      <View style={styles.barWrap}>
        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.milestone}>{streak}/{nextMilestone}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.lvlNum}>LV{level}</Text>
        <Text style={styles.xpLbl}>{totalXP.toLocaleString()} XP</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#080808',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 12,
  },
  left: { alignItems: 'center', minWidth: 36 },
  streakNum: { fontSize: 16, fontWeight: '900', color: '#ffb800' },
  streakLbl: { fontSize: 9, color: '#444', letterSpacing: 0.5 },
  barWrap: { flex: 1, gap: 4 },
  barBg: { height: 3, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2 },
  barFill: { height: '100%', backgroundColor: '#ffb800', borderRadius: 2 },
  milestone: { fontSize: 9, color: '#444', textAlign: 'right' },
  right: { alignItems: 'center', minWidth: 48 },
  lvlNum: { fontSize: 13, fontWeight: '900', color: '#00d2ff' },
  xpLbl: { fontSize: 9, color: '#444' },
});
