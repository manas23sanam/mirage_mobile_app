import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  TextInput, ImageBackground, Alert, Platform
} from 'react-native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../../store/useGameStore';
import { useProfileStore } from '../../store/useProfileStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';

// ---------- helpers ----------
const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const haversineKm = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

// ---------- types ----------
type RunMode = 'lets_run' | 'sprint' | 'custom';

export default function RunningHub() {
  const { addCaloriesBurned } = useGameStore();
  const { weight } = useProfileStore();
  const { user } = useAuthStore();
  const { logs, addLog } = useHistoryStore();

  // GPS
  const [gpsStatus, setGpsStatus] = useState<'searching' | 'connected' | 'denied'>('searching');
  const lastCoord = useRef<{ lat: number; lon: number } | null>(null);
  const locationSub = useRef<Location.LocationSubscription | null>(null);

  // Run state
  const [mode, setMode] = useState<RunMode>('lets_run');
  const [targetDistance, setTargetDistance] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [challengeDone, setChallengeDone] = useState(false);

  // Metrics
  const [distance, setDistance] = useState(0);
  const [calories, setCalories] = useState(0);
  const [time, setTime] = useState(0);
  const caloriesRef = useRef(0);

  // Pace
  const livePace = isTracking && distance > 0 ? (time / 60) / distance : 0;
  const paceStr = livePace > 0
    ? `${Math.floor(livePace)}:${String(Math.floor((livePace % 1) * 60)).padStart(2, '0')}`
    : '--:--';

  // ---------- GPS setup ----------
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsStatus('denied');
        return;
      }
      setGpsStatus('connected');
    })();
    return () => { locationSub.current?.remove(); };
  }, []);

  // ---------- Timer ----------
  useEffect(() => {
    if (!isTracking || challengeDone) return;
    const t = setInterval(() => {
      setTime(p => p + 1);
      const w = weight || 70;
      const inc = (8 * 3.5 * w / 200) / 60;
      setCalories(p => { caloriesRef.current = p + inc; return p + inc; });
    }, 1000);
    return () => clearInterval(t);
  }, [isTracking, challengeDone]);

  // ---------- GPS tracking ----------
  const startGpsTracking = async () => {
    if (gpsStatus !== 'connected') return;
    lastCoord.current = null;
    locationSub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 5 },
      (loc) => {
        const cur = { lat: loc.coords.latitude, lon: loc.coords.longitude };
        if (lastCoord.current) {
          const delta = haversineKm(lastCoord.current, cur);
          setDistance(prev => {
            const next = prev + delta;
            if (targetDistance && next >= targetDistance) {
              finishRun(caloriesRef.current);
              setChallengeDone(true);
            }
            return next;
          });
        }
        lastCoord.current = cur;
      }
    );
  };

  const stopGpsTracking = () => {
    locationSub.current?.remove();
    locationSub.current = null;
  };

  // ---------- countdown ----------
  useEffect(() => {
    if (countdown === null || countdown <= 0) {
      if (countdown === 0) {
        setCountdown(null);
        setIsTracking(true);
        startGpsTracking();
      }
      return;
    }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  // ---------- actions ----------
  const finishRun = async (burned?: number) => {
    stopGpsTracking();
    setIsTracking(false);
    const kcal = Math.floor(burned ?? caloriesRef.current);
    if (kcal > 0) {
      addCaloriesBurned(kcal);
      
      // Save log to backend via HistoryStore
      if (user?.id) {
        await addLog({
          id: `run-${Date.now()}`,
          userId: user.id,
          exerciseName: 'Running',
          category: 'Cardio',
          equipment: mode,
          totalSuggestedReps: 0,
          totalCompletedReps: 0,
          completionPercentage: 100,
          trainingVolume: distance, // Store distance km in volume
          caloriesBurned: kcal,
          sets: [{ goalReps: time, completedReps: time, weight: distance }], // Store time in reps
          timestamp: new Date().toISOString()
        });
      }

      useAlertStore.getState().showAlert('Run Complete', `${kcal} kcal burned  ·  ${(kcal * 5).toLocaleString()} XP earned`);
    }
  };

  const startRun = () => {
    caloriesRef.current = 0;
    setHasStarted(true);
    if (mode === 'lets_run') {
      setIsTracking(true);
      startGpsTracking();
    } else {
      setCountdown(3);
    }
  };

  const selectMode = (m: RunMode, dist?: number) => {
    setMode(m);
    setTargetDistance(dist ?? null);
    resetRun();
  };

  const resetRun = () => {
    stopGpsTracking();
    setDistance(0); setCalories(0); setTime(0);
    caloriesRef.current = 0;
    setHasStarted(false); setIsTracking(false);
    setCountdown(null); setChallengeDone(false);
  };

  const runHistory = logs
    .filter(log => log.category === 'Cardio' && log.exerciseName === 'Running')
    .map(log => {
      const distanceKm = log.trainingVolume || 0;
      const timeSec = log.sets?.[0]?.completedReps || 0;
      let effect = 'Endurance';
      if (log.equipment === 'sprint') effect = 'Sprint';
      else if (log.equipment === 'custom') effect = 'Tempo';
      
      // format date as "Today" or "Yesterday" or "Jun 27"
      const date = new Date(log.timestamp);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (date.toDateString() === today.toDateString()) dateStr = 'Today';
      else if (date.toDateString() === yesterday.toDateString()) dateStr = 'Yesterday';

      return {
        id: log.id,
        date: dateStr,
        distance: distanceKm >= 1 ? `${distanceKm.toFixed(2)} km` : `${Math.round(distanceKm * 1000)} m`,
        time: formatTime(timeSec),
        calories: Math.floor(log.caloriesBurned),
        effect
      };
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Running</Text>
        <Text style={styles.subtitle}>Track your run with live GPS</Text>
      </View>

      {/* Mode tabs */}
      <View style={styles.modeTabs}>
        {([
          { key: 'lets_run', label: "Let's Run" },
          { key: 'sprint', label: 'Sprint' },
          { key: 'custom', label: 'Custom' },
        ] as { key: RunMode; label: string }[]).map(m => (
          <Pressable
            key={m.key}
            style={[styles.modeTab, mode === m.key && styles.modeTabActive]}
            onPress={() => selectMode(m.key)}
          >
            <Text style={[styles.modeTabText, mode === m.key && styles.modeTabTextActive]}>
              {m.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Sprint distance buttons */}
      {mode === 'sprint' && (
        <View style={styles.sprintRow}>
          {[{ d: 0.1, l: '100m' }, { d: 0.2, l: '200m' }, { d: 0.4, l: '400m' }].map(s => (
            <Pressable
              key={s.d}
              style={[styles.sprintBtn, targetDistance === s.d && styles.sprintBtnActive]}
              onPress={() => { setTargetDistance(s.d); resetRun(); }}
            >
              <Text style={[styles.sprintBtnText, targetDistance === s.d && { color: '#000' }]}>{s.l}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Custom distance input */}
      {mode === 'custom' && (
        <View style={styles.customRow}>
          <TextInput
            style={styles.customInput}
            placeholder="Distance in km"
            placeholderTextColor="#444"
            keyboardType="numeric"
            value={customInput}
            onChangeText={setCustomInput}
          />
          <Pressable
            style={styles.customSetBtn}
            onPress={() => { const v = parseFloat(customInput); if (v > 0) setTargetDistance(v); }}
          >
            <Text style={styles.customSetText}>Set</Text>
          </Pressable>
        </View>
      )}

      {/* Map / Tracker panel */}
      <View style={styles.mapContainer}>
        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800' }}
          style={styles.mapBg}
          imageStyle={{ opacity: 0.18 }}
        >
          {/* GPS status bar */}
          <View style={styles.gpsBadge}>
            <View style={[
              styles.gpsDot,
              { backgroundColor: gpsStatus === 'connected' ? '#00d2ff' : gpsStatus === 'denied' ? '#ff4444' : '#888' }
            ]} />
            <Text style={styles.gpsText}>
              {gpsStatus === 'connected' ? 'GPS Connected' : gpsStatus === 'denied' ? 'GPS Denied' : 'Acquiring GPS...'}
            </Text>
          </View>

          {/* Countdown */}
          {countdown !== null && (
            <View style={styles.countdownOverlay}>
              <Text style={styles.countdownText}>{countdown}</Text>
            </View>
          )}

          {/* Challenge complete */}
          {challengeDone && (
            <View style={styles.completeOverlay}>
              <Text style={styles.completeLabel}>COMPLETE</Text>
              <Text style={styles.completeTitle}>{distance >= 1 ? `${distance.toFixed(2)} km` : `${Math.round(distance * 1000)} m`}</Text>
              <View style={styles.completeStats}>
                <View style={styles.completeStat}>
                  <Text style={styles.completeStatVal}>{formatTime(time)}</Text>
                  <Text style={styles.completeStatLbl}>TIME</Text>
                </View>
                <View style={styles.completeStat}>
                  <Text style={styles.completeStatVal}>{Math.floor(calories)}</Text>
                  <Text style={styles.completeStatLbl}>KCAL</Text>
                </View>
                <View style={styles.completeStat}>
                  <Text style={styles.completeStatVal}>{paceStr}</Text>
                  <Text style={styles.completeStatLbl}>PACE</Text>
                </View>
              </View>
              <Pressable style={styles.resetBtn} onPress={resetRun}>
                <Text style={styles.resetBtnText}>Run Again</Text>
              </Pressable>
            </View>
          )}

          {/* Start button when not started */}
          {!hasStarted && !challengeDone && (
            <View style={styles.startOverlay}>
              {targetDistance && (
                <Text style={styles.targetLabel}>
                  Target: {targetDistance >= 1 ? `${targetDistance} km` : `${targetDistance * 1000} m`}
                </Text>
              )}
              <Pressable style={styles.startBtn} onPress={startRun}>
                <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.startBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Text style={styles.startBtnText}>
                    {mode === 'lets_run' ? "Let's Run" : 'Start Challenge'}
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          )}

          {/* Active run â€” Finish button */}
          {isTracking && !challengeDone && (
            <View style={styles.finishRow}>
              <Pressable style={styles.finishBtn} onPress={() => finishRun()}>
                <Text style={styles.finishBtnText}>Stop Run</Text>
              </Pressable>
            </View>
          )}

          {/* Progress bar for challenges */}
          {targetDistance && hasStarted && !challengeDone && (
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.min((distance / targetDistance) * 100, 100)}%` }]} />
            </View>
          )}
        </ImageBackground>

        {/* Live metrics grid */}
        <View style={styles.metrics}>
          {[
            { label: 'DISTANCE', value: `${distance.toFixed(2)} km` },
            { label: 'PACE', value: paceStr },
            { label: 'CALORIES', value: String(Math.floor(calories)) },
            { label: 'TIME', value: formatTime(time) },
          ].map(m => (
            <View key={m.label} style={styles.metricBox}>
              <Text style={styles.metricLabel}>{m.label}</Text>
              <Text style={styles.metricValue}>{m.value}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* History */}
      <Text style={styles.sectionTitle}>History</Text>
      {runHistory.length > 0 ? (
        runHistory.map(r => (
          <View key={r.id} style={styles.historyCard}>
            <View>
              <Text style={styles.historyDist}>{r.distance}</Text>
              <Text style={styles.historyDate}>{r.date}</Text>
            </View>
            <View style={styles.historyRight}>
              <Text style={styles.historyTime}>{r.time}</Text>
              <Text style={styles.historyKcal}>{r.calories} kcal</Text>
            </View>
            <View style={[styles.historyTag, { borderColor: '#00d2ff' }]}>
              <Text style={[styles.historyTagText, { color: '#00d2ff' }]}>{r.effect}</Text>
            </View>
          </View>
        ))
      ) : (
        <View style={styles.emptyHistory}>
          <Text style={styles.emptyHistoryText}>No runs yet. Hit the road!</Text>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  content: { padding: 20, paddingTop: 20, paddingBottom: 100 },

  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#444', marginTop: 4, letterSpacing: 0.3, textTransform: 'uppercase' },

  // Mode tabs
  modeTabs: { flexDirection: 'row', backgroundColor: '#0d0d0d', borderRadius: 14, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: '#1a1a1a' },
  modeTab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  modeTabActive: { backgroundColor: '#00d2ff' },
  modeTabText: { color: '#555', fontSize: 13, fontWeight: '700' },
  modeTabTextActive: { color: '#000' },

  // Sprint buttons
  sprintRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  sprintBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#1a1a1a', alignItems: 'center', backgroundColor: '#0d0d0d' },
  sprintBtnActive: { backgroundColor: '#00d2ff', borderColor: '#00d2ff' },
  sprintBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Custom distance
  customRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  customInput: { flex: 1, backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a', borderRadius: 10, padding: 12, color: '#fff', fontSize: 14 },
  customSetBtn: { backgroundColor: '#00d2ff', borderRadius: 10, paddingHorizontal: 20, justifyContent: 'center' },
  customSetText: { color: '#000', fontWeight: '800', fontSize: 14 },

  // Map / tracker
  mapContainer: { borderRadius: 20, overflow: 'hidden', marginBottom: 28, borderWidth: 1, borderColor: '#1a1a1a' },
  mapBg: { width: '100%', height: 320, backgroundColor: '#0a0a0a', justifyContent: 'center' },

  gpsBadge: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  gpsDot: { width: 7, height: 7, borderRadius: 4 },
  gpsText: { color: '#fff', fontSize: 11, fontWeight: '600' },

  countdownOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  countdownText: { fontSize: 96, fontWeight: '900', color: '#00d2ff' },

  completeOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  completeLabel: { fontSize: 11, letterSpacing: 3, color: '#00d2ff', marginBottom: 8, textTransform: 'uppercase' },
  completeTitle: { fontSize: 40, fontWeight: '900', color: '#fff', marginBottom: 24 },
  completeStats: { flexDirection: 'row', gap: 32, marginBottom: 28 },
  completeStat: { alignItems: 'center' },
  completeStatVal: { fontSize: 22, fontWeight: '800', color: '#fff' },
  completeStatLbl: { fontSize: 10, color: '#555', marginTop: 4, letterSpacing: 1 },
  resetBtn: { borderWidth: 1, borderColor: '#333', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 20 },
  resetBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  startOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', gap: 16 },
  targetLabel: { color: '#fff', fontSize: 18, fontWeight: '700' },
  startBtn: { borderRadius: 50, overflow: 'hidden' },
  startBtnGrad: { paddingVertical: 18, paddingHorizontal: 48 },
  startBtnText: { color: '#000', fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },

  finishRow: { position: 'absolute', bottom: 16, alignSelf: 'center', width: '100%', alignItems: 'center' },
  finishBtn: { backgroundColor: 'rgba(255,68,68,0.15)', borderWidth: 1, borderColor: '#ff4444', paddingHorizontal: 32, paddingVertical: 11, borderRadius: 20 },
  finishBtnText: { color: '#ff4444', fontWeight: '800', fontSize: 14 },

  progressBar: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.05)' },
  progressFill: { height: '100%', backgroundColor: '#00d2ff' },

  metrics: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#0d0d0d' },
  metricBox: { width: '50%', padding: 18, borderTopWidth: 1, borderColor: '#1a1a1a' },
  metricLabel: { fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 4 },
  metricValue: { fontSize: 24, fontWeight: '800', color: '#fff' },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 12 },

  historyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#0d0d0d', padding: 16, borderRadius: 14, marginBottom: 10, borderWidth: 1, borderColor: '#1a1a1a' },
  historyDist: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 },
  historyDate: { fontSize: 12, color: '#444' },
  historyRight: { alignItems: 'center' },
  historyTime: { fontSize: 16, fontWeight: '700', color: '#fff' },
  historyKcal: { fontSize: 12, color: '#444' },
  historyTag: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  historyTagText: { fontSize: 11, fontWeight: '700' },

  emptyHistory: { padding: 24, backgroundColor: '#0d0d0d', borderRadius: 14, borderWidth: 1, borderColor: '#1a1a1a', alignItems: 'center' },
  emptyHistoryText: { color: '#555', fontSize: 13, fontWeight: '600' },
});
