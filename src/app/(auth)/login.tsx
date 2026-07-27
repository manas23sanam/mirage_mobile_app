import { useState, useRef } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useProfileStore } from '../../store/useProfileStore';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabaseClient';
import { Colors } from '../../theme/colors';

export default function Login() {
  const router = useRouter();
  const setProfile = useProfileStore((s) => s.setProfile);
  const setUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'name' | 'phone' | 'otp'>('name');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (phone.trim().length < 10) {
      useAlertStore.getState().showAlert('Invalid Phone', 'Please enter a valid phone number.');
      return;
    }
    
    setLoading(true);
    const fullPhone = `+91${phone.trim()}`;
    
    const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);
    
    if (error) {
      useAlertStore.getState().showAlert('Error', error.message);
    } else {
      setStep('otp');
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length < 6) return;
    
    setLoading(true);
    const fullPhone = `+91${phone.trim()}`;
    
    const { data, error } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: otp.trim(),
      type: 'sms',
    });
    
    if (error) {
      setLoading(false);
      useAlertStore.getState().showAlert('Verification Failed', error.message);
      return;
    }
    
    if (data.session) {
      // First time setting profile name in DB
      await supabase.from('profiles').upsert({
        id: data.session.user.id,
        phone: fullPhone,
        full_name: name.trim(),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      
      setProfile({ name: name.trim(), phone: fullPhone });
      setLoading(false);
      router.replace('/(tabs)/dashboard');
    }
  };

  const handleContinue = async () => {
    if (step === 'name') {
      if (!name.trim()) return;
      setStep('phone');
    } else if (step === 'phone') {
      await handleSendOTP();
    } else if (step === 'otp') {
      await handleVerifyOTP();
    }
  };

  const handleGuest = () => {
    setProfile({ name: 'Guest', phone: '' });
    setUser({ id: 'guest' } as any);
    router.replace('/(tabs)/dashboard');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <LinearGradient colors={[Colors.bg0, Colors.bg1]} style={styles.container}>

        {/* Ambient glow */}
        <View style={styles.glowTL} />
        <View style={styles.glowBR} />

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>

          <View style={styles.logoSection}>
            <Text style={styles.logoText}>MIRAGE<Text style={{ color: Colors.emerald }}>Fit</Text></Text>
            <Text style={styles.tagline}>AI-Powered Fitness</Text>
          </View>

          <View style={styles.card}>

            {/* Step dots */}
            <View style={styles.stepRow}>
              <View style={[styles.stepDot, step === 'name' && styles.stepDotActive]} />
              <View style={styles.stepLine} />
              <View style={[styles.stepDot, step === 'phone' && styles.stepDotActive]} />
              <View style={styles.stepLine} />
              <View style={[styles.stepDot, step === 'otp' && styles.stepDotActive]} />
            </View>

            {step === 'name' && (
              <>
                <Text style={styles.cardTitle}>What's your name?</Text>
                <Text style={styles.cardSub}>We'll personalise your experience.</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor={Colors.gray2}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoFocus
                  returnKeyType="next"
                  onSubmitEditing={handleContinue}
                />
              </>
            )}
            
            {step === 'phone' && (
              <>
                <Pressable onPress={() => setStep('name')} style={{ marginBottom: 16 }}>
                  <Text style={{ color: Colors.gray1, fontSize: 13 }}>â† Back</Text>
                </Pressable>
                <Text style={styles.cardTitle}>Hello, {name.split(' ')[0]}.</Text>
                <Text style={styles.cardSub}>Enter your phone to get an OTP.</Text>
                <View style={styles.phoneRow}>
                  <View style={styles.prefix}>
                    <Text style={styles.prefixText}>+91</Text>
                  </View>
                  <TextInput
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    placeholder="Phone Number"
                    placeholderTextColor={Colors.gray2}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    autoFocus
                    maxLength={10}
                    returnKeyType="done"
                    onSubmitEditing={handleContinue}
                  />
                </View>
                <View style={{ height: 16 }} />
              </>
            )}

            {step === 'otp' && (
              <>
                <Pressable onPress={() => setStep('phone')} style={{ marginBottom: 16 }}>
                  <Text style={{ color: Colors.gray1, fontSize: 13 }}>â† Back</Text>
                </Pressable>
                <Text style={styles.cardTitle}>Verify Number</Text>
                <Text style={styles.cardSub}>Enter the 6-digit OTP sent to +91 {phone}</Text>
                <TextInput
                  placeholder="000000"
                  placeholderTextColor={Colors.gray2}
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  autoFocus
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={handleContinue}
                  textAlign="center"
                  style={[styles.input, { fontSize: 24, letterSpacing: 8, fontWeight: '700' }]}
                />
                <View style={{ height: 8 }} />
              </>
            )}

            <Pressable
              style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
              onPress={handleContinue}
              disabled={loading}
            >
              <LinearGradient colors={[Colors.neon, '#0099bb']} style={styles.ctaGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                {loading
                  ? <ActivityIndicator color="#000" />
                  : <Text style={styles.ctaText}>{step === 'otp' ? 'Verify & Login' : 'Continue'}</Text>
                }
              </LinearGradient>
            </Pressable>

            {step === 'name' && (
              <Pressable style={styles.guestBtn} onPress={handleGuest}>
                <Text style={styles.guestText}>Continue as Guest</Text>
              </Pressable>
            )}
          </View>

        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingVertical: 60 },

  glowTL: { position: 'absolute', top: -80, left: -80, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(0,210,255,0.08)' },
  glowBR: { position: 'absolute', bottom: -80, right: -80, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(0,232,122,0.05)' },

  logoSection: { alignItems: 'center', marginBottom: 40 },
  logoText: { fontSize: 38, fontWeight: '900', color: Colors.white, letterSpacing: -1 },
  tagline: { fontSize: 13, color: Colors.gray1, marginTop: 6, letterSpacing: 1, textTransform: 'uppercase' },

  card: { backgroundColor: Colors.bg1, borderRadius: 24, padding: 28, borderWidth: 1, borderColor: Colors.border },

  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.bg3, borderWidth: 1, borderColor: Colors.border2 },
  stepDotActive: { width: 22, borderRadius: 11, backgroundColor: Colors.neon, borderColor: Colors.neon },
  stepLine: { width: 16, height: 1, backgroundColor: Colors.bg3, marginHorizontal: 6 },

  cardTitle: { fontSize: 22, fontWeight: '800', color: Colors.white, marginBottom: 6 },
  cardSub: { fontSize: 14, color: Colors.gray1, marginBottom: 22 },

  input: { backgroundColor: Colors.bg0, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 16, color: Colors.white, fontSize: 16, marginBottom: 16 },

  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 0 },
  prefix: { backgroundColor: Colors.bg0, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16 },
  prefixText: { color: Colors.white, fontSize: 16, fontWeight: '700' },

  cta: { borderRadius: 12, overflow: 'hidden' },
  ctaGrad: { padding: 18, alignItems: 'center' },
  ctaText: { color: '#000', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },

  guestBtn: { alignItems: 'center', marginTop: 24, paddingVertical: 8 },
  guestText: { color: Colors.gray1, fontSize: 14, fontWeight: '600' },
});
