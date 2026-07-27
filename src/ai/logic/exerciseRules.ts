export type Phase = 'START' | 'DOWN' | 'BOTTOM' | 'UP';

export interface ExerciseRule {
  name: string;
  category: string;
  joints: string[];
  stages: {
    start: (angles: any) => boolean;
    down: (angles: any) => boolean;
    bottom: (angles: any) => boolean;
    up: (angles: any) => boolean;
  };
  validPosture: (angles: any) => { valid: boolean; errors: string[] };
}

export const exercisesRules: Record<string, ExerciseRule> = {
  SQUATS: {
    name: 'Squat',
    category: 'Legs',
    joints: ['hip', 'knee', 'ankle'],
    stages: {
      start: (angles) => angles.knee > 160 && angles.hip > 160,
      down: (angles) => angles.knee < 140 && angles.knee > 90,
      bottom: (angles) => angles.knee <= 90 && angles.hip <= 100,
      up: (angles) => angles.knee > 90 && angles.knee < 160
    },
    validPosture: (angles) => {
      const errors = [];
      if (angles.spine && angles.spine < 140) errors.push('Keep your chest up and back straight');
      return { valid: errors.length === 0, errors };
    }
  },
  PUSH_UP: {
    name: 'Push Up',
    category: 'Chest',
    joints: ['elbow', 'shoulder', 'hip'],
    stages: {
      start: (angles) => angles.elbow > 160,
      down: (angles) => angles.elbow < 140 && angles.elbow > 90,
      bottom: (angles) => angles.elbow <= 90,
      up: (angles) => angles.elbow > 90 && angles.elbow < 160
    },
    validPosture: (angles) => {
      const errors = [];
      if (angles.hip && (angles.hip < 160 || angles.hip > 200)) errors.push('Keep your core tight, don\'t let hips sag');
      return { valid: errors.length === 0, errors };
    }
  },
  LUNGE: {
    name: 'Lunge',
    category: 'Legs',
    joints: ['knee', 'hip'],
    stages: {
      start: (angles) => angles.frontKnee > 160 && angles.backKnee > 160,
      down: (angles) => angles.frontKnee < 140 && angles.frontKnee > 95,
      bottom: (angles) => angles.frontKnee <= 95 && angles.backKnee <= 100,
      up: (angles) => angles.frontKnee > 95 && angles.frontKnee < 160
    },
    validPosture: (angles) => {
      const errors = [];
      if (angles.spine && angles.spine < 160) errors.push('Keep your torso upright');
      return { valid: errors.length === 0, errors };
    }
  },
  PLANK: {
    name: 'Plank',
    category: 'Core',
    joints: ['elbow', 'shoulder', 'hip', 'knee'],
    stages: {
      start: (angles) => angles.elbow > 80 && angles.elbow < 100 && angles.hip > 160,
      down: (angles) => false, // Isometric
      bottom: (angles) => false,
      up: (angles) => false
    },
    validPosture: (angles) => {
      const errors = [];
      if (angles.hip && (angles.hip < 160 || angles.hip > 200)) errors.push('Keep your back flat and hips level');
      if (angles.knee && angles.knee < 160) errors.push('Keep your legs straight');
      return { valid: errors.length === 0, errors };
    }
  },
  DEADLIFT: {
    name: 'Deadlift',
    category: 'Back',
    joints: ['hip', 'knee', 'spine'],
    stages: {
      start: (angles) => angles.hip < 100 && angles.knee < 130, // Bottom setup
      up: (angles) => angles.hip > 100 && angles.hip < 160,
      bottom: (angles) => angles.hip >= 160 && angles.knee >= 160, // Top lockout
      down: (angles) => angles.hip < 160 && angles.hip > 100
    },
    validPosture: (angles) => {
      const errors = [];
      if (angles.spine && angles.spine < 160) errors.push('Keep your back flat and neutral spine!');
      return { valid: errors.length === 0, errors };
    }
  }
};
