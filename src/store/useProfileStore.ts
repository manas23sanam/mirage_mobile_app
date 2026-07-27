import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';

interface ProfileState {
  streak: number;
  level: number;
  painLevel: string | null;
  weight: number | null; // Weight in kg
  height: number | null;
  age: number | null;
  sex: string | null;
  activityLevel: string | null;
  goal: string | null;
  preference: string;
  region: string;
  fullName: string | null;
  avatarUrl: string | null;
  name: string | null;
  phone: string | null;
  selectedExercises: string[]; // Array of exercise IDs

  setProfile: (data: { name: string; phone: string }) => void;
  fetchProfile: (userId: string) => Promise<void>;
  updateStreak: (userId: string, newStreak: number) => Promise<void>;
  updateWeight: (userId: string, newWeight: number) => Promise<void>;
  updateSelectedExercises: (userId: string, exercises: string[]) => Promise<void>;
  updateProfile: (userId: string, updates: Partial<ProfileState>) => Promise<void>;
  getCalculatedMacros: () => { bmr: number; tdee: number; target: number; p: number; c: number; f: number; };
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  streak: 0,
  level: 1,
  painLevel: null,
  weight: null,
  height: null,
  age: null,
  sex: null,
  activityLevel: null,
  goal: null,
  preference: '',
  region: 'North Indian',
  fullName: null,
  avatarUrl: null,
  name: null,
  phone: null,
  selectedExercises: [],

  setProfile: (data) => set({ name: data.name, phone: data.phone, fullName: data.name }),

  fetchProfile: async (userId) => {
    if (userId.startsWith('mock-')) {
      return;
    }
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        set({ 
          streak: data.streak || 0, 
          level: data.level || 1,
          painLevel: data.pain_level,
          weight: data.weight || null,
          height: data.height || null,
          age: data.age || null,
          sex: data.sex || null,
          activityLevel: data.activity_level || null,
          goal: data.goal || null,
          preference: data.preference || '',
          region: data.region || 'North Indian',
          fullName: data.full_name || null,
          avatarUrl: data.avatar_url || null,
          selectedExercises: data.selected_exercises || [],
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  },

  updateStreak: async (userId, newStreak) => {
    try {
      set({ streak: newStreak });
      if (userId.startsWith('mock-')) return;
      await supabase
        .from('profiles')
        .update({ streak: newStreak })
        .eq('id', userId);
    } catch (error) {
      console.error('Error updating streak:', error);
    }
  },

  updateWeight: async (userId, newWeight) => {
    try {
      set({ weight: newWeight });
      if (userId.startsWith('mock-')) return;
      await supabase
        .from('profiles')
        .update({ weight: newWeight })
        .eq('id', userId);
    } catch (error) {
      console.error('Error updating weight:', error);
    }
  },

  updateSelectedExercises: async (userId, exercises) => {
    try {
      set({ selectedExercises: exercises });
      if (!userId || userId.startsWith('mock-') || userId === 'guest') return;
      await supabase
        .from('profiles')
        .update({ selected_exercises: exercises })
        .eq('id', userId);
    } catch (error) {
      console.error('Error updating selected exercises:', error);
    }
  },

  updateProfile: async (userId, updates) => {
    try {
      set({ ...updates });
      if (!userId || userId.startsWith('mock-')) return;
      
      // Map JS camelCase back to DB snake_case for the update
      const dbUpdates: any = {};
      if (updates.painLevel !== undefined) dbUpdates.pain_level = updates.painLevel;
      if (updates.activityLevel !== undefined) dbUpdates.activity_level = updates.activityLevel;
      if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
      if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
      
      // Directly map matching names
      ['weight', 'height', 'age', 'sex', 'goal', 'preference', 'region'].forEach(key => {
        if ((updates as any)[key] !== undefined) {
          dbUpdates[key] = (updates as any)[key];
        }
      });

      await supabase
        .from('profiles')
        .update(dbUpdates)
        .eq('id', userId);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  },

  getCalculatedMacros: () => {
    const { weight, height, age, sex, activityLevel, goal } = get();
    if (!age || !weight || !height) return { bmr: 0, tdee: 0, target: 0, p: 0, c: 0, f: 0 };

    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = sex === 'Male' ? bmr + 5 : bmr - 161;

    const multipliers: any = { Sedentary: 1.2, Light: 1.375, Moderate: 1.55, Active: 1.725, VeryActive: 1.9 };
    const tdee = bmr * (multipliers[activityLevel || 'Moderate'] || 1.55);

    let target = tdee;
    let p = weight * 2.0; // Default floor
    let c = 0, f = 0;

    if (goal === 'Fat loss') {
      target -= 500;
      p = (target * 0.4) / 4;
      c = (target * 0.35) / 4;
      f = (target * 0.25) / 9;
    } else if (goal === 'Muscle gain') {
      target += 300;
      p = (target * 0.3) / 4;
      c = (target * 0.5) / 4;
      f = (target * 0.2) / 9;
    } else {
      p = (target * 0.35) / 4;
      c = (target * 0.4) / 4;
      f = (target * 0.25) / 9;
    }

    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      target: Math.round(target),
      p: Math.round(p),
      c: Math.round(c),
      f: Math.round(f)
    };
  }
}));
