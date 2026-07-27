// MIRAGEFit Calorie Calculator
// MET values follow Ainsworth et al. Compendium of Physical Activities (2011/2024 update)
// Formula: kcal/min = (MET × 3.5 × bodyWeight_kg) / 200

import { exercisesData } from '../../data/exercisesData';
import { yogaData } from '../../data/yogaData';

/**
 * Get MET value for a gym exercise by its ID.
 * Falls back to generic band if ID not found.
 */
export const getMETForExercise = (exerciseId: string): number => {
  const ex = exercisesData.find(e => e.id === exerciseId);
  if (ex) return ex.metValue;
  return 3.5; // fallback: light resistance training
};

/**
 * Get MET value for a yoga asana by its ID.
 */
export const getMETForYoga = (yogaId: string): number => {
  const pose = yogaData.find(y => y.id === yogaId);
  if (pose) return pose.metValue;
  return 2.5; // fallback: Hatha yoga
};

/**
 * Legacy MET lookup by equipment type and rep range.
 * Kept for backward compatibility.
 *
 * MET bands (Compendium):
 * - Heavy compound lifts (squat, deadlift, bench, OHP, rows): 6.0
 * - Vigorous calisthenics (push-ups, pull-ups, dips): 8.0
 * - Moderate resistance/machine/isolation: 3.5
 * - Yoga Hatha / gentle: 2.5
 * - Yoga Power/Vinyasa / advanced: 4.0
 * - Dynamic core work: 4.5
 * - Isometric holds (plank, wall sit): 3.5
 * - Stretching / mobility: 2.5
 */
export const getMetValue = (reps: number, equipment: string): number => {
  if (equipment === 'No Equipment' && reps === 0) return 2.5; // Stretching

  if (equipment === 'Equipment') {
    if (reps <= 6) return 6.0;  // Heavy compound
    if (reps <= 10) return 5.0; // Moderate compound
    return 3.5;                 // Light isolation
  }

  // Bodyweight / calisthenics
  if (reps > 15) return 8.0;  // High-intensity calisthenics
  if (reps > 8)  return 6.0;  // Moderate calisthenics
  return 4.5;                  // Light calisthenics / core
};

/**
 * Core calorie formula: kcal/min = (MET × 3.5 × weight_kg) / 200
 * @param weightKg   - User body weight in kilograms
 * @param durationMinutes - Duration of the activity in minutes
 * @param met        - MET value for the activity
 */
export const calculateCalories = (
  weightKg: number,
  durationMinutes: number,
  met: number
): number => {
  return durationMinutes * ((met * 3.5 * weightKg) / 200);
};

/**
 * Estimate exercise duration in minutes.
 * For gym exercises: time under tension + rest between sets.
 */
export const estimateExerciseDuration = (
  reps: number,
  sets: number,
  isEquipment: boolean
): number => {
  const secondsPerRep = isEquipment ? 4 : 2.5; // heavier = slower tempo
  const restSeconds = isEquipment ? 90 : 45;    // heavier = longer rest
  const timeUnderTension = reps * sets * secondsPerRep;
  const restTime = (sets - 1) * restSeconds;
  return (timeUnderTension + restTime) / 60;
};

/**
 * Calculate calories for a yoga session.
 * Uses hold duration × sets instead of reps.
 * @param weightKg        - User body weight in kg
 * @param holdSeconds     - Hold duration per set in seconds
 * @param sets            - Number of rounds/sets
 * @param metValue        - MET value for the pose (2.5 Hatha / 4.0 Vinyasa)
 */
export const calculateYogaCalories = (
  weightKg: number,
  holdSeconds: number,
  sets: number,
  metValue: number
): number => {
  const totalMinutes = (holdSeconds * sets) / 60;
  return calculateCalories(weightKg, totalMinutes, metValue);
};
