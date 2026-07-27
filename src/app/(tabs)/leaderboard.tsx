import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image, ActivityIndicator, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabaseClient';
import { useGameStore, progressToNextLevel } from '../../store/useGameStore';
import { useProfileStore } from '../../store/useProfileStore';

export default function Leaderboard() {
  const { totalXP, streak, level } = useGameStore();
  const { name } = useProfileStore();
  const xpInfo = progressToNextLevel(totalXP);
  const [metric, setMetric] = useState<'xp' | 'calories' | 'streak'>('xp');
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('profiles').select('*');
      if (!error && data) {
        setProfiles(data);
      }
      setLoading(false);
    };
    fetchLeaderboard();
  }, []);

  const sortedData = [...profiles].sort((a, b) => {
    const valA = metric === 'calories' ? (a.weekly_calories_burned || 0) : metric === 'streak' ? (a.streak || 0) : (a.xp || 0);
    const valB = metric === 'calories' ? (b.weekly_calories_burned || 0) : metric === 'streak' ? (b.streak || 0) : (b.xp || 0);
    return valB - valA;
  });

  const getRankStyle = (rank: number) => {
    switch(rank) {
      case 1: return { color: '#FFD700', bg: 'rgba(255,215,0,0.1)', border: '#FFD700', icon: '👑' };
      case 2: return { color: '#C0C0C0', bg: 'rgba(192,192,192,0.1)', border: '#C0C0C0', icon: '🥈' };
      case 3: return { color: '#CD7F32', bg: 'rgba(205,127,50,0.1)', border: '#CD7F32', icon: '🥉' };
      default: return { color: '#666', bg: '#111', border: '#222', icon: '' };
    }
  };

  return (
    <View style={styles.container}>
      
      {/* Background Image (very subtle) */}
      <View style={StyleSheet.absoluteFill}>
        <Image 
          source={{ uri: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1000' }} 
          style={{ width: '100%', height: '100%', opacity: 0.06 }}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Leaderboard 🏆</Text>
          <Text style={{ color: '#555', fontSize: 13, marginBottom: 20 }}>Compete with athletes worldwide</Text>

          {/* Your Live Stats Card */}
          <LinearGradient colors={['#0a1628', '#0d1f38']} style={styles.myCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.myCardName}>{name || 'You'}</Text>
              <Text style={styles.myCardSub}>Level {level} · {streak}🔥 streak</Text>
              <View style={styles.xpBarBg}>
                <View style={[styles.xpBarFill, { width: `${xpInfo.pct}%` }]} />
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.myCardXP}>{totalXP.toLocaleString()}</Text>
              <Text style={{ color: '#555', fontSize: 10 }}>TOTAL XP</Text>
            </View>
          </LinearGradient>
          
          <View style={styles.toggleContainer}>
            {(['xp', 'calories', 'streak'] as const).map((m) => (
              <Pressable 
                key={m}
                style={[styles.toggleBtn, metric === m && styles.toggleBtnActive]}
                onPress={() => setMetric(m)}
              >
                <Text style={[styles.toggleText, metric === m && styles.toggleTextActive]}>
                  {m === 'xp' ? 'XP' : m === 'calories' ? 'Calories' : 'Streak'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#00d2ff" style={{ marginTop: 40 }} />
        ) : sortedData.length === 0 ? (
          <Text style={styles.emptyText}>No athletes found in the arena.</Text>
        ) : (
          <View style={styles.list}>
            {sortedData.map((p, index) => {
              const rank = index + 1;
              const style = getRankStyle(rank);
              const isUser = false; // phone-based auth; no session user ID available
              
              return (
                <Pressable 
                  key={p.id} 
                  onPress={() => setSelectedProfile(p)}
                  style={[
                    styles.rankCard,
                    { backgroundColor: isUser ? 'rgba(0,210,255,0.1)' : style.bg },
                    { borderColor: isUser ? '#00d2ff' : style.border }
                  ]}
                >
                  <View style={styles.rankLeft}>
                    <Text style={[styles.rankNumber, { color: style.color }]}>{style.icon || `#${rank}`}</Text>
                    <Image 
                      source={{ uri: p.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=150' }} 
                      style={styles.avatar} 
                    />
                    <Text style={[styles.rankName, { color: isUser ? '#fff' : '#aaa' }]}>
                      {p.full_name || 'Athlete'} {isUser && '(You)'}
                    </Text>
                  </View>

                  <View style={styles.rankRight}>
                    <Text style={[styles.rankValue, { color: '#fff' }]}>
                      {metric === 'calories' ? `${(p.weekly_calories_burned || 0)}` : metric === 'streak' ? `${p.streak || 0}` : `${(p.xp || 0).toLocaleString()}`}
                    </Text>
                    <Text style={styles.rankLabel}>
                      {metric === 'calories' ? 'kcal' : metric === 'streak' ? 'Days' : 'XP'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Profile Modal */}
      <Modal visible={!!selectedProfile} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedProfile(null)}>
          <Pressable style={styles.modalContent} onPress={e => e.stopPropagation()}>
            <Pressable style={styles.closeBtn} onPress={() => setSelectedProfile(null)}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>

            <View style={styles.modalHeaderBg} />
            
            <View style={styles.modalBody}>
              <Image 
                source={{ uri: selectedProfile?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=150' }} 
                style={styles.modalAvatar} 
              />
              <Text style={styles.modalName}>{selectedProfile?.full_name || 'Athlete'}</Text>
              <Text style={styles.modalMeta}>{selectedProfile?.age || '?'}yr · {selectedProfile?.region || 'Unknown'}</Text>

              <View style={styles.modalStatsGrid}>
                <View style={styles.modalStatBox}>
                  <Text style={[styles.modalStatValue, { color: '#ffb800' }]}>{selectedProfile?.streak || 0}🔥</Text>
                  <Text style={styles.modalStatLabel}>DAY STREAK</Text>
                </View>
                <View style={styles.modalStatBox}>
                  <Text style={[styles.modalStatValue, { color: '#00e87a' }]}>{selectedProfile?.weekly_calories_burned || 0}</Text>
                  <Text style={styles.modalStatLabel}>KCAL BURNED</Text>
                </View>
              </View>

              <View style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 16, width: '100%', marginTop: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Text style={{ color: '#888', fontSize: 14 }}>Dietary Goal</Text>
                  <Text style={{ fontWeight: '600', color: '#00d2ff' }}>{selectedProfile?.goal || 'Not set'}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Text style={{ color: '#888', fontSize: 14 }}>Preference</Text>
                  <Text style={{ fontWeight: '600', color: '#fff' }}>{selectedProfile?.preference || 'Not set'}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: '#888', fontSize: 14 }}>Weekly Consumed</Text>
                  <Text style={{ fontWeight: '600', color: '#ffb800' }}>{(selectedProfile?.weekly_calories_consumed || 0)} kcal</Text>
                </View>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  content: { padding: 24, paddingTop: 60, paddingBottom: 100 },
  header: { alignItems: 'center', marginBottom: 32 },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 4 },

  myCard: { width: '100%', flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(0,210,255,0.15)' },
  myCardName: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 2 },
  myCardSub: { fontSize: 12, color: '#555', marginBottom: 8 },
  xpBarBg: { height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2 },
  xpBarFill: { height: '100%', backgroundColor: '#00d2ff', borderRadius: 2 },
  myCardXP: { fontSize: 22, fontWeight: '900', color: '#00d2ff' },

  toggleContainer: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', padding: 4, borderRadius: 30 },
  toggleBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 25 },
  toggleBtnActive: { backgroundColor: 'rgba(0,210,255,0.12)', borderColor: '#00d2ff', borderWidth: 1 },
  toggleText: { color: '#555', fontWeight: '600', fontSize: 13 },
  toggleTextActive: { color: '#00d2ff' },
  
  emptyText: { textAlign: 'center', color: '#666', marginTop: 40, fontSize: 16 },
  
  list: { gap: 16 },
  rankCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 16, borderWidth: 1 },
  rankLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rankNumber: { width: 30, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, marginHorizontal: 12 },
  rankName: { fontSize: 16, fontWeight: '600' },
  
  rankRight: { alignItems: 'flex-end' },
  rankValue: { fontSize: 20, fontWeight: '800' },
  rankLabel: { fontSize: 12, color: '#666', textTransform: 'uppercase' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#111', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  closeBtn: { position: 'absolute', top: 16, right: 16, zIndex: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { color: '#fff', fontSize: 16 },
  modalHeaderBg: { height: 100, backgroundColor: 'rgba(0,210,255,0.2)' },
  modalBody: { padding: 24, alignItems: 'center', marginTop: -50 },
  modalAvatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 4, borderColor: '#111', marginBottom: 16 },
  modalName: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  modalMeta: { color: '#888', fontSize: 14, marginBottom: 24 },
  modalStatsGrid: { flexDirection: 'row', gap: 16, width: '100%' },
  modalStatBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, alignItems: 'center' },
  modalStatValue: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  modalStatLabel: { fontSize: 10, color: '#888', letterSpacing: 1 }
});
