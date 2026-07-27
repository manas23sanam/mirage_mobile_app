import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  TextInput, Dimensions, SafeAreaView, ActivityIndicator, Image
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Search, CheckCircle2, ChevronRight } from 'lucide-react-native';
import { exercisesData, Exercise } from '../../data/exercisesData';
import { useProfileStore } from '../../store/useProfileStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Colors } from '../../theme/colors';

const { width } = Dimensions.get('window');
const CATEGORIES = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Mobility'];

export default function OnboardingExercisesScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { updateSelectedExercises } = useProfileStore();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const filteredExercises = useMemo(() => {
    return exercisesData.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(search.toLowerCase());
      const matchesCat = category === 'All' || ex.muscleGroup === category;
      return matchesSearch && matchesCat;
    });
  }, [search, category]);

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleContinue = async () => {
    if (selectedIds.size === 0) return;
    setIsSaving(true);
    
    if (user?.id) {
      await updateSelectedExercises(user.id, Array.from(selectedIds));
    }
    
    setIsSaving(false);
    router.replace('/(tabs)/dashboard');
  };

  const handleSkip = () => {
    handleSelectAll();
  };
  
  const handleSelectAll = async () => {
    setIsSaving(true);
    if (user?.id) {
      await updateSelectedExercises(user.id, exercisesData.map(e => e.id));
    }
    setIsSaving(false);
    router.replace('/(tabs)/dashboard');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Your Workout</Text>
            <Text style={styles.subtitle}>Select the exercises you actually do. We'll hide the rest.</Text>
          </View>
          <Pressable onPress={handleSkip}>
            <Text style={styles.skipBtn}>Select All (Skip)</Text>
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Search color="#666" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor="#666"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Categories */}
        <View style={styles.catWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catList}>
            {CATEGORIES.map(cat => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  style={[styles.catBtn, active && styles.catBtnActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catTxt, active && styles.catTxtActive]}>{cat}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Grid */}
        <ScrollView style={styles.gridContainer} contentContainerStyle={styles.gridContent}>
          {filteredExercises.map(ex => {
            const isSelected = selectedIds.has(ex.id);
            return (
              <Pressable
                key={ex.id}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => toggleSelection(ex.id)}
              >
                <View style={[styles.imageContainer, isSelected && styles.imageContainerSelected]}>
                   {ex.video ? (
                      <Image source={typeof ex.video === 'string' ? { uri: ex.video } : ex.video} style={styles.image} resizeMode="cover" />
                   ) : (
                      <View style={styles.placeholderImg}>
                        <Text style={styles.placeholderTxt}>{ex.name.substring(0,2).toUpperCase()}</Text>
                      </View>
                   )}
                   {isSelected && (
                     <View style={styles.checkBadge}>
                       <CheckCircle2 color="#00d2ff" size={24} fill="#000" />
                     </View>
                   )}
                </View>
                <Text style={[styles.cardTitle, isSelected && styles.cardTitleSelected]} numberOfLines={1}>
                  {ex.name}
                </Text>
                <Text style={styles.cardSub}>{ex.muscleGroup}</Text>
              </Pressable>
            );
          })}
          {filteredExercises.length === 0 && (
            <Text style={styles.emptyText}>No exercises found.</Text>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerInfo}>
            <Text style={styles.footerCount}>{selectedIds.size}</Text>
            <Text style={styles.footerLbl}>Selected</Text>
          </View>
          <Pressable 
            style={[styles.continueBtn, selectedIds.size === 0 && styles.continueBtnDisabled]}
            onPress={handleContinue}
            disabled={selectedIds.size === 0 || isSaving}
          >
            <LinearGradient
              colors={selectedIds.size > 0 ? ['#00d2ff', '#0077aa'] : ['#333', '#222']}
              style={styles.continueGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={[styles.continueTxt, selectedIds.size === 0 && {color: '#888'}]}>Continue</Text>
                  <ChevronRight color={selectedIds.size === 0 ? '#888' : '#000'} size={20} />
                </>
              )}
            </LinearGradient>
          </Pressable>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#050505' },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    marginBottom: 20,
  },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#aaa', maxWidth: '80%', lineHeight: 18 },
  skipBtn: { color: '#00d2ff', fontSize: 14, fontWeight: '600', marginTop: 8 },
  
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginHorizontal: 20,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 14,
    marginBottom: 16,
  },
  searchInput: { flex: 1, marginLeft: 10, color: '#fff', fontSize: 15 },
  
  catWrapper: { marginBottom: 16 },
  catList: { paddingHorizontal: 20, gap: 10 },
  catBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  catBtnActive: { backgroundColor: 'rgba(0,210,255,0.1)', borderColor: 'rgba(0,210,255,0.3)' },
  catTxt: { color: '#888', fontSize: 13, fontWeight: '600' },
  catTxtActive: { color: '#00d2ff' },
  
  gridContainer: { flex: 1 },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    paddingBottom: 100,
    justifyContent: 'space-between'
  },
  card: {
    width: (width - 40) / 2,
    marginBottom: 20,
    borderRadius: 16,
    padding: 8,
    backgroundColor: 'transparent',
  },
  cardSelected: {
    backgroundColor: 'rgba(0,210,255,0.05)',
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#111',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative'
  },
  imageContainerSelected: {
    borderColor: '#00d2ff',
  },
  image: { width: '100%', height: '100%' },
  placeholderImg: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1a1a' },
  placeholderTxt: { color: '#333', fontSize: 24, fontWeight: '900' },
  checkBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: '#000', borderRadius: 12 },
  cardTitle: { color: '#fff', fontSize: 14, fontWeight: '700', marginBottom: 4 },
  cardTitleSelected: { color: '#00d2ff' },
  cardSub: { color: '#666', fontSize: 12 },
  emptyText: { color: '#666', textAlign: 'center', marginTop: 40, width: '100%' },
  
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 30,
    backgroundColor: 'rgba(5,5,5,0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  footerInfo: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  footerCount: { color: '#fff', fontSize: 28, fontWeight: '900' },
  footerLbl: { color: '#aaa', fontSize: 13, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 },
  continueBtn: { flex: 1, marginLeft: 24, borderRadius: 14, overflow: 'hidden' },
  continueBtnDisabled: { opacity: 0.8 },
  continueGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8
  },
  continueTxt: { color: '#000', fontSize: 16, fontWeight: '800' }
});
