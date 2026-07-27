import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Modal, TextInput
} from 'react-native';
import { useRouter } from 'expo-router';
import { yogaData, YogaAsana } from '../../data/yogaData';
import { Colors } from '../../theme/colors';
import { useProfileStore } from '../../store/useProfileStore';
import { useGameStore } from '../../store/useGameStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { calculateYogaCalories } from '../../ai/analytics/calorieCalculator';

const CATEGORIES = ['All', 'Standing', 'Seated', 'Backbend', 'Twist', 'Hip Opener', 'Core/Arm Balance', 'Inversion', 'Restorative'];
const LEVEL_COLORS: Record<string, string> = {
  Beginner: Colors.emerald,
  Intermediate: '#f59e0b',
  Advanced: '#ef4444',
};
const MET_LABEL: Record<number, string> = {
  2.5: 'Gentle · 2.5 MET',
  3.5: 'Moderate · 3.5 MET',
  4.0: 'Power · 4.0 MET',
};

export default function YogaScreen() {
  const router = useRouter();
  const { weight } = useProfileStore();
  const { addCaloriesBurned } = useGameStore();
  const { user } = useAuthStore();
  const { addLog } = useHistoryStore();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logPose, setLogPose] = useState<YogaAsana | null>(null);
  const [sets, setSets] = useState('3');
  const [promptWeight, setPromptWeight] = useState('');
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState<any>(null);

  const filtered = selectedCategory === 'All'
    ? yogaData
    : yogaData.filter(y => y.category === selectedCategory);

  const handleLog = async () => {
    if (!logPose) return;
    const userWeight = weight || parseFloat(promptWeight) || 70;
    const setsNum = parseInt(sets) || 3;
    const calories = calculateYogaCalories(userWeight, logPose.holdDuration, setsNum, logPose.metValue);

    addCaloriesBurned(calories);
    
    if (user?.id) {
      await addLog({
        id: `yoga-${Date.now()}`,
        userId: user.id,
        exerciseName: logPose.name,
        category: 'Yoga',
        equipment: 'Bodyweight',
        totalSuggestedReps: setsNum,
        totalCompletedReps: setsNum,
        completionPercentage: 100,
        trainingVolume: logPose.holdDuration, // store hold duration as volume
        caloriesBurned: calories,
        sets: [{ goalReps: logPose.holdDuration, completedReps: logPose.holdDuration }],
        timestamp: new Date().toISOString()
      });
    }

    setSummaryData({ pose: logPose, sets: setsNum, calories });
    setLogPose(null);
    setShowSummary(true);
  };

  return (
    <View style={styles.container}>
      {/* Log Modal */}
      <Modal visible={!!logPose} animationType="slide" transparent onRequestClose={() => setLogPose(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {logPose && (
              <>
                {logPose.image ? (
                  <Image source={{ uri: logPose.image }} style={styles.modalImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.modalImage, { justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: Colors.gray1 }}>Image not available</Text>
                  </View>
                )}
                <Text style={styles.modalTitle}>{logPose.name}</Text>
                <Text style={styles.modalSanskrit}>{logPose.sanskritName}</Text>
                <View style={styles.modalMeta}>
                  <Text style={styles.metChip}>{MET_LABEL[logPose.metValue] ?? `${logPose.metValue} MET`}</Text>
                  <Text style={styles.holdChip}>Hold {logPose.holdDuration}s</Text>
                </View>

                {!weight && (
                  <View style={styles.weightBox}>
                    <Text style={styles.weightLabel}>Your weight (kg)</Text>
                    <TextInput
                      style={styles.weightInput}
                      placeholder="e.g. 70"
                      placeholderTextColor={Colors.gray1}
                      keyboardType="numeric"
                      value={promptWeight}
                      onChangeText={setPromptWeight}
                    />
                  </View>
                )}

                <Text style={styles.setsLabel}>Number of Rounds</Text>
                <View style={styles.stepperRow}>
                  <TouchableOpacity style={styles.stepperBtn} onPress={() => setSets(s => String(Math.max(1, parseInt(s || '1') - 1)))}>
                    <Text style={styles.stepperTxt}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepperVal}>{sets}</Text>
                  <TouchableOpacity style={styles.stepperBtn} onPress={() => setSets(s => String(parseInt(s || '1') + 1))}>
                    <Text style={styles.stepperTxt}>+</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setLogPose(null)}>
                    <Text style={styles.cancelTxt}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.confirmBtn} onPress={handleLog}>
                    <Text style={styles.confirmTxt}>Log Session</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Summary Modal */}
      <Modal visible={showSummary} animationType="fade" transparent onRequestClose={() => setShowSummary(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center', paddingVertical: 40 }]}>
            <Text style={styles.summaryEmoji}>🧘</Text>
            <Text style={styles.summaryTitle}>Session Complete</Text>
            {summaryData && (
              <>
                <Text style={styles.summaryName}>{summaryData.pose.name}</Text>
                <View style={styles.summaryGrid}>
                  <View style={styles.summaryBox}>
                    <Text style={styles.summaryVal}>{summaryData.sets}</Text>
                    <Text style={styles.summaryLbl}>Rounds</Text>
                  </View>
                  <View style={styles.summaryBox}>
                    <Text style={[styles.summaryVal, { color: Colors.emerald }]}>
                      {summaryData.calories.toFixed(1)}
                    </Text>
                    <Text style={styles.summaryLbl}>kcal Burned</Text>
                  </View>
                </View>
              </>
            )}
            <TouchableOpacity style={styles.confirmBtn} onPress={() => setShowSummary(false)}>
              <Text style={styles.confirmTxt}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Yoga Studio</Text>
          <Text style={styles.subtitle}>60 poses across 8 styles</Text>
        </View>

        {/* Category filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.catBtn, selectedCategory === cat && styles.catBtnActive]}
            >
              <Text style={[styles.catTxt, selectedCategory === cat && styles.catTxtActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Pose count */}
        <Text style={styles.countLabel}>{filtered.length} poses</Text>

        {/* Pose list */}
        {filtered.map(pose => (
          <View key={pose.id} style={styles.card}>
            {pose.image ? (
              <Image source={{ uri: pose.image }} style={styles.cardImage} resizeMode="cover" />
            ) : (
              <View style={[styles.cardImage, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: Colors.gray1 }}>Image not available</Text>
              </View>
            )}

            {/* Badges */}
            <View style={styles.badgeRow}>
              <View style={[styles.levelBadge, { backgroundColor: LEVEL_COLORS[pose.level] + '22', borderColor: LEVEL_COLORS[pose.level] + '55' }]}>
                <Text style={[styles.levelTxt, { color: LEVEL_COLORS[pose.level] }]}>{pose.level}</Text>
              </View>
              <View style={styles.metBadge}>
                <Text style={styles.metBadgeTxt}>{pose.metValue} MET</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              <Text style={styles.cardName}>{pose.name}</Text>
              <Text style={styles.cardSanskrit}>{pose.sanskritName}</Text>

              {/* Target muscles */}
              <View style={styles.muscleRow}>
                {pose.targetedBodyParts.slice(0, 3).map(m => (
                  <View key={m} style={styles.muscleChip}>
                    <Text style={styles.muscleChipTxt}>{m}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.holdInfo}>Hold {pose.holdDuration}s · {pose.category}</Text>
              <Text style={styles.cardBenefits} numberOfLines={2}>{pose.benefits}</Text>

              {/* Instructions toggle */}
              <TouchableOpacity onPress={() => setExpandedId(expandedId === pose.id ? null : pose.id)}>
                <Text style={styles.toggleTxt}>
                  {expandedId === pose.id ? 'Hide Instructions ▲' : 'View Instructions ▼'}
                </Text>
              </TouchableOpacity>

              {expandedId === pose.id && (
                <View style={styles.instructionBox}>
                  {pose.instructions.map((step, i) => (
                    <View key={i} style={styles.stepRow}>
                      <View style={styles.stepNum}>
                        <Text style={styles.stepNumTxt}>{i + 1}</Text>
                      </View>
                      <Text style={styles.stepTxt}>{step}</Text>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity style={styles.logBtn} onPress={() => { setSets('3'); setLogPose(pose); }}>
                <Text style={styles.logBtnTxt}>Log Session</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  scroll: { paddingBottom: 100 },

  header: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 16 },
  title: { fontSize: 32, fontWeight: '900', color: Colors.white, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: Colors.gray1, marginTop: 4 },

  categoryScroll: { paddingHorizontal: 16, marginBottom: 8, maxHeight: 52 },
  catBtn: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: Colors.surface, marginRight: 8, borderWidth: 1, borderColor: Colors.border,
  },
  catBtnActive: { backgroundColor: 'rgba(0,210,255,0.12)', borderColor: Colors.neon },
  catTxt: { color: Colors.gray1, fontWeight: '600', fontSize: 13 },
  catTxtActive: { color: Colors.neon },

  countLabel: { color: Colors.gray1, fontSize: 13, paddingHorizontal: 20, marginBottom: 12 },

  card: {
    marginHorizontal: 16, marginBottom: 20,
    backgroundColor: Colors.bg1, borderRadius: 20,
    overflow: 'hidden', borderWidth: 1, borderColor: Colors.border,
  },
  cardImage: { width: '100%', height: 180, backgroundColor: Colors.surface },
  badgeRow: {
    position: 'absolute', top: 12, left: 12, right: 12,
    flexDirection: 'row', gap: 8,
  },
  levelBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1,
  },
  levelTxt: { fontSize: 11, fontWeight: '700' },
  metBadge: {
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  metBadgeTxt: { color: Colors.white, fontSize: 11, fontWeight: '700' },

  cardContent: { padding: 16 },
  cardName: { fontSize: 20, fontWeight: '800', color: Colors.white, marginBottom: 2 },
  cardSanskrit: { fontSize: 13, color: Colors.neon, fontStyle: 'italic', marginBottom: 10 },
  muscleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  muscleChip: {
    backgroundColor: 'rgba(0,210,255,0.08)', borderRadius: 8, borderWidth: 1,
    borderColor: 'rgba(0,210,255,0.2)', paddingHorizontal: 8, paddingVertical: 3,
  },
  muscleChipTxt: { color: Colors.gray1, fontSize: 11, fontWeight: '600' },
  holdInfo: { color: Colors.gray1, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  cardBenefits: { color: Colors.gray1, fontSize: 13, lineHeight: 18, marginBottom: 10 },
  toggleTxt: { color: Colors.neon, fontSize: 13, fontWeight: '600', marginBottom: 10 },

  instructionBox: { backgroundColor: Colors.bg0, borderRadius: 12, padding: 12, marginBottom: 12 },
  stepRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-start' },
  stepNum: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: 'rgba(0,210,255,0.12)', alignItems: 'center',
    justifyContent: 'center', marginRight: 10, marginTop: 1, flexShrink: 0,
  },
  stepNumTxt: { color: Colors.neon, fontSize: 11, fontWeight: '800' },
  stepTxt: { color: Colors.white, fontSize: 13, lineHeight: 19, flex: 1 },

  logBtn: {
    backgroundColor: 'rgba(0,210,255,0.1)', borderWidth: 1, borderColor: 'rgba(0,210,255,0.3)',
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
  },
  logBtnTxt: { color: Colors.neon, fontWeight: '700', fontSize: 14 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.bg1, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40,
  },
  modalImage: { width: '100%', height: 180, borderRadius: 16, marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: Colors.white, marginBottom: 2 },
  modalSanskrit: { fontSize: 14, color: Colors.neon, fontStyle: 'italic', marginBottom: 12 },
  modalMeta: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  metChip: {
    backgroundColor: 'rgba(0,210,255,0.1)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5,
    color: Colors.neon, fontWeight: '700', fontSize: 12,
  },
  holdChip: {
    backgroundColor: Colors.surface, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5,
    color: Colors.gray1, fontWeight: '700', fontSize: 12,
  },
  weightBox: { marginBottom: 16 },
  weightLabel: { color: Colors.gray1, fontSize: 13, marginBottom: 6 },
  weightInput: {
    backgroundColor: Colors.bg0, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 14, color: Colors.white, fontSize: 16,
  },
  setsLabel: { color: Colors.gray1, fontSize: 14, fontWeight: '600', marginBottom: 10 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  stepperBtn: {
    width: 44, height: 44, backgroundColor: Colors.surface, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  stepperTxt: { color: Colors.white, fontSize: 22, fontWeight: '700' },
  stepperVal: { flex: 1, textAlign: 'center', fontSize: 24, fontWeight: '800', color: Colors.white },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center',
  },
  cancelTxt: { color: Colors.gray1, fontWeight: '700' },
  confirmBtn: {
    flex: 1, backgroundColor: Colors.neon, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center',
  },
  confirmTxt: { color: '#000', fontWeight: '800', fontSize: 15 },

  // Summary
  summaryEmoji: { fontSize: 48, marginBottom: 8 },
  summaryTitle: { fontSize: 24, fontWeight: '800', color: Colors.white, marginBottom: 4 },
  summaryName: { fontSize: 15, color: Colors.gray1, marginBottom: 24 },
  summaryGrid: { flexDirection: 'row', gap: 20, marginBottom: 28 },
  summaryBox: { alignItems: 'center' },
  summaryVal: { fontSize: 32, fontWeight: '900', color: Colors.white },
  summaryLbl: { fontSize: 12, color: Colors.gray1, marginTop: 4 },
});
