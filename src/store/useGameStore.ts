import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from './useAuthStore';

// ─── XP Level Formula ────────────────────────────────────────────────────────
// Level 1: 0 XP    Level 2: 500 XP   Level 3: 1200 XP  Level 4: 2100 XP
// XP needed for next level = 500 + (level-1) * 350 (easy start, gradual ramp)

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 2; l <= level; l++) {
    total += 500 + (l - 2) * 350;
  }
  return total;
}

export function levelFromXP(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) {
    level++;
    if (level >= 100) break;
  }
  return level;
}

export function progressToNextLevel(xp: number): { level: number; current: number; required: number; pct: number } {
  const level = levelFromXP(xp);
  const currentLevelXP = xpForLevel(level);
  const nextLevelXP = xpForLevel(level + 1);
  const required = nextLevelXP - currentLevelXP;
  const current = xp - currentLevelXP;
  return { level, current, required, pct: Math.min(100, Math.round((current / required) * 100)) };
}

// ─── XP Awards ────────────────────────────────────────────────────────────────
export const XP_PER_CALORIE_BURNED = 5;          // 5 XP per calorie burned
export const XP_DAILY_TARGET_BONUS = 500;        // Hit daily calorie target
export const XP_STREAK_MILESTONES: Record<number, number> = {
  3:  1000,
  7:  5000,
  14: 12000,
  21: 20000,
  30: 50000,   // 🔥 30-day streak mega reward
  60: 120000,
  100: 300000,
};

// ─── State Interface ──────────────────────────────────────────────────────────
interface GameState {
  totalXP: number;
  level: number;
  streak: number;
  lastActiveDate: string | null;
  dailyCaloriesBurned: number;
  dailyCaloriesConsumed: number;
  todayTargetHit: boolean;
  
  fetchGameStats: () => Promise<void>;
  addCaloriesBurned: (calories: number) => Promise<void>;
  setCaloriesConsumed: (calories: number) => Promise<void>;
  checkAndUpdateStreak: () => Promise<void>;
  resetDailyStats: () => void;
}

const today = () => new Date().toISOString().split('T')[0];

export const useGameStore = create<GameState>((set, get) => ({
  totalXP: 0,
  level: 1,
  streak: 0,
  lastActiveDate: null,
  dailyCaloriesBurned: 0,
  dailyCaloriesConsumed: 0,
  todayTargetHit: false,

  fetchGameStats: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId || userId.startsWith('mock-') || userId === 'guest') return;
    try {
      const todayStr = today();
      // Fetch profile for XP/streak
      const { data: profile } = await supabase
        .from('profiles')
        .select('xp, level, streak, last_active_date')
        .eq('id', userId)
        .single();
        
      if (profile) {
        set({
          totalXP: profile.xp || 0,
          level: profile.level || 1,
          streak: profile.streak || 0,
          lastActiveDate: profile.last_active_date,
        });
      }

      // Fetch daily stats
      const { data: daily } = await supabase
        .from('daily_stats')
        .select('calories_burned, calories_consumed')
        .eq('user_id', userId)
        .eq('date', todayStr)
        .single();
        
      if (daily) {
        set({
          dailyCaloriesBurned: daily.calories_burned || 0,
          dailyCaloriesConsumed: daily.calories_consumed || 0,
          todayTargetHit: (daily.calories_burned || 0) >= 300,
        });
      } else {
        set({ dailyCaloriesBurned: 0, dailyCaloriesConsumed: 0, todayTargetHit: false });
      }
    } catch (e) {
      console.warn('Error fetching game stats:', e);
    }
  },

  addCaloriesBurned: async (calories) => {
    if (calories <= 0) return;
    const s = get();
    const xpEarned = Math.round(calories * XP_PER_CALORIE_BURNED);
    let newTotalXP = s.totalXP + xpEarned;
    const newCalories = s.dailyCaloriesBurned + calories;
    let newLevel = levelFromXP(newTotalXP);

    let targetHit = s.todayTargetHit;
    if (!s.todayTargetHit && newCalories >= 300) {
      targetHit = true;
      newTotalXP += XP_DAILY_TARGET_BONUS;
      newLevel = levelFromXP(newTotalXP);
      // Wait to check streak until after
      setTimeout(() => get().checkAndUpdateStreak(), 0);
    }

    set({
      totalXP: newTotalXP,
      level: newLevel,
      dailyCaloriesBurned: newCalories,
      todayTargetHit: targetHit,
    });

    const userId = useAuthStore.getState().user?.id;
    if (!userId || userId.startsWith('mock-') || userId === 'guest') return;

    // Persist to backend
    await supabase.from('profiles').update({ xp: newTotalXP, level: newLevel }).eq('id', userId);
    
    // Upsert daily stats
    await supabase.from('daily_stats').upsert({
      user_id: userId,
      date: today(),
      calories_burned: newCalories,
    }, { onConflict: 'user_id,date' });
  },

  setCaloriesConsumed: async (calories) => {
    set({ dailyCaloriesConsumed: calories });
    
    const userId = useAuthStore.getState().user?.id;
    if (!userId || userId.startsWith('mock-') || userId === 'guest') return;
    
    await supabase.from('daily_stats').upsert({
      user_id: userId,
      date: today(),
      calories_consumed: calories,
    }, { onConflict: 'user_id,date' });
  },

  checkAndUpdateStreak: async () => {
    const s = get();
    const todayStr = today();
    const lastDate = s.lastActiveDate;

    if (lastDate === todayStr) return; // Already counted today

    let newStreak = 1;
    if (lastDate) {
      const last = new Date(lastDate);
      const now = new Date(todayStr);
      const diffDays = Math.round((now.getTime() - last.getTime()) / 86400000);
      if (diffDays === 1) {
        newStreak = s.streak + 1; // Consecutive day
      } else {
        newStreak = 1; // Streak broken
      }
    }

    let milestoneXP = 0;
    if (XP_STREAK_MILESTONES[newStreak]) {
      milestoneXP = XP_STREAK_MILESTONES[newStreak];
    }

    const newTotalXP = s.totalXP + milestoneXP;
    const newLevel = levelFromXP(newTotalXP);

    set({
      streak: newStreak,
      lastActiveDate: todayStr,
      totalXP: newTotalXP,
      level: newLevel,
    });

    const userId = useAuthStore.getState().user?.id;
    if (!userId || userId.startsWith('mock-') || userId === 'guest') return;
    await supabase.from('profiles').update({
      streak: newStreak,
      last_active_date: todayStr,
      xp: newTotalXP,
      level: newLevel,
    }).eq('id', userId);
  },

  resetDailyStats: () => {
    const s = get();
    const todayStr = today();
    if (s.lastActiveDate !== todayStr) {
      set({
        dailyCaloriesBurned: 0,
        dailyCaloriesConsumed: 0,
        todayTargetHit: false,
      });
    }
  }
}));
