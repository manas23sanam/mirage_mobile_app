import { calculateAngle2D, calculateAngle3D, Point3D } from './jointAngleCalculator';

export const extractAngles = (landmarks: any[]) => {
  // Assuming BlazePose landmark indices (0-32)
  const getLM = (idx: number): Point3D => landmarks[idx] || {x: 0, y: 0};

  // Joints
  const leftShoulder = getLM(11);
  const rightShoulder = getLM(12);
  const leftHip = getLM(23);
  const rightHip = getLM(24);
  const leftKnee = getLM(25);
  const rightKnee = getLM(26);
  const leftAnkle = getLM(27);
  const rightAnkle = getLM(28);
  const leftElbow = getLM(13);
  const rightElbow = getLM(14);
  const leftWrist = getLM(15);
  const rightWrist = getLM(16);

  // Average spine (mid-shoulder to mid-hip)
  const midShoulder = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 };
  const midHip = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 };

  // Determine visibility-based primary side (for side-profile exercises like squats)
  const isLeftVisible = (leftHip.visibility || 1) > (rightHip.visibility || 1);

  return {
    knee: calculateAngle2D(
      isLeftVisible ? leftHip : rightHip,
      isLeftVisible ? leftKnee : rightKnee,
      isLeftVisible ? leftAnkle : rightAnkle
    ),
    hip: calculateAngle2D(
      isLeftVisible ? leftShoulder : rightShoulder,
      isLeftVisible ? leftHip : rightHip,
      isLeftVisible ? leftKnee : rightKnee
    ),
    elbow: calculateAngle2D(
      isLeftVisible ? leftShoulder : rightShoulder,
      isLeftVisible ? leftElbow : rightElbow,
      isLeftVisible ? leftWrist : rightWrist
    ),
    spine: calculateAngle2D(
      {x: midShoulder.x, y: midShoulder.y - 100}, // arbitrary point above shoulder for vertical ref
      midShoulder,
      midHip
    ),
    frontKnee: calculateAngle2D(leftHip, leftKnee, leftAnkle), // for lunges
    backKnee: calculateAngle2D(rightHip, rightKnee, rightAnkle) // for lunges
  };
};
