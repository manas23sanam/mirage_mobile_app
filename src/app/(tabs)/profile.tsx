import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Image,
  TextInput, Switch, ActivityIndicator, Alert, Modal,
  Dimensions, Share
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import ViewShot from 'react-native-view-shot';
import { useProfileStore } from '../../store/useProfileStore';
import { useGameStore, progressToNextLevel } from '../../store/useGameStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { supabase } from '../../lib/supabaseClient';
import { Colors } from '../../theme/colors';

const { width } = Dimensions.get('window');

const GOALS = ['Fat Loss', 'Muscle Gain', 'Stay Fit'];
const ACTIVITY = ['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active'];
const PREFERENCES = ['Vegetarian', 'Vegan', 'Non-Vegetarian'];

export default function Profile() {
  const {
    name, phone, fullName, avatarUrl, goal, age, weight, height,
    sex, activityLevel, preference, updateProfile, setProfile
  } = useProfileStore();
  const router = useRouter();
  
  const { setSession } = useAuthStore();

  const { totalXP, streak, level, dailyCaloriesBurned } = useGameStore();
  const xpInfo = progressToNextLevel(totalXP);

  const displayName = name || fullName || 'Athlete';
  const displayAvatar = avatarUrl ||
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=300&auto=format&fit=crop';

  // Editable fields
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: displayName,
    age: age?.toString() || '',
    weight: weight?.toString() || '',
    height: height?.toString() || '',
    sex: sex || '',
    activityLevel: activityLevel || '',
    goal: goal || '',
    preference: preference || '',
  });

  // Notifications
  const [notif, setNotif] = useState({ workout: true, meals: true, weekly: true });

  // My Progress card modal
  const [showProgress, setShowProgress] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const cardRef = useRef<ViewShot>(null);

  // Feedback state
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    setForm({
      name: displayName,
      age: age?.toString() || '',
      weight: weight?.toString() || '',
      height: height?.toString() || '',
      sex: sex || '',
      activityLevel: activityLevel || '',
      goal: goal || '',
      preference: preference || '',
    });
  }, [displayName, age, weight, height, sex, activityLevel, goal, preference]);

  // â”€â”€â”€ Avatar Upload â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      useAlertStore.getState().showAlert('Permission required', 'Allow photo access to set your avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setUploading(true);
      try {
        const uri = result.assets[0].uri;
        const fileName = `avatar_${phone || Date.now()}.jpg`;
        const formData = new FormData();
        formData.append('file', { uri, name: fileName, type: 'image/jpeg' } as any);

        const { data, error } = await supabase.storage
          .from('avatars')
          .upload(fileName, formData, { upsert: true });

        if (!error && data) {
          const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(fileName);
          await updateProfile('', { avatarUrl: urlData.publicUrl });
        } else {
          // Fallback: use local URI for preview
          await updateProfile('', { avatarUrl: uri });
        }
      } catch (e) {
        useAlertStore.getState().showAlert('Upload Failed', 'Could not upload photo. Try again.');
      } finally {
        setUploading(false);
      }
    }
  };

  // â”€â”€â”€ Save Profile â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = {
        fullName: form.name,
        age: parseInt(form.age) || null,
        weight: parseFloat(form.weight) || null,
        height: parseFloat(form.height) || null,
        sex: form.sex,
        activityLevel: form.activityLevel,
        goal: form.goal,
        preference: form.preference,
      };
      await updateProfile('', updates);
      setProfile({ name: form.name, phone: phone || '' });

      if (phone) {
        await supabase.from('profiles').upsert({
          phone,
          name: form.name,
          age: parseInt(form.age) || null,
          weight: parseFloat(form.weight) || null,
          height: parseFloat(form.height) || null,
          goal: form.goal,
          activity_level: form.activityLevel,
          preference: form.preference,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'phone' });
      }
      setEditing(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch {
      useAlertStore.getState().showAlert('Error', 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Share Progress Card ────────────────────────────────────────────────────────
  const handleShareProgress = async () => {
    try {
      if (cardRef.current) {
        const uri = await (cardRef.current as any).capture();
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'image/png' });
        }
      }
    } catch {
      useAlertStore.getState().showAlert('Share Failed', 'Could not share your progress card.');
    }
  };

  const handlePickSelfie = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      useAlertStore.getState().showAlert('Permission required', 'Allow camera access to take a selfie.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelfieUri(result.assets[0].uri);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) {
      useAlertStore.getState().showAlert('Error', 'Please write a review before submitting.');
      return;
    }
    setSubmittingFeedback(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id || session.user.id.startsWith('mock')) {
        useAlertStore.getState().showAlert('Guest User', 'You must be logged in to submit a review.');
        return;
      }
      const { error } = await supabase.from('reviews').insert({
        user_id: session.user.id,
        name: displayName,
        avatar_url: avatarUrl,
        rating: feedbackRating,
        text: feedbackText.trim()
      });
      if (error) throw error;
      
      setShowFeedback(false);
      setFeedbackText('');
      setFeedbackRating(5);
      useAlertStore.getState().showAlert('Thank You!', 'Your review has been published.');
    } catch (e: any) {
      useAlertStore.getState().showAlert('Error', e.message || 'Could not submit review.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // BMI calculation
  const bmi = weight && height ? (weight / ((height / 100) ** 2)).toFixed(1) : '--';
  const bmiLabel = bmi === '--' ? '--' : parseFloat(bmi) < 18.5 ? 'Underweight' : parseFloat(bmi) < 25 ? 'Healthy' : parseFloat(bmi) < 30 ? 'Overweight' : 'Obese';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* â”€â”€â”€ Hero Identity Card â”€â”€â”€ */}
      <View style={styles.heroCard}>
        {/* Avatar */}
        <Pressable onPress={handlePickAvatar} style={styles.avatarWrap}>
          {uploading ? (
            <View style={[styles.avatar, styles.avatarLoading]}>
              <ActivityIndicator color="#00d2ff" />
            </View>
          ) : (
            <Image source={{ uri: displayAvatar }} style={styles.avatar} />
          )}
          <View style={styles.avatarEditBadge}>
            <Text style={styles.avatarEditText}>Edit</Text>
          </View>
        </Pressable>

        {/* Name + Phone */}
        <Text style={styles.heroName}>{displayName}</Text>
        {phone ? <Text style={styles.heroPhone}>+91 {phone}</Text> : null}

        {/* Level + XP bar */}
        <LinearGradient colors={['#0a1628', '#0d1f38']} style={styles.levelCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.levelLabel}>LEVEL {level}</Text>
            <View style={styles.xpBarBg}>
              <View style={[styles.xpBarFill, { width: `${xpInfo.pct}%` }]} />
            </View>
            <Text style={styles.xpSub}>{xpInfo.current.toLocaleString()} / {xpInfo.required.toLocaleString()} XP</Text>
          </View>
          <Text style={styles.xpTotal}>{totalXP.toLocaleString()}<Text style={styles.xpUnit}>{'\n'}Total XP</Text></Text>
        </LinearGradient>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#ffb800' }]}>{streak}</Text>
            <Text style={styles.statLbl}>Day Streak</Text>
          </View>
          <View style={[styles.statDivider]} />
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#00d2ff' }]}>{Math.round(dailyCaloriesBurned)}</Text>
            <Text style={styles.statLbl}>Kcal Today</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#fff' }]}>{bmi}</Text>
            <Text style={styles.statLbl}>BMI Â· {bmiLabel}</Text>
          </View>
        </View>

        {/* My Progress button */}
        <Pressable style={styles.progressBtn} onPress={() => setShowProgress(true)}>
          <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.progressBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={styles.progressBtnText}>My Progress</Text>
          </LinearGradient>
        </Pressable>
      </View>

      {/* â”€â”€â”€ Body Stats â”€â”€â”€ */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Body Stats</Text>
          <Pressable onPress={() => editing ? handleSave() : setEditing(true)} disabled={saving}>
            <Text style={[styles.editLink, editing && { color: '#00e87a' }]}>
              {saving ? 'Saving...' : editing ? 'Save' : 'Edit'}
            </Text>
          </Pressable>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          {[
            { label: 'Age', value: form.age, key: 'age', unit: 'yrs', kb: 'numeric' },
            { label: 'Weight', value: form.weight, key: 'weight', unit: 'kg', kb: 'decimal-pad' },
            { label: 'Height', value: form.height, key: 'height', unit: 'cm', kb: 'decimal-pad' },
          ].map(f => (
            <View key={f.key} style={styles.statCell}>
              <Text style={styles.statCellLabel}>{f.label}</Text>
              {editing ? (
                <TextInput
                  style={styles.statCellInput}
                  value={f.value}
                  onChangeText={v => setForm({ ...form, [f.key]: v })}
                  keyboardType={f.kb as any}
                  selectTextOnFocus
                />
              ) : (
                <Text style={styles.statCellVal}>{f.value || '--'} <Text style={styles.statCellUnit}>{f.unit}</Text></Text>
              )}
            </View>
          ))}
        </View>

        {/* Goal selector */}
        <Text style={styles.fieldLabel}>Fitness Goal</Text>
        <View style={styles.chipRow}>
          {GOALS.map(g => (
            <Pressable
              key={g}
              style={[styles.chip, form.goal === g && styles.chipActive]}
              onPress={() => editing && setForm({ ...form, goal: g })}
            >
              <Text style={[styles.chipText, form.goal === g && styles.chipTextActive]}>{g}</Text>
            </Pressable>
          ))}
        </View>

        {/* Sex selector */}
        <Text style={styles.fieldLabel}>Sex</Text>
        <View style={styles.chipRow}>
          {['Male', 'Female'].map(s => (
            <Pressable
              key={s}
              style={[styles.chip, form.sex === s && styles.chipActive]}
              onPress={() => editing && setForm({ ...form, sex: s })}
            >
              <Text style={[styles.chipText, form.sex === s && styles.chipTextActive]}>{s}</Text>
            </Pressable>
          ))}
        </View>

        {/* Activity level */}
        <Text style={styles.fieldLabel}>Activity Level</Text>
        <View style={styles.chipRow}>
          {ACTIVITY.map(a => (
            <Pressable
              key={a}
              style={[styles.chip, form.activityLevel === a && styles.chipActive]}
              onPress={() => editing && setForm({ ...form, activityLevel: a })}
            >
              <Text style={[styles.chipText, form.activityLevel === a && styles.chipTextActive]}>{a}</Text>
            </Pressable>
          ))}
        </View>

        {/* Diet Preference */}
        <Text style={styles.fieldLabel}>Diet Preference</Text>
        <View style={styles.chipRow}>
          {PREFERENCES.map(p => (
            <Pressable
              key={p}
              style={[styles.chip, form.preference === p && styles.chipActive]}
              onPress={() => editing && setForm({ ...form, preference: p })}
            >
              <Text style={[styles.chipText, form.preference === p && styles.chipTextActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* â”€â”€â”€ Manage Exercises â”€â”€â”€ */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Manage Exercises</Text>
            <Text style={styles.toggleSub}>Update your personalized list</Text>
          </View>
          <Pressable onPress={() => router.push('/(hamburger)/manage-exercises')} style={styles.manageBtn}>
            <Text style={styles.manageBtnTxt}>Edit</Text>
          </Pressable>
        </View>
      </View>

      {/* â”€â”€â”€ Notifications â”€â”€â”€ */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        {[
          { key: 'workout', label: 'Workout Reminders', sub: 'Daily nudge to train' },
          { key: 'meals', label: 'Meal Logging', sub: 'Breakfast, Lunch, Dinner' },
          { key: 'weekly', label: 'Weekly Report', sub: 'Sunday summary' },
        ].map(n => (
          <View key={n.key} style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleLabel}>{n.label}</Text>
              <Text style={styles.toggleSub}>{n.sub}</Text>
            </View>
            <Switch
              value={(notif as any)[n.key]}
              onValueChange={v => setNotif({ ...notif, [n.key]: v })}
              trackColor={{ true: '#00d2ff', false: '#1a1a1a' }}
              thumbColor="#fff"
            />
          </View>
        ))}
      </View>

      {/* ─── Feedback ─── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Feedback</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>App Review</Text>
            <Text style={styles.toggleSub}>Share your experience with others</Text>
          </View>
          <Pressable onPress={() => setShowFeedback(true)} style={styles.manageBtn}>
            <Text style={styles.manageBtnTxt}>Write</Text>
          </Pressable>
        </View>
      </View>

      {/* â”€â”€â”€ Sign Out â”€â”€â”€ */}
      <Pressable
        style={styles.signOut}
        onPress={() => useAlertStore.getState().showAlert('Sign Out', 'Are you sure?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: async () => { 
            await supabase.auth.signOut();
            setSession(null); 
          } },
        ])}
      >
        <LinearGradient colors={['#ff4444', '#cc0000']} style={styles.signOutGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </LinearGradient>
      </Pressable>

      {/* â”€â”€â”€ My Progress Card Modal â”€â”€â”€ */}
      <Modal visible={showProgress} transparent animationType="fade" onRequestClose={() => setShowProgress(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>My Progress</Text>
            <Text style={styles.modalSub}>Share your journey with the world</Text>

            {/* The shareable card */}
            <ViewShot ref={cardRef} options={{ format: 'png', quality: 1 }} style={styles.shareCard}>
              <LinearGradient colors={['#050505', selfieUri ? 'transparent' : '#0a1628', '#050505']} style={styles.shareCardInner}>
                {/* Background avatar dimmed */}
                <Image source={{ uri: selfieUri || displayAvatar }} style={[styles.shareCardBg, selfieUri && { opacity: 0.95 }]} blurRadius={selfieUri ? 0 : 2} />
                <View style={styles.shareCardOverlay} />

                {/* Logo */}
                <Text style={styles.shareCardLogo}>Mirage<Text style={{ color: '#00d2ff' }}>Fit</Text></Text>

                {/* Streak â€” cinematic gold moment */}
                <Text style={styles.shareCardStreak}>🔥 {streak}</Text>
                <Text style={styles.shareCardStreakLabel}>Day Streak</Text>

                {/* Stats row */}
                <View style={styles.shareCardStats}>
                  <View style={styles.shareCardStat}>
                    <Text style={styles.shareCardStatVal}>{level}</Text>
                    <Text style={styles.shareCardStatLbl}>Level</Text>
                  </View>
                  <View style={styles.shareCardStat}>
                    <Text style={styles.shareCardStatVal}>{totalXP.toLocaleString()}</Text>
                    <Text style={styles.shareCardStatLbl}>Total XP</Text>
                  </View>
                  <View style={styles.shareCardStat}>
                    <Text style={styles.shareCardStatVal}>{Math.round(dailyCaloriesBurned)}</Text>
                    <Text style={styles.shareCardStatLbl}>Kcal Today</Text>
                  </View>
                </View>

                {/* Name */}
                <Text style={styles.shareCardName}>{displayName}</Text>

                {/* CTA */}
                <View style={styles.shareCardCta}>
                  <Text style={styles.shareCardCtaText}>Join me on MirageFit</Text>
                </View>
              </LinearGradient>
            </ViewShot>

            {/* Actions */}
            <View style={styles.modalActions}>
              <View style={styles.modalActionsRow}>
                <Pressable style={styles.modalSelfieBtn} onPress={handlePickSelfie}>
                  <Text style={styles.modalSelfieTxt}>📷 Add Selfie</Text>
                </Pressable>
                <Pressable style={styles.modalShareBtn} onPress={handleShareProgress}>
                  <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.modalShareGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                    <Text style={styles.modalShareText}>Share</Text>
                  </LinearGradient>
                </Pressable>
              </View>
              <Pressable style={styles.modalCloseBtn} onPress={() => { setShowProgress(false); setSelfieUri(null); }}>
                <Text style={styles.modalCloseTxt}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* â”€â”€â”€ Success Toast Modal â”€â”€â”€ */}
      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={styles.toastOverlay}>
          <View style={styles.toastCard}>
            <View style={styles.toastIconBg}>
              <Text style={styles.toastIcon}>✓</Text>
            </View>
            <Text style={styles.toastTitle}>Profile Saved</Text>
            <Text style={styles.toastSub}>Your stats have been updated</Text>
          </View>
        </View>
      </Modal>

      {/* ─── Feedback Modal ─── */}
      <Modal visible={showFeedback} transparent animationType="slide" onRequestClose={() => setShowFeedback(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: 32 }]}>
            <Text style={styles.modalTitle}>Rate MirageFit</Text>
            <Text style={styles.modalSub}>Your review will be shown on the landing page!</Text>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 24 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <Pressable key={star} onPress={() => setFeedbackRating(star)}>
                  <Text style={{ fontSize: 32, color: star <= feedbackRating ? '#ffb800' : '#333' }}>★</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: '#fff', borderRadius: 12, padding: 16, height: 100, textAlignVertical: 'top', marginBottom: 20 }}
              placeholder="Write your review..."
              placeholderTextColor="#666"
              multiline
              value={feedbackText}
              onChangeText={setFeedbackText}
            />

            <View style={styles.modalActionsRow}>
              <Pressable style={[styles.modalCloseBtn, { flex: 1, paddingVertical: 14 }]} onPress={() => setShowFeedback(false)}>
                <Text style={styles.modalCloseTxt}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.modalShareBtn, { flex: 1 }]} onPress={handleSubmitFeedback} disabled={submittingFeedback}>
                <LinearGradient colors={['#00d2ff', '#0099bb']} style={styles.modalShareGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={styles.modalShareText}>{submittingFeedback ? 'Submitting...' : 'Submit'}</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  content: { padding: 20, paddingTop: 20, paddingBottom: 120 },

  // Hero
  heroCard: { backgroundColor: '#0d0d0d', borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#1a1a1a' },
  avatarWrap: { marginBottom: 16, position: 'relative' },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#1a1a1a', borderWidth: 2, borderColor: '#1a1a1a' },
  avatarLoading: { alignItems: 'center', justifyContent: 'center' },
  avatarEditBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#00d2ff', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  avatarEditText: { color: '#000', fontSize: 10, fontWeight: '800' },

  heroName: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 3 },
  heroPhone: { fontSize: 12, color: '#444', marginBottom: 20, letterSpacing: 0.5 },

  levelCard: { width: '100%', flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 20, gap: 16, borderWidth: 1, borderColor: 'rgba(0,210,255,0.1)' },
  levelLabel: { fontSize: 11, color: '#00d2ff', fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  xpBarBg: { height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, marginBottom: 6 },
  xpBarFill: { height: '100%', backgroundColor: '#00d2ff', borderRadius: 2 },
  xpSub: { fontSize: 10, color: '#444' },
  xpTotal: { fontSize: 22, fontWeight: '900', color: '#00d2ff', textAlign: 'right' },
  xpUnit: { fontSize: 10, color: '#444' },

  statsRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 20, borderTopWidth: 1, borderColor: '#1a1a1a', marginBottom: 20 },
  statBox: { alignItems: 'center', flex: 1 },
  statVal: { fontSize: 22, fontWeight: '900', marginBottom: 4 },
  statLbl: { fontSize: 10, color: '#444', letterSpacing: 0.5, textTransform: 'uppercase' },
  statDivider: { width: 1, height: 36, backgroundColor: '#1a1a1a' },

  progressBtn: { width: '100%', borderRadius: 14, overflow: 'hidden' },
  progressBtnGrad: { padding: 16, alignItems: 'center' },
  progressBtnText: { color: '#000', fontSize: 15, fontWeight: '900', letterSpacing: 0.3 },

  // Sections
  section: { backgroundColor: '#0d0d0d', borderRadius: 20, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: '#1a1a1a' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  editLink: { fontSize: 14, fontWeight: '700', color: '#00d2ff' },

  // Stats grid
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCell: { flex: 1, backgroundColor: '#111', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1a1a1a' },
  statCellLabel: { fontSize: 10, color: '#444', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  statCellVal: { fontSize: 18, fontWeight: '800', color: '#fff' },
  statCellUnit: { fontSize: 11, color: '#444', fontWeight: '400' },
  statCellInput: { fontSize: 18, fontWeight: '800', color: '#00d2ff', borderBottomWidth: 1, borderColor: '#00d2ff', paddingBottom: 4 },

  // Chips
  fieldLabel: { fontSize: 11, color: '#444', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#1a1a1a', backgroundColor: '#111' },
  chipActive: { borderColor: '#00d2ff', backgroundColor: 'rgba(0,210,255,0.08)' },
  chipText: { color: '#555', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#00d2ff' },

  // Toggle rows
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#1a1a1a' },
  toggleLabel: { fontSize: 14, color: '#fff', fontWeight: '600', marginBottom: 2 },
  toggleSub: { fontSize: 12, color: '#444' },

  manageBtn: { backgroundColor: 'rgba(0,210,255,0.1)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  manageBtnTxt: { color: '#00d2ff', fontSize: 12, fontWeight: '700' },

  // Sign out
  signOut: { marginTop: 8, borderRadius: 14, overflow: 'hidden' },
  signOutGrad: { padding: 16, alignItems: 'center' },
  signOutText: { color: '#fff', fontSize: 15, fontWeight: '800' },

  // Progress Card Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: 20 },
  modalSheet: { backgroundColor: '#0d0d0d', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#1a1a1a' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#fff', textAlign: 'center', marginBottom: 4 },
  modalSub: { fontSize: 13, color: '#444', textAlign: 'center', marginBottom: 20 },

  shareCard: { width: '100%', height: 380, borderRadius: 20, overflow: 'hidden', marginBottom: 20 },
  shareCardInner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  shareCardBg: { ...StyleSheet.absoluteFillObject as any, opacity: 0.15 },
  shareCardOverlay: { ...StyleSheet.absoluteFillObject as any, backgroundColor: 'rgba(5,5,5,0.6)' },
  shareCardLogo: { fontSize: 16, fontWeight: '900', color: '#fff', position: 'absolute', top: 20, left: 20, letterSpacing: -0.5 },
  shareCardStreak: { fontSize: 72, fontWeight: '900', color: '#ffb800', letterSpacing: -2, textShadowColor: 'rgba(255,184,0,0.4)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20 },
  shareCardStreakLabel: { fontSize: 14, color: '#ffb800', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 24, fontWeight: '700' },
  shareCardStats: { flexDirection: 'row', gap: 24, marginBottom: 24 },
  shareCardStat: { alignItems: 'center' },
  shareCardStatVal: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 2 },
  shareCardStatLbl: { fontSize: 10, color: '#555', letterSpacing: 1 },
  shareCardName: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 16 },
  shareCardCta: { position: 'absolute', bottom: 20, backgroundColor: 'rgba(0,210,255,0.15)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(0,210,255,0.3)' },
  shareCardCtaText: { color: '#00d2ff', fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },

  modalActions: { gap: 12 },
  modalActionsRow: { flexDirection: 'row', gap: 10 },
  modalSelfieBtn: { flex: 1, borderWidth: 1, borderColor: '#00d2ff', borderRadius: 14, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: 'rgba(0,210,255,0.1)' },
  modalSelfieTxt: { color: '#00d2ff', fontWeight: '800', fontSize: 14, textAlign: 'center' },
  modalShareBtn: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  modalShareGrad: { padding: 16, alignItems: 'center' },
  modalShareText: { color: '#000', fontWeight: '800', fontSize: 15 },
  modalCloseBtn: { width: '100%', borderWidth: 1, borderColor: '#333', borderRadius: 14, paddingVertical: 14, justifyContent: 'center', backgroundColor: '#111' },
  modalCloseTxt: { color: '#fff', fontWeight: '800', fontSize: 15, textAlign: 'center' },

  // Toast
  toastOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  toastCard: { backgroundColor: '#111', padding: 24, borderRadius: 20, alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  toastIconBg: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,210,255,0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  toastIcon: { color: '#00d2ff', fontSize: 24, fontWeight: '900' },
  toastTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 4 },
  toastSub: { color: '#888', fontSize: 13 },
});
