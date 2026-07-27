// src/ai/analytics/poseConfig.ts

export interface TargetAngle {
  jointCenter: string; // e.g., 'left_knee'
  point1: string;      // e.g., 'left_hip'
  point2: string;      // e.g., 'left_ankle'
  targetAngle: number;
  marginOfError: number;
}

export interface PoseConfig {
  id: string;
  name: string;
  targets: TargetAngle[];
}

export const poseConfigs: Record<string, PoseConfig> = {
  // y1: Mountain Pose (Tadasana)
  // Perfectly straight body
  'y1': {
    id: 'y1',
    name: 'Mountain Pose',
    targets: [
      { jointCenter: 'left_hip', point1: 'left_shoulder', point2: 'left_knee', targetAngle: 180, marginOfError: 15 },
      { jointCenter: 'left_knee', point1: 'left_hip', point2: 'left_ankle', targetAngle: 180, marginOfError: 15 },
      { jointCenter: 'right_hip', point1: 'right_shoulder', point2: 'right_knee', targetAngle: 180, marginOfError: 15 },
      { jointCenter: 'right_knee', point1: 'right_hip', point2: 'right_ankle', targetAngle: 180, marginOfError: 15 }
    ]
  },
  
  // y2: Warrior I
  // Front knee bent ~90, back leg straight ~180
  'y2': {
    id: 'y2',
    name: 'Warrior I',
    targets: [
      { jointCenter: 'left_knee', point1: 'left_hip', point2: 'left_ankle', targetAngle: 90, marginOfError: 25 },
      { jointCenter: 'right_knee', point1: 'right_hip', point2: 'right_ankle', targetAngle: 180, marginOfError: 20 },
    ]
  },

  // y3: Warrior II
  'y3': {
    id: 'y3',
    name: 'Warrior II',
    targets: [
      { jointCenter: 'left_knee', point1: 'left_hip', point2: 'left_ankle', targetAngle: 90, marginOfError: 25 },
      { jointCenter: 'right_knee', point1: 'right_hip', point2: 'right_ankle', targetAngle: 180, marginOfError: 20 },
      // arms parallel to ground (shoulder angle with hip and wrist ~ 90 degrees)
      { jointCenter: 'left_shoulder', point1: 'left_hip', point2: 'left_wrist', targetAngle: 90, marginOfError: 20 },
      { jointCenter: 'right_shoulder', point1: 'right_hip', point2: 'right_wrist', targetAngle: 90, marginOfError: 20 }
    ]
  }
};

export function getPoseConfig(id: string): PoseConfig | null {
  return poseConfigs[id] || null;
}
