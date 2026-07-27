// src/ai/analytics/feedbackEngine.ts
import { ExerciseRule } from './exerciseRules';

export class FeedbackEngine {
  public getFeedback(rule: ExerciseRule, angles: Record<string, number>): { message: string; accuracy: number; valid: boolean } {
    const { valid, errors } = rule.validPosture(angles);
    
    let accuracy = 100;
    if (!valid) {
      accuracy = Math.max(50, 100 - (errors.length * 20)); // Strong penalty for bad form
    }

    // Prioritize the first error for real-time cues
    let message = 'PERFECT REP';
    if (errors.length > 0) {
      message = errors[0].toUpperCase();
    } else if (Math.random() < 0.05) {
      // Randomly show a generic cue even on good reps sometimes
      message = rule.cues[Math.floor(Math.random() * rule.cues.length)].toUpperCase();
    }

    return {
      message,
      accuracy,
      valid
    };
  }
}

export const calculateCalories = (weightKg: number, durationMinutes: number, met: number) => {
  return (met * weightKg * (durationMinutes / 60)).toFixed(1);
};

export const getMETForExercise = (id: string) => {
  // Mock MET implementation
  const metMap: Record<string, number> = {
    'c7': 8.0, // Squat
    'push_up': 8.0,
  };
  return metMap[id] || 5.0;
};

export const estimateExerciseDuration = (reps: number, sets: number, rest: boolean = true) => {
  return (reps * 3 * sets) / 60 + (rest ? sets * 1 : 0);
};
