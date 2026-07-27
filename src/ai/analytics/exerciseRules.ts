// src/ai/analytics/exerciseRules.ts
import { Keypoint } from '@tensorflow-models/pose-detection';

export type Phase = 'START' | 'ECCENTRIC' | 'BOTTOM' | 'CONCENTRIC';

export interface ExerciseRule {
  exerciseId: string;
  exerciseName: string;
  stages: {
    isStart: (angles: Record<string, number>) => boolean;
    isBottom: (angles: Record<string, number>) => boolean;
  };
  validPosture: (angles: Record<string, number>) => { valid: boolean; errors: string[] };
  cues: string[];
}

export function calculateAngle(a?: Keypoint, b?: Keypoint, c?: Keypoint): number {
  if (!a || !b || !c) return 180;
  
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) -
    Math.atan2(a.y - b.y, a.x - b.x);
    
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) {
    angle = 360 - angle;
  }
  return angle;
}

export function extractAngles(keypoints: Keypoint[]): Record<string, number> {
  if (!keypoints || keypoints.length < 33) return {};

  const kp = (name: string) => keypoints.find((k) => k.name === name);

  const leftShoulder = kp('left_shoulder');
  const leftHip = kp('left_hip');
  const leftKnee = kp('left_knee');
  const leftAnkle = kp('left_ankle');
  const leftElbow = kp('left_elbow');
  const leftWrist = kp('left_wrist');

  const rightShoulder = kp('right_shoulder');
  const rightHip = kp('right_hip');
  const rightKnee = kp('right_knee');
  const rightAnkle = kp('right_ankle');
  const rightElbow = kp('right_elbow');
  const rightWrist = kp('right_wrist');

  return {
    leftHipAngle: calculateAngle(leftShoulder, leftHip, leftKnee),
    leftKneeAngle: calculateAngle(leftHip, leftKnee, leftAnkle),
    leftElbowAngle: calculateAngle(leftShoulder, leftElbow, leftWrist),
    rightHipAngle: calculateAngle(rightShoulder, rightHip, rightKnee),
    rightKneeAngle: calculateAngle(rightHip, rightKnee, rightAnkle),
    rightElbowAngle: calculateAngle(rightShoulder, rightElbow, rightWrist),
  };
}

export const exerciseRules: Record<string, ExerciseRule> = {
  default: {
    exerciseId: 'default',
    exerciseName: 'Exercise',
    stages: {
      isStart: (angles) => (angles.leftElbowAngle > 150),
      isBottom: (angles) => (angles.leftElbowAngle < 50),
    },
    validPosture: () => ({ valid: true, errors: [] }),
    cues: ['Keep steady', 'Control the movement'],
  },
  
  squat: { 
    exerciseId: 'squat',
    exerciseName: 'Squat',
    stages: {
      isStart: (angles) => (angles.leftKneeAngle > 160),
      isBottom: (angles) => (angles.leftKneeAngle < 100),
    },
    validPosture: (angles) => {
      const errors: string[] = [];
      if (angles.leftHipAngle < 45) errors.push('Torso leaning too far forward');
      return { valid: errors.length === 0, errors };
    },
    cues: ['Sit back', 'Keep chest up', 'Drive through heels'],
  },
  
  push_up: {
    exerciseId: 'push_up',
    exerciseName: 'Push-Up',
    stages: {
      isStart: (angles) => (angles.leftElbowAngle > 160),
      isBottom: (angles) => (angles.leftElbowAngle < 90),
    },
    validPosture: (angles) => {
      const errors: string[] = [];
      if (angles.leftHipAngle < 150) errors.push('Hips sagging - keep body straight');
      return { valid: errors.length === 0, errors };
    },
    cues: ['Body in straight line', 'Core tight', 'Elbows tucked'],
  }
};

export function getRuleForExercise(exerciseId: string, nameFallback: string): ExerciseRule {
  const normalizedName = nameFallback.toLowerCase();
  if (normalizedName.includes('squat')) return exerciseRules['squat'];
  if (normalizedName.includes('push')) return exerciseRules['push_up'];
  return exerciseRules[exerciseId] || exerciseRules['default'];
}
