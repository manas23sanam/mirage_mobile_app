import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';

export interface WorkoutSet {
  goalReps: number;
  completedReps: number;
  weight?: number; // per set override
}

export interface WorkoutLog {
  id: string;
  userId: string;
  exerciseName: string;
  category: string;
  equipment: string;
  totalSuggestedReps: number;
  totalCompletedReps: number;
  completionPercentage: number;
  trainingVolume: number;
  caloriesBurned: number;
  sets: WorkoutSet[];
  timestamp: string;
}

interface HistoryState {
  logs: WorkoutLog[];
  addLog: (log: WorkoutLog) => Promise<void>;
  fetchLogs: (userId: string) => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  logs: [],
  addLog: async (log) => {
    // Optimistic update
    set({ logs: [log, ...get().logs] });
    
    try {
      const dbLog = {
        id: log.id,
        user_id: log.userId,
        exercise_name: log.exerciseName,
        category: log.category,
        equipment: log.equipment,
        total_suggested_reps: log.totalSuggestedReps,
        total_completed_reps: log.totalCompletedReps,
        completion_percentage: log.completionPercentage,
        training_volume: log.trainingVolume,
        calories_burned: log.caloriesBurned,
        sets: log.sets,
        timestamp: log.timestamp
      };
      const { error } = await supabase.from('workout_logs').insert([dbLog]);
      if (error) console.error('Error saving workout log:', error);
    } catch (e) {
      console.error(e);
    }
  },
  fetchLogs: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('workout_logs')
        .select('*')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false });
        
      if (!error && data) {
        const mappedLogs: WorkoutLog[] = data.map((row: any) => ({
          id: row.id,
          userId: row.user_id,
          exerciseName: row.exercise_name,
          category: row.category,
          equipment: row.equipment,
          totalSuggestedReps: row.total_suggested_reps,
          totalCompletedReps: row.total_completed_reps,
          completionPercentage: row.completion_percentage,
          trainingVolume: row.training_volume,
          caloriesBurned: row.calories_burned,
          sets: row.sets,
          timestamp: row.timestamp
        }));
        set({ logs: mappedLogs });
      }
    } catch (e) {
      console.error(e);
    }
  }
}));
