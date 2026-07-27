import React, { useState, useEffect } from 'react';
import {
  ScrollView, View, Text, StyleSheet, Pressable,
  TextInput, Modal, TouchableOpacity, Alert,
  Dimensions, ImageBackground
} from 'react-native';
import { Svg, Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useProfileStore } from '../../store/useProfileStore';
import { useGameStore, progressToNextLevel } from '../../store/useGameStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { Colors } from '../../theme/colors';

const { width } = Dimensions.get('window');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WORKOUT_OPTIONS = ['Core', 'Legs', 'Shoulders', 'Chest', 'Back', 'Arms', 'Running', 'Walking', 'Rest', 'Yoga'];

const WORKOUT_COLORS: Record<string, string> = {
  Core: '#ffffff',
  Legs: '#ffffff',
  Shoulders: '#ffffff',
  Chest: '#ffffff',
  Back: '#ffffff',
  Arms: '#ffffff',
  Running: '#ffffff',
  Walking: '#ffffff',
  Rest: '#ffffff',
  Yoga: '#ffffff',
};

const RING_R = 68;
const RING_CIRC = 2 * Math.PI * RING_R;
const CAL_GOAL = 100;

export default function Dashboard() {
  const router = useRouter();
  const { name, fullName, fetchProfile, weight, height, age, goal } = useProfileStore();
  const { streak, totalXP, level, dailyCaloriesBurned, dailyCaloriesConsumed, fetchGameStats } = useGameStore();
  const { logs, fetchLogs } = useHistoryStore();
  const { user } = useAuthStore();
  const xpInfo = progressToNextLevel(totalXP);

  const [showProfileSetup, setShowProfileSetup] = useState(false);

  useEffect(() => {
    if (user?.id && !user.id.startsWith('mock-') && user.id !== 'guest') {
      fetchProfile(user.id).then(() => {
        const profileState = useProfileStore.getState();
        if (!profileState.selectedExercises || profileState.selectedExercises.length === 0) {
          router.replace('/(auth)/onboarding');
        } else {
          // Check if profile is incomplete
          if (!profileState.weight || !profileState.height || !profileState.age) {
            setShowProfileSetup(true);
          }
        }
      });
      fetchGameStats();
      fetchLogs(user.id);
    }
  }, [user?.id]);

  const displayName = (name || fullName || 'Athlete').split(' ')[0];
  const burnProgress = Math.min(1, dailyCaloriesBurned / CAL_GOAL);
  const burnOffset = RING_CIRC * (1 - burnProgress);
  const netCalories = dailyCaloriesConsumed - dailyCaloriesBurned;

  // Real data for Weekly activity
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIdx = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const weeklyActivity = [0, 0, 0, 0, 0, 0, 0];
  
  // Find start of this calendar week (Monday)
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - todayIdx);
  
  logs.forEach(log => {
    const logDate = new Date(log.timestamp);
    if (logDate >= startOfWeek) {
      const logDayIdx = logDate.getDay() === 0 ? 6 : logDate.getDay() - 1;
      const cals = Number(log.caloriesBurned || 0);
      // Scale: 500 calories = 100% bar height
      weeklyActivity[logDayIdx] = Math.min(100, weeklyActivity[logDayIdx] + (cals / 5));
    }
  });

  // Weekly plan
  const [weekPlan, setWeekPlan] = useState(
    DAYS.map((d, i) => ({ day: d, task: '' }))
  );
  const [isEditing, setIsEditing] = useState(false);
  const [pickerDay, setPickerDay] = useState<number | null>(null);

  // Invite
  const [invitePhone, setInvitePhone] = useState('');
  const handleSendInvite = () => {
    if (!invitePhone.trim() || invitePhone.trim().length < 10) {
      useAlertStore.getState().showAlert('Invalid Number', 'Please enter a valid 10-digit phone number.');
      return;
    }
    useAlertStore.getState().showAlert('Invite Sent', `Your friend at +91${invitePhone} will receive a link to join MirageFit.`);
    setInvitePhone('');
  };

  // Real data for Recent Workouts
  const recentWorkouts = logs.slice(0, 3).map(log => {
    const logDate = new Date(log.timestamp);
    const diffTime = Math.abs(today.getTime() - logDate.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    let dateStr = logDate.toLocaleDateString();
    if (diffDays === 0) dateStr = 'Today';
    else if (diffDays === 1) dateStr = 'Yesterday';
    else if (diffDays < 7) dateStr = `${diffDays} days ago`;

    return {
      name: log.exerciseName || 'Workout',
      date: dateStr,
      duration: log.sets?.length ? `${log.sets.length * 2} min` : '15 min',
      type: log.category || 'Core',
      kcal: log.caloriesBurned
    };
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >

      {/* â”€â”€ PROFILE SETUP MODAL â”€â”€ */}
      <Modal visible={showProfileSetup} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { fontSize: 24, textAlign: 'center', marginBottom: 8 }]}>Complete Your Profile</Text>
            <Text style={{ color: '#888', textAlign: 'center', marginBottom: 32, fontSize: 14 }}>
              To get the most accurate AI coaching and diet plans, we need your body metrics.
            </Text>
            
            <View style={{ gap: 12 }}>
              <Pressable style={styles.setupBtn} onPress={() => {
                setShowProfileSetup(false);
                router.push('/(tabs)/profile');
              }}>
                <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.setupBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={styles.setupBtnText}>Setup Profile Now</Text>
                </LinearGradient>
              </Pressable>
              
              <Pressable style={styles.setupSkipBtn} onPress={() => setShowProfileSetup(false)}>
                <Text style={styles.setupSkipText}>I'll do it later</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* â”€â”€ HERO: Fitness background + greeting (Nike-style cinematic) â”€â”€ */}
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800' }}
        style={styles.hero}
        imageStyle={{ opacity: 0.07, borderRadius: 24 }}
      >
        <LinearGradient
          colors={['rgba(11,11,11,0.2)', 'rgba(11,11,11,0.95)']}
          style={styles.heroGrad}
        >
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.heroName}>{displayName}</Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>LV {level}</Text>
              <View style={styles.xpBarBg}>
                <View style={[styles.xpBarFill, { width: `${xpInfo.pct}%` }]} />
              </View>
            </View>
          </View>

          <View style={styles.scoreRow}>
            <View style={styles.scoreCard}>
              <Text style={[styles.scoreNum, { color: '#ffb800' }]}>{streak}</Text>
              <Text style={styles.scoreLbl}>Day Streak</Text>
            </View>
            <View style={[styles.scoreCard, styles.scoreCardCenter]}>
              <Text style={[styles.scoreNum, { color: '#00d2ff', fontSize: 32 }]}>
                {Math.round(dailyCaloriesBurned)}
              </Text>
              <Text style={styles.scoreLbl}>Kcal Burned</Text>
            </View>
            <View style={styles.scoreCard}>
              <Text style={[styles.scoreNum, { color: '#00d2ff', fontSize: 18 }]}>
                {totalXP.toLocaleString()}
              </Text>
              <Text style={styles.scoreLbl}>Total XP</Text>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>

      {/* â”€â”€ CALORIE RING (MyFitnessPal-style prominence) â”€â”€ */}
      <View style={styles.ringCard}>
        <View style={styles.ringSection}>
          <Svg width={180} height={180} viewBox="0 0 180 180">
            <Circle cx="90" cy="90" r={RING_R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={14} />
            <Circle
              cx="90" cy="90" r={RING_R}
              fill="none" stroke="#00d2ff" strokeWidth={14}
              strokeDasharray={RING_CIRC}
              strokeDashoffset={burnOffset}
              strokeLinecap="round"
              rotation="-90" origin="90,90"
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.ringVal}>{Math.round(dailyCaloriesBurned)}</Text>
            <Text style={styles.ringGoal}>of {CAL_GOAL}</Text>
            <Text style={styles.ringUnit}>kcal</Text>
          </View>
        </View>

        <View style={styles.ringMeta}>
          <View style={styles.ringMetaBox}>
            <Text style={styles.ringMetaNum}>{Math.round(dailyCaloriesConsumed)}</Text>
            <Text style={styles.ringMetaLbl}>Consumed</Text>
          </View>
          <View style={styles.ringMetaDivider} />
          <View style={styles.ringMetaBox}>
            <Text style={[styles.ringMetaNum, { color: netCalories > 200 ? '#ff4444' : '#fff' }]}>
              {netCalories > 0 ? '+' : ''}{Math.round(netCalories)}
            </Text>
            <Text style={styles.ringMetaLbl}>Net Cal</Text>
          </View>
          <View style={styles.ringMetaDivider} />
          <View style={styles.ringMetaBox}>
            <Text style={styles.ringMetaNum}>{CAL_GOAL - Math.round(dailyCaloriesBurned) > 0 ? CAL_GOAL - Math.round(dailyCaloriesBurned) : 0}</Text>
            <Text style={styles.ringMetaLbl}>Remaining</Text>
          </View>
        </View>
      </View>

      {/* â”€â”€ WEEKLY CHART â”€â”€ */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>This Week</Text>
        <Text style={styles.cardSub}>Activity overview</Text>
        <View style={styles.barChart}>
          {weeklyActivity.map((h, i) => (
            <View key={i} style={styles.barCol}>
              <View style={styles.barTrack}>
                <LinearGradient
                  colors={i === todayIdx ? ['#00d2ff', '#0077aa'] : ['rgba(0,210,255,0.3)', 'rgba(0,210,255,0.08)']}
                  style={[styles.barFill, { height: `${h || 4}%` }]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                />
              </View>
              <Text style={[styles.barLbl, i === todayIdx && { color: '#00d2ff', fontWeight: '800' }]}>
                {DAYS[i].charAt(0)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* â”€â”€ QUICK ACTIONS â”€â”€ */}
      <Text style={styles.sectionTitle}>Quick Start</Text>
      <View style={styles.quickGrid}>
        {[
          { label: 'Exercises', sub: 'Log a workout', color: '#fff', route: '/(hamburger)/exercises' },
          { label: 'Diet Plan', sub: 'Track nutrition', color: '#fff', route: '/(hamburger)/diet' },
          { label: 'Running', sub: 'Start GPS run', color: '#fff', route: '/(tabs)/running' },
          { label: 'Posture AI', sub: 'Check posture', color: '#fff', route: '/(hamburger)/posture' },
        ].map(item => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.75 }]}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={[styles.quickLabel, { color: item.color }]}>{item.label}</Text>
            <Text style={styles.quickSub}>{item.sub}</Text>
          </Pressable>
        ))}
      </View>

      {/* â”€â”€ WEEKLY PLAN â”€â”€ */}
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View>
            <Text style={styles.cardTitle}>Weekly Plan</Text>
            <Text style={styles.cardSub}>Tap a day to update</Text>
          </View>
          <Pressable
            style={[styles.editBtn, isEditing && styles.editBtnActive]}
            onPress={() => setIsEditing(!isEditing)}
          >
            <Text style={[styles.editBtnText, isEditing && { color: '#000' }]}>
              {isEditing ? 'Done' : 'Edit'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.planGrid}>
          {weekPlan.map((item, idx) => (
            <Pressable
              key={idx}
              style={[
                styles.planDay,
                idx === todayIdx && { borderColor: 'rgba(0,210,255,0.3)', backgroundColor: 'rgba(0,210,255,0.04)' },
              ]}
              onPress={() => isEditing && setPickerDay(idx)}
            >
              <Text style={[styles.planDayLabel, idx === todayIdx && { color: '#00d2ff' }]}>
                {item.day}
              </Text>
              <Text style={[styles.planTask, { color: item.task ? (WORKOUT_COLORS[item.task] || '#fff') : '#444' }]} numberOfLines={1}>
                {item.task || '+ Add'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Picker modal */}
      <Modal visible={pickerDay !== null} transparent animationType="slide" onRequestClose={() => setPickerDay(null)}>
        <Pressable style={styles.modalBg} onPress={() => setPickerDay(null)}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>
              {pickerDay !== null ? DAYS[pickerDay] : ''} â€” Choose Activity
            </Text>
            {WORKOUT_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.sheetOpt, weekPlan[pickerDay ?? 0]?.task === opt && styles.sheetOptActive]}
                onPress={() => {
                  if (pickerDay !== null) {
                    const p = [...weekPlan];
                    p[pickerDay].task = opt;
                    setWeekPlan(p);
                    setPickerDay(null);
                  }
                }}
              >
                <View style={[styles.sheetDot, { backgroundColor: WORKOUT_COLORS[opt] || '#374151' }]} />
                <Text style={[styles.sheetOptText, { color: WORKOUT_COLORS[opt] || '#555' }]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* â”€â”€ RECENT WORKOUTS â”€â”€ */}
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <Text style={styles.cardTitle}>Recent Workouts</Text>
          <Text style={styles.viewAll}>View All</Text>
        </View>
        {recentWorkouts.length > 0 ? recentWorkouts.map((w, i) => (
          <View
            key={i}
            style={[styles.workoutRow, i < recentWorkouts.length - 1 && { marginBottom: 16 }]}
          >
            <View style={[styles.workoutDot, { backgroundColor: WORKOUT_COLORS[w.type] || '#00d2ff' }]} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.workoutName}>{w.name}</Text>
              <Text style={styles.workoutMeta}>{w.date} Â· {w.duration}</Text>
            </View>
            <Text style={styles.workoutKcal}>{w.kcal} kcal</Text>
          </View>
        )) : (
          <Text style={{ color: '#555', textAlign: 'center', marginVertical: 20 }}>No recent workouts logged.</Text>
        )}
      </View>

      {/* â”€â”€ RECOVERY INSIGHT (WHOOP-style advisory) â”€â”€ */}
      {logs.length > 0 && (
        <View style={styles.insightCard}>
          <Text style={styles.insightLabel}>Recovery Insight</Text>
          <Text style={styles.insightTitle}>Hamstrings need attention</Text>
          <Text style={styles.insightBody}>
            Not trained in 5+ days. Try{' '}
            <Text style={{ color: '#00d2ff' }}>Posterior Chain Flow</Text> for 15 mins today.
          </Text>
          <View style={styles.insightMuscles}>
            {['Hamstrings', 'Lower Back', 'Calves'].map(m => (
              <View key={m} style={styles.muscleChip}>
                <Text style={styles.muscleChipText}>{m}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* â”€â”€ INVITE â”€â”€ */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Invite a Friend</Text>
        <Text style={styles.cardSub}>Compete together on the leaderboard</Text>
        <View style={styles.phoneRow}>
          <View style={styles.countryCode}>
            <Text style={styles.countryCodeText}>+91</Text>
          </View>
          <TextInput
            style={styles.inviteInput}
            placeholder="Friend's phone number"
            placeholderTextColor="#333"
            keyboardType="phone-pad"
            value={invitePhone}
            onChangeText={setInvitePhone}
            maxLength={10}
          />
        </View>
        <Pressable style={styles.inviteBtn} onPress={handleSendInvite}>
          <LinearGradient colors={['#00d2ff', '#0099cc']} style={styles.inviteGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={styles.inviteBtnText}>Send Invite</Text>
          </LinearGradient>
        </Pressable>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  content: { paddingBottom: 100 },

  // Hero
  hero: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
  },
  heroGrad: { padding: 24, paddingBottom: 20 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 },
  greeting: { fontSize: 13, color: '#555', letterSpacing: 0.3, marginBottom: 4 },
  heroName: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  levelBadge: { alignItems: 'flex-end', backgroundColor: 'rgba(0,210,255,0.08)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(0,210,255,0.12)' },
  levelText: { fontSize: 13, fontWeight: '900', color: '#00d2ff', marginBottom: 6 },
  xpBarBg: { height: 3, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, width: 50 },
  xpBarFill: { height: '100%', backgroundColor: '#00d2ff', borderRadius: 2 },

  // Score cards
  scoreRow: { flexDirection: 'row', gap: 0 },
  scoreCard: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  scoreCardCenter: {},
  scoreNum: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  scoreLbl: { fontSize: 10, color: '#444', marginTop: 4, letterSpacing: 0.5, textTransform: 'uppercase' },

  // Calorie Ring
  ringCard: { marginHorizontal: 16, backgroundColor: Colors.bg1, borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 16 },
  ringSection: { alignItems: 'center', justifyContent: 'center', position: 'relative', marginBottom: 20 },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  ringVal: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: -1 },
  ringGoal: { fontSize: 12, color: '#444', marginTop: 2 },
  ringUnit: { fontSize: 11, color: '#444' },
  ringMeta: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center' },
  ringMetaBox: { alignItems: 'center', flex: 1 },
  ringMetaNum: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 4 },
  ringMetaLbl: { fontSize: 10, color: '#444', textTransform: 'uppercase', letterSpacing: 0.5 },
  ringMetaDivider: { width: 0, height: 32 },

  // Cards
  card: { marginHorizontal: 16, backgroundColor: Colors.bg1, borderRadius: 20, padding: 20, marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 },
  cardSub: { fontSize: 12, color: '#444', marginBottom: 16 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 12, paddingHorizontal: 16 },

  // Weekly Bar Chart
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 6 },
  barCol: { flex: 1, alignItems: 'center' },
  barTrack: { flex: 1, width: '100%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end', marginBottom: 6 },
  barFill: { width: '100%', borderRadius: 6, minHeight: 4 },
  barLbl: { fontSize: 10, color: '#444' },

  // Quick Cards
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, marginBottom: 16 },
  quickCard: { width: (width - 52) / 2, backgroundColor: Colors.bg1, borderRadius: 18, padding: 16, gap: 10 },
  quickAccentBar: { width: 28, height: 3, borderRadius: 2 },
  quickLabel: { fontSize: 15, fontWeight: '800' },
  quickSub: { fontSize: 11, color: '#444' },

  // Weekly Plan
  editBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  editBtnActive: { backgroundColor: '#00d2ff', borderColor: '#00d2ff' },
  editBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  planGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  planDay: { width: (width - 96) / 4, alignItems: 'center', padding: 10, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 14 },
  planDayLabel: { fontSize: 10, color: '#444', textTransform: 'uppercase', marginBottom: 6 },
  planTask: { fontSize: 9, fontWeight: '700', textAlign: 'center' },

  // Modal
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center' },
  sheet: { backgroundColor: Colors.bg1, borderRadius: 28, padding: 24, marginHorizontal: 20, borderWidth: 1, borderColor: '#1a1a1a' },
  sheetHandle: { width: 40, height: 4, backgroundColor: '#222', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 16 },
  sheetOpt: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, marginBottom: 2 },
  sheetOptActive: { backgroundColor: 'rgba(0,210,255,0.08)' },
  sheetDot: { width: 10, height: 10, borderRadius: 5 },
  sheetOptText: { fontSize: 15, fontWeight: '600' },
  
  // Profile Setup Modal Buttons
  setupBtn: { borderRadius: 14, overflow: 'hidden' },
  setupBtnGrad: { padding: 16, alignItems: 'center' },
  setupBtnText: { color: '#000', fontSize: 15, fontWeight: '900' },
  setupSkipBtn: { padding: 14, alignItems: 'center' },
  setupSkipText: { color: '#555', fontSize: 14, fontWeight: '700' },

  // Recent Workouts
  viewAll: { color: '#00d2ff', fontSize: 13, fontWeight: '600' },
  workoutRow: { flexDirection: 'row', alignItems: 'center' },
  workoutDot: { width: 10, height: 10, borderRadius: 5, marginTop: 2 },
  workoutName: { fontSize: 14, fontWeight: '600', color: '#fff', marginBottom: 2 },
  workoutMeta: { fontSize: 11, color: '#444' },
  workoutKcal: { fontSize: 13, fontWeight: '700', color: '#00d2ff' },

  // Recovery Insight
  insightCard: { marginHorizontal: 16, borderRadius: 20, padding: 20, marginBottom: 14, backgroundColor: 'rgba(0,210,255,0.03)' },
  insightLabel: { fontSize: 10, color: '#00d2ff', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8, fontWeight: '700' },
  insightTitle: { fontSize: 18, fontWeight: '900', color: '#fff', marginBottom: 8 },
  insightBody: { fontSize: 13, color: '#666', lineHeight: 20, marginBottom: 14 },
  insightMuscles: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  muscleChip: { paddingHorizontal: 12, paddingVertical: 5, backgroundColor: 'rgba(0,210,255,0.08)', borderRadius: 20 },
  muscleChipText: { color: '#00d2ff', fontSize: 11, fontWeight: '600' },

  // Invite
  phoneRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  countryCode: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14 },
  countryCodeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  inviteInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, color: '#fff', fontSize: 15 },
  inviteBtn: { borderRadius: 12, overflow: 'hidden' },
  inviteGrad: { padding: 16, alignItems: 'center' },
  inviteBtnText: { color: '#000', fontSize: 15, fontWeight: '900' },
});
