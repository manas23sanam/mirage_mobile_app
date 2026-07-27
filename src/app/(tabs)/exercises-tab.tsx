import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useProfileStore } from '../../store/useProfileStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { exercisesData } from '../../data/exercisesData';
import { Colors } from '../../theme/colors';
import { getMETForExercise, calculateCalories, estimateExerciseDuration } from '../../ai/analytics/calorieCalculator';
import { useGameStore } from '../../store/useGameStore';

export default function ExercisesScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { level, weight, updateWeight, selectedExercises } = useProfileStore();
  const { addLog } = useHistoryStore();
  const { addCaloriesBurned } = useGameStore();

  const [selectedGroup, setSelectedGroup] = useState('Chest');
  const [equipmentFilter, setEquipmentFilter] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Manual Logger State
  const [manualExercise, setManualExercise] = useState<any | null>(null);
  const [showLogForm, setShowLogForm] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  
  // Set Tracking State
  const [setsData, setSetsData] = useState<{goal: number, completed: string}[]>([]);
  const [globalWeight, setGlobalWeight] = useState('');
  
  // Profile Weight Prompt State
  const [promptWeight, setPromptWeight] = useState('');
  
  // Summary Data
  const [summaryData, setSummaryData] = useState<any>(null);

  const muscleGroups = ['Chest', 'Back', 'Legs', 'Core', 'Shoulders', 'Arms', 'Mobility'];
  
  const currentExercises = exercisesData.filter(ex => {
    // If user has selected exercises, hide unselected ones
    if (selectedExercises && selectedExercises.length > 0 && !selectedExercises.includes(ex.id)) {
      return false;
    }
    if (ex.muscleGroup !== selectedGroup) return false;
    if (equipmentFilter !== 'All' && ex.equipment !== equipmentFilter) return false;
    return true;
  });

  const openManualLog = (ex: any) => {
    setManualExercise(ex);
    
    // Parse sets e.g., "3x10" or "4x12"
    let parsedSets = 3;
    let parsedReps = 10;
    if (ex.sets) {
      const parts = ex.sets.toLowerCase().split('x');
      if (parts.length === 2) {
        parsedSets = parseInt(parts[0]) || 3;
        parsedReps = parseInt(parts[1]) || 10;
      }
    }
    
    const initialSets = Array(parsedSets).fill(null).map(() => ({
      goal: parsedReps,
      completed: ''
    }));
    
    setSetsData(initialSets);
    setGlobalWeight('');
    setShowLogForm(true);
  };

  const updateSet = (index: number, value: string) => {
    const newSets = [...setsData];
    newSets[index].completed = value;
    setSetsData(newSets);
  };

  const calculateAndLog = async () => {
    if (!weight) return; // Wait for user to input their weight if missing

    let totalSuggested = 0;
    let totalCompleted = 0;
    
    setsData.forEach(s => {
      totalSuggested += s.goal;
      totalCompleted += (parseInt(s.completed) || 0);
    });

    const completionPct = totalSuggested > 0 ? (totalCompleted / totalSuggested) * 100 : 0;
    
    // Auto calculate calories based on completed reps
    const durationMins = estimateExerciseDuration(totalCompleted / setsData.length, setsData.length, true);
    const met = getMETForExercise(manualExercise.id);
    const calories = calculateCalories(met, weight || 70, durationMins);
    
    let volume = 0;
    const weightNum = parseFloat(globalWeight) || 0;
    if (manualExercise.equipment === 'Equipment') {
      volume = weightNum * totalCompleted; // Total volume lifted
    }

    const logData = {
      id: Date.now().toString(),
      userId: user?.id || 'guest',
      exerciseName: manualExercise.name,
      category: manualExercise.muscleGroup,
      equipment: manualExercise.equipment,
      totalSuggestedReps: totalSuggested,
      totalCompletedReps: totalCompleted,
      completionPercentage: completionPct,
      trainingVolume: volume,
      caloriesBurned: calories,
      sets: setsData.map(s => ({ goalReps: s.goal, completedReps: parseInt(s.completed)||0, weight: weightNum })),
      timestamp: new Date().toISOString()
    };

    await addLog(logData);
    
    // Add calories to dashboard (Manual Log = real workout, adds to calorie counter)
    // XP is awarded automatically inside addCaloriesBurned
    if (calories > 0) addCaloriesBurned(calories);

    setSummaryData(logData);
    setShowLogForm(false);
    setShowSummary(true);
  };

  const handleSaveWeight = async () => {
    const w = parseFloat(promptWeight);
    if (w > 0) {
      await updateWeight(user?.id || 'guest', w);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* MANUAL LOG MODAL */}
      {manualExercise && showLogForm && (
        <Modal transparent visible animationType="slide">
          <View style={styles.modalBg}>
            <ScrollView style={styles.modalScroll}>
              <TouchableOpacity style={styles.closeBtn} onPress={() => { setManualExercise(null); setShowLogForm(false); }}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>

              <Text style={styles.modalTitle}>Log {manualExercise.name}</Text>
              <Text style={styles.modalSubtitle}>Suggested: {manualExercise.sets}</Text>

              {/* Weight Prompt if Missing */}
              {!weight && (
                <View style={styles.weightPromptBox}>
                  <Text style={{color: Colors.neon, fontWeight: 'bold', marginBottom: 8}}>We need your weight for Calorie Tracking!</Text>
                  <Text style={styles.label}>Body Weight (kg)</Text>
                  <TextInput style={styles.input} placeholder="e.g. 70" placeholderTextColor={Colors.gray1} value={promptWeight} onChangeText={setPromptWeight} keyboardType="numeric" />
                  <TouchableOpacity style={styles.emeraldBtn} onPress={handleSaveWeight}>
                    <Text style={styles.btnText}>SAVE PROFILE</Text>
                  </TouchableOpacity>
                </View>
              )}

              {weight && (
                <View>
                  {manualExercise.equipment === 'Equipment' && (
                    <View style={{ marginBottom: 20 }}>
                      <Text style={styles.label}>Weight Lifted (kg)</Text>
                      <TextInput style={styles.input} placeholder="e.g. 50" placeholderTextColor={Colors.gray1} value={globalWeight} onChangeText={setGlobalWeight} keyboardType="numeric" />
                    </View>
                  )}

                  {setsData.map((set, idx) => {
                    const isCompleted = set.completed.trim().length > 0;
                    return (
                      <View key={idx} style={[styles.setRow, isCompleted && { borderColor: Colors.emerald, backgroundColor: 'rgba(0, 232, 122, 0.05)' }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.setLabel}>Set {idx + 1}</Text>
                          <Text style={styles.setSub}>Goal: {set.goal} Reps</Text>
                          {isCompleted && (
                            <Text style={{ color: Colors.emerald, fontSize: 12, fontWeight: 'bold', marginTop: 6 }}>✓ Completed</Text>
                          )}
                        </View>
                        <TextInput 
                          style={[styles.repInput, isCompleted && { borderColor: Colors.emerald, color: Colors.emerald }]} 
                          placeholder="Reps" 
                          placeholderTextColor={Colors.gray1}
                          keyboardType="numeric"
                          value={set.completed}
                          onChangeText={(val) => updateSet(idx, val)}
                        />
                      </View>
                    );
                  })}

                  <TouchableOpacity style={styles.emeraldBtn} onPress={calculateAndLog}>
                    <Text style={styles.btnText}>FINISH & CALCULATE</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>
      )}

      {/* SUMMARY MODAL */}
      {showSummary && summaryData && (
        <Modal transparent visible animationType="fade">
          <View style={styles.modalBg}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Workout Complete</Text>
              
              <View style={styles.summaryGrid}>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>COMPLETED</Text>
                  <Text style={styles.summaryValue}>{summaryData.totalCompletedReps} / {summaryData.totalSuggestedReps}</Text>
                </View>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>ACCURACY</Text>
                  <Text style={[styles.summaryValue, {color: Colors.neon}]}>{summaryData.completionPercentage.toFixed(0)}%</Text>
                </View>
                {summaryData.trainingVolume > 0 && (
                  <View style={styles.summaryBox}>
                    <Text style={styles.summaryLabel}>VOLUME</Text>
                    <Text style={styles.summaryValue}>{summaryData.trainingVolume} kg</Text>
                  </View>
                )}
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>CALORIES</Text>
                  <Text style={[styles.summaryValue, {color: Colors.emerald}]}>{summaryData.caloriesBurned.toFixed(1)} kcal</Text>
                </View>
              </View>

              <TouchableOpacity 
                style={{ backgroundColor: '#00d2ff', padding: 18, borderRadius: 16, alignItems: 'center', width: '100%', shadowColor: '#00d2ff', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }} 
                onPress={() => { setShowSummary(false); setManualExercise(null); }}
              >
                <Text style={styles.btnText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      <View style={styles.header}>
        <Text style={styles.title}>Exercise Library</Text>
        <Text style={styles.subtitle}>100+ exercises across all muscle groups.</Text>
      </View>

      <View style={styles.filterContainer}>
        {['All', 'Equipment', 'No Equipment'].map(filter => (
          <TouchableOpacity key={filter} onPress={() => setEquipmentFilter(filter)} style={[styles.filterBtn, equipmentFilter === filter && styles.filterBtnActive]}>
            <Text style={[styles.filterBtnText, equipmentFilter === filter && styles.filterBtnTextActive]}>{filter}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupScroll}>
        {muscleGroups.map(group => (
          <TouchableOpacity key={group} onPress={() => setSelectedGroup(group)} style={[styles.groupBtn, selectedGroup === group && styles.groupBtnActive]}>
            <Text style={[styles.groupBtnText, selectedGroup === group && styles.groupBtnTextActive]}>{group}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.list}>
        {currentExercises.map((ex) => (
          <View key={ex.id} style={styles.card}>
            <Image
              source={typeof ex.video === 'string' ? { uri: ex.video } : ex.video}
              style={styles.cardImg}
            />
            {/* MirageFit watermark */}
            <Text style={styles.logoOverlay}>Mirage<Text style={{color: '#00d2ff'}}>Fit</Text></Text>
            {/* Level badge */}
            {ex.level && (
              <View style={[
                styles.levelBadge,
                ex.level === 'Beginner' && { backgroundColor: 'rgba(0,232,122,0.15)', borderColor: 'rgba(0,232,122,0.4)' },
                ex.level === 'Intermediate' && { backgroundColor: 'rgba(245,158,11,0.15)', borderColor: 'rgba(245,158,11,0.4)' },
                ex.level === 'Advanced' && { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.4)' },
              ]}>
                <Text style={[
                  styles.levelBadgeTxt,
                  ex.level === 'Beginner' && { color: Colors.emerald },
                  ex.level === 'Intermediate' && { color: '#f59e0b' },
                  ex.level === 'Advanced' && { color: '#ef4444' },
                ]}>{ex.level}</Text>
              </View>
            )}
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{ex.name}</Text>
              <Text style={styles.cardTag}>Suggested: {ex.sets} · {ex.metValue} MET</Text>
              {/* Primary + secondary muscle chips */}
              {ex.primaryMuscles && (
                <View style={styles.muscleRow}>
                  {ex.primaryMuscles.map(m => (
                    <View key={m} style={styles.muscleChip}>
                      <Text style={styles.muscleChipTxt}>{m}</Text>
                    </View>
                  ))}
                  {ex.secondaryMuscles?.slice(0, 2).map(m => (
                    <View key={m} style={[styles.muscleChip, styles.muscleChipSec]}>
                      <Text style={[styles.muscleChipTxt, { color: Colors.gray1 }]}>{m}</Text>
                    </View>
                  ))}
                </View>
              )}
              <Text style={styles.cardDesc}>{ex.desc}</Text>
              
              <TouchableOpacity onPress={() => setExpandedId(expandedId === ex.id ? null : ex.id)}>
                <Text style={styles.expandText}>{expandedId === ex.id ? 'Hide Instructions ▲' : 'Read Instructions ▼'}</Text>
              </TouchableOpacity>
              
              {expandedId === ex.id && (
                <View style={styles.instructions}>
                  {ex.instructions.map((inst, i) => (
                    <View key={i} style={styles.instRow}>
                      <View style={styles.instNum}><Text style={styles.instNumTxt}>{i + 1}</Text></View>
                      <Text style={styles.instText}>{inst}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push(`/coach?exercise=${ex.id}`)}>  
                  <Text style={styles.btnText}>Start AI Coach</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => openManualLog(ex)}>
                  <Text style={[styles.btnText, { color: Colors.white }]}>Manual Log</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  header: { alignItems: 'center', marginVertical: 30, paddingHorizontal: 20 },
  title: { fontSize: 32, fontWeight: '800', color: Colors.white, marginBottom: 8 },
  subtitle: { fontSize: 16, color: Colors.gray1 },
  filterContainer: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20, backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 16, padding: 6 },
  filterBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 },
  filterBtnActive: { backgroundColor: Colors.neon },
  filterBtnText: { color: Colors.white, fontWeight: '700' },
  filterBtnTextActive: { color: Colors.bg0 },
  groupScroll: { paddingHorizontal: 20, marginBottom: 20, maxHeight: 60 },
  groupBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: Colors.surface, marginRight: 10 },
  groupBtnActive: { backgroundColor: 'rgba(0,191,255,0.1)' },
  groupBtnText: { color: Colors.white },
  groupBtnTextActive: { color: Colors.neon, fontWeight: 'bold' },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  card: { backgroundColor: Colors.surface, borderRadius: 24, marginBottom: 20, overflow: 'hidden' },
  cardImg: { width: '100%', height: 200, opacity: 0.8 },
  cardContent: { padding: 20 },
  cardTitle: { fontSize: 24, color: Colors.white, marginBottom: 8, fontWeight: 'bold' },
  cardTag: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 8, backgroundColor: Colors.surface2, borderRadius: 8, color: Colors.gray1, fontSize: 12, marginBottom: 12 },
  cardDesc: { color: Colors.gray1, marginBottom: 16, lineHeight: 22 },
  expandText: { color: Colors.emerald, fontWeight: 'bold', marginBottom: 16 },
  instructions: { backgroundColor: 'rgba(0,0,0,0.2)', padding: 16, borderRadius: 12, marginBottom: 16 },
  instText: { color: Colors.gray1, marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10, paddingTop: 16 },
  primaryBtn: { flex: 1, backgroundColor: Colors.neon, padding: 18, borderRadius: 16, alignItems: 'center', shadowColor: Colors.neon, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  secondaryBtn: { flex: 1, backgroundColor: Colors.bg1, padding: 18, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: Colors.border2 },
  emeraldBtn: { backgroundColor: Colors.emerald, padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 32, shadowColor: Colors.emerald, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  btnText: { color: '#000', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  
  // Modal Styles
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalScroll: { width: '100%', maxWidth: 400, backgroundColor: Colors.bg1, padding: 32, borderRadius: 28, maxHeight: '85%', borderWidth: 1, borderColor: Colors.border },
  modalContent: { width: '100%', maxWidth: 400, backgroundColor: Colors.bg1, padding: 32, borderRadius: 28, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  closeBtn: { position: 'absolute', top: 0, right: 0, zIndex: 10, padding: 8 },
  closeBtnText: { color: Colors.gray1, fontSize: 24, fontWeight: '600' },
  modalTitle: { fontSize: 26, color: Colors.white, fontWeight: '900', marginBottom: 6, marginTop: 16, letterSpacing: -0.5 },
  modalSubtitle: { color: Colors.neon, fontWeight: '600', marginBottom: 32, fontSize: 15 },
  
  weightPromptBox: { backgroundColor: Colors.surface, padding: 24, borderRadius: 16, marginBottom: 24, borderWidth: 1, borderColor: Colors.border2 },
  label: { color: Colors.gray1, alignSelf: 'flex-start', marginBottom: 8, marginTop: 12, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { width: '100%', backgroundColor: Colors.bg0, color: Colors.white, padding: 16, borderRadius: 16, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  
  setRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg0, padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  setLabel: { color: Colors.white, fontWeight: '800', fontSize: 16 },
  setSub: { color: Colors.gray1, fontSize: 13, marginTop: 4, fontWeight: '500' },
  repInput: { width: 90, backgroundColor: Colors.bg1, color: Colors.white, padding: 14, borderRadius: 12, fontSize: 18, textAlign: 'center', fontWeight: '800', borderWidth: 1, borderColor: Colors.border2 },
  
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, width: '100%', marginBottom: 32 },
  summaryBox: { width: '47%', backgroundColor: Colors.bg0, padding: 20, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  summaryLabel: { color: Colors.gray1, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 12 },
  summaryValue: { color: Colors.white, fontSize: 24, fontWeight: '900' },
  
  logoOverlay: { position: 'absolute', top: 12, left: 16, fontSize: 18, fontWeight: '900', color: Colors.white, fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: {width: 1, height: 1}, textShadowRadius: 2 },

  // Level badge
  levelBadge: { position: 'absolute', top: 12, right: 16, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  levelBadgeTxt: { fontSize: 11, fontWeight: '800' },

  // Muscle chips
  muscleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  muscleChip: { backgroundColor: 'rgba(0,210,255,0.1)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,210,255,0.25)', paddingHorizontal: 8, paddingVertical: 3 },
  muscleChipSec: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)' },
  muscleChipTxt: { color: Colors.neon, fontSize: 11, fontWeight: '600' },

  // Numbered instructions
  instRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  instNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,210,255,0.12)', alignItems: 'center', justifyContent: 'center', marginRight: 10, marginTop: 1, flexShrink: 0 },
  instNumTxt: { color: Colors.neon, fontSize: 11, fontWeight: '800' },
});
