export type Point3D = { x: number; y: number; z?: number; visibility?: number };

export const calculateAngle2D = (a: Point3D, b: Point3D, c: Point3D): number => {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs(radians * (180.0 / Math.PI));
  if (angle > 180.0) {
    angle = 360.0 - angle;
  }
  return angle;
};

// Calculates angle and accounts for 3D depth if available
export const calculateAngle3D = (a: Point3D, b: Point3D, c: Point3D): number => {
  if (a.z !== undefined && b.z !== undefined && c.z !== undefined) {
    const ba = [a.x - b.x, a.y - b.y, a.z - b.z];
    const bc = [c.x - b.x, c.y - b.y, c.z - b.z];
    
    const dotProduct = ba[0]*bc[0] + ba[1]*bc[1] + ba[2]*bc[2];
    const magBA = Math.sqrt(ba[0]*ba[0] + ba[1]*ba[1] + ba[2]*ba[2]);
    const magBC = Math.sqrt(bc[0]*bc[0] + bc[1]*bc[1] + bc[2]*bc[2]);
    
    let angle = Math.acos(dotProduct / (magBA * magBC));
    return angle * (180.0 / Math.PI);
  }
  return calculateAngle2D(a, b, c);
};
