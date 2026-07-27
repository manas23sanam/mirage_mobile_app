import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, Image, Pressable, ImageBackground, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { supabase } from '../lib/supabaseClient';

const { width, height } = Dimensions.get('window');

export default function LandingPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    const fetchReviews = async () => {
      const { data } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);
      if (data && data.length > 0) {
        setReviews(data);
      }
    };
    fetchReviews();
  }, []);

  return (
    <ScrollView style={styles.container} bounces={false}>
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80' }}
        style={styles.globalBg}
        imageStyle={{ opacity: 0.25 }}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(16,20,30,0.85)', '#0a0d14']}
          style={StyleSheet.absoluteFill}
        />
        
        <View style={{ paddingBottom: 60 }}>
          {/* Full-bleed Hero Section */}
          <View style={[styles.heroContent, { paddingTop: Math.max(insets.top + 20, 60) }]}>
            {/* Header Logo */}
            <View style={styles.header}>
              <Text style={styles.logoText}>MIRAGE<Text style={{color: Colors.neon}}>Fit</Text></Text>
            </View>

            <View>
              <View style={styles.tagBadge}>
                <View style={styles.tagDot} />
                <Text style={styles.tagText}>AI-POWERED FITNESS HUB</Text>
              </View>

              <Text style={[styles.title, { fontSize: 64 }]}>
                Stay <Text style={{ color: Colors.emerald }}>Fit</Text><Text style={{ color: Colors.neon }}>.</Text>
              </Text>
              <Text style={[styles.title, { fontSize: 64 }]}>Crush Your</Text>
              <Text style={[styles.title, { fontSize: 64 }]}>Goals.</Text>

              <Text style={styles.desc}>
                Your personal AI fitness coach. Build strength, track your macros, compete with friends, and perfect your form with real-time AI motion analysis.
              </Text>

              <View style={styles.buttons}>
                <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => router.push('/(auth)/login')}>
                  <Text style={styles.btnPrimaryText}>Get Started</Text>
                </Pressable>
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>100+</Text>
                  <Text style={styles.statLabel}>Exercises</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>AI</Text>
                  <Text style={styles.statLabel}>Form Tracking</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>24/7</Text>
                  <Text style={styles.statLabel}>Diet Coach</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>100%</Text>
                  <Text style={styles.statLabel}>Results</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Feature Showcase 1 */}
          <View style={styles.featureSection}>
            <View style={styles.featureImageContainer}>
              <Image source={{ uri: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80' }} style={styles.featureImage} resizeMode="cover" />
            </View>
            <Text style={styles.featureTitle}>Live <Text style={{ color: '#00d2ff' }}>AI Coaching</Text></Text>
            <Text style={styles.featureDesc}>
              Your camera becomes your personal trainer. The AI HUD tracks your skeleton in real-time, counts your reps, and gives you instant feedback on your depth and form.
            </Text>
          </View>

          {/* Feature Showcase 2 */}
          <View style={styles.featureSection}>
            <View style={styles.featureImageContainer}>
              <Image source={{ uri: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80' }} style={styles.featureImage} resizeMode="cover" />
            </View>
            <Text style={styles.featureTitle}>Smart <Text style={{ color: '#00d2ff' }}>Diet Planner</Text></Text>
            <Text style={styles.featureDesc}>
              Stop guessing your macros. Tell us if you are bulking, cutting, or maintaining. We instantly generate precise, specific meals just for you.
            </Text>
          </View>

          {/* Feature Showcase 3 */}
          <View style={styles.featureSection}>
            <View style={styles.featureImageContainer}>
              <Image source={require('../../assets/images/posture.jpg')} style={styles.featureImage} resizeMode="cover" />
            </View>
            <Text style={styles.featureTitle}>24/7 <Text style={{ color: '#00d2ff' }}>Posture AI</Text></Text>
            <Text style={styles.featureDesc}>
              Sit at a desk all day? Turn on our Posture AI. It tracks your spinal alignment live and warns you when your neck comes forward or you start slouching.
            </Text>
          </View>

          {/* Feature Showcase 4 (Running) */}
          <View style={styles.featureSection}>
            <View style={styles.featureImageContainer}>
              <Image source={require('../../assets/images/runner.jpg')} style={styles.featureImage} resizeMode="cover" />
            </View>
            <Text style={styles.featureTitle}>Automatic <Text style={{ color: '#00d2ff' }}>Run Tracker</Text></Text>
            <Text style={styles.featureDesc}>
              No manual entries. Hit start and our app automatically tracks your pace, distance, and calories via GPS. Whether you run or lift, we track it all in one unified dashboard.
            </Text>
          </View>

          {/* Testimonials Section */}
          {reviews.length > 0 && (
            <View style={styles.featureSection}>
              <View style={{ alignItems: 'center', marginBottom: 40 }}>
                <Text style={{ fontSize: 32, fontWeight: '900', color: '#fff', marginBottom: 8 }}>Trusted by Users</Text>
                <Text style={{ color: '#aaa', fontSize: 16 }}>See what our community has to say.</Text>
              </View>

              {reviews.map((r, i) => (
                <View key={i} style={styles.testimonialCard}>
                  <Text style={{ color: '#ffb800', fontSize: 20, marginBottom: 16 }}>
                    {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))}
                  </Text>
                  <Text style={{ color: '#fff', fontSize: 16, lineHeight: 24, fontStyle: 'italic', marginBottom: 24 }}>
                    "{r.text}"
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {r.avatar_url ? (
                      <Image source={{ uri: r.avatar_url }} style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12 }} />
                    ) : (
                      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#00d2ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                        <Text style={{ color: '#000', fontWeight: '800', fontSize: 20 }}>{(r.name || 'U')[0]}</Text>
                      </View>
                    )}
                    <View>
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{r.name || 'Athlete'}</Text>
                      <Text style={{ color: '#aaa', fontSize: 12 }}>Verified User</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Footer Section */}
          <View style={{ paddingVertical: 40, alignItems: 'center', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginTop: 20 }}>
            <View style={{ flexDirection: 'row', gap: 32, marginBottom: 16 }}>
              <Pressable>
                <Text style={{ color: '#ccc', fontSize: 16, fontWeight: '600' }}>About Us</Text>
              </Pressable>
              <Pressable>
                <Text style={{ color: '#ccc', fontSize: 16, fontWeight: '600' }}>Contact Us</Text>
              </Pressable>
            </View>
            <Text style={{ color: '#777', fontSize: 12 }}>© 2026 MirageFit. All rights reserved.</Text>
          </View>

        </View>
      </ImageBackground>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  globalBg: {
    width: '100%',
    minHeight: '100%',
  },
  heroContent: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 60,
  },
  header: {
    marginBottom: 40,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,210,255,0.15)',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 50,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(0,210,255,0.3)',
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00d2ff',
    marginRight: 8,
    shadowColor: '#00d2ff',
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 5,
  },
  tagText: {
    color: '#00d2ff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 48,
    fontWeight: '900',
    color: '#aaa',
    lineHeight: 48,
  },
  desc: {
    fontSize: 16,
    color: '#ccc',
    marginTop: 16,
    lineHeight: 24,
    marginBottom: 32,
  },
  buttons: {
    marginBottom: 32,
  },
  btn: {
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: '#00d2ff',
    shadowColor: '#00d2ff',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  btnPrimaryText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    justifyContent: 'space-between',
  },
  statItem: {
    width: '45%',
    marginBottom: 16,
  },
  statNum: {
    fontSize: 36,
    fontWeight: '900',
    color: '#fff',
  },
  statLabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  featureSection: {
    padding: 24,
    paddingVertical: 80,
  },
  featureImageContainer: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 32,
    position: 'relative',
  },
  featureImage: {
    width: '100%',
    height: '100%',
    opacity: 0.95,
  },
  featureTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 16,
  },
  featureDesc: {
    fontSize: 18,
    color: '#888',
    lineHeight: 28,
  },
  testimonialCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 24,
    borderRadius: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backdropFilter: 'blur(10px)'
  }
});
