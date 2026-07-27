import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Colors } from '../../theme/colors';
import { SwitchCamera, Activity } from 'lucide-react-native';
import Svg, { Line, Circle, Text as SvgText, G } from 'react-native-svg';

const { height, width } = Dimensions.get('window');
const CAMERA_HEIGHT = height * 0.75; // Approx 80% when including safe areas

export default function PostureScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  
  const [postureScore, setPostureScore] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState('POSITION YOURSELF IN FRAME');
  const [isScanning, setIsScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState(0); // 0 = idle, 1 = detecting, 2 = skeleton, 3 = angles/score

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    if (!isScanning) return;
    
    // Phase 1: Detecting Person
    setStatusMsg('DETECTING PERSON...');
    setScanPhase(1);

    const t1 = setTimeout(() => {
      // Phase 2: Drawing Skeleton
      setStatusMsg('MAPPING SPINAL ALIGNMENT...');
      setScanPhase(2);
      
      const t2 = setTimeout(() => {
        // Phase 3: Angles & Score
        setScanPhase(3);
        const finalScore = 88; // Simulated real-time score
        setPostureScore(finalScore);
        
        if (finalScore > 90) setStatusMsg('PERFECT ALIGNMENT');
        else if (finalScore > 80) setStatusMsg('GOOD - SLIGHT NECK TILT');
        else if (finalScore > 70) setStatusMsg('MODERATE HUNCH DETECTED');
        else setStatusMsg('POOR POSTURE - STRAIGHTEN BACK');
      }, 2500);

      return () => clearTimeout(t2);
    }, 2000);

    return () => clearTimeout(t1);
  }, [isScanning]);

  const toggleCamera = () => setFacing(prev => prev === 'back' ? 'front' : 'back');

  const getScoreColor = (score: number | null) => {
    if (!score) return Colors.gray1;
    if (score > 90) return Colors.emerald;
    if (score > 80) return Colors.neon;
    if (score > 70) return '#ffb800'; // yellow
    return '#ff4444'; // red
  };

  // Skeleton Coordinates (Simulated side-profile)
  const cx = width / 2;
  const cy = CAMERA_HEIGHT / 2;
  
  // Nodes
  const head = { x: cx, y: cy - 120 };
  const neck = { x: cx + 10, y: cy - 60 };
  const shoulder = { x: cx, y: cy - 30 };
  const hip = { x: cx - 20, y: cy + 100 };
  const knee = { x: cx + 30, y: cy + 220 };
  
  const drawLine = (p1: any, p2: any, isAngle?: boolean) => (
    <Line 
      x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} 
      stroke={isAngle ? Colors.emerald : Colors.neon} 
      strokeWidth={isAngle ? 2 : 4} 
      strokeDasharray={isAngle ? "5, 5" : ""} 
    />
  );
  
  const drawNode = (p: any) => (
    <Circle cx={p.x} cy={p.y} r={6} fill={Colors.white} stroke={Colors.neon} strokeWidth={2} />
  );

  return (
    <View style={styles.container}>
      {/* 80% Camera Frame */}
      <View style={styles.cameraBox}>
        {!permission?.granted ? (
          <Pressable onPress={requestPermission} style={styles.permissionBtn}>
            <Text style={{ color: Colors.neon, fontSize: 16, fontWeight: 'bold' }}>Enable Camera Access</Text>
          </Pressable>
        ) : (
          <>
            <CameraView style={StyleSheet.absoluteFill} facing={facing} />
            
            <View style={styles.cameraHeader}>
              <View style={styles.kineBadge}>
                <Activity color={Colors.neon} size={16} />
                <Text style={styles.kineText}>AI KINEMATICS</Text>
              </View>
              <TouchableOpacity style={styles.flipBtn} onPress={toggleCamera}>
                <SwitchCamera color={Colors.white} size={22} />
              </TouchableOpacity>
            </View>

            {/* Skeleton Overlay */}
            {(scanPhase >= 2) && (
              <View style={StyleSheet.absoluteFill}>
                <Svg height="100%" width="100%">
                  {/* Bones */}
                  {drawLine(head, neck)}
                  {drawLine(neck, shoulder)}
                  {drawLine(shoulder, hip)}
                  {drawLine(hip, knee)}
                  
                  {/* Nodes */}
                  {drawNode(head)}
                  {drawNode(neck)}
                  {drawNode(shoulder)}
                  {drawNode(hip)}
                  {drawNode(knee)}

                  {/* Angles Phase */}
                  {scanPhase === 3 && (
                    <G>
                      {/* Vertical reference line */}
                      {drawLine(neck, { x: neck.x, y: hip.y }, true)}
                      
                      <SvgText x={neck.x + 15} y={neck.y + 30} fill={Colors.emerald} fontSize="14" fontWeight="bold">
                        14° (Neck)
                      </SvgText>
                      <SvgText x={hip.x - 60} y={hip.y - 40} fill={Colors.emerald} fontSize="14" fontWeight="bold">
                        172° (Spine)
                      </SvgText>
                    </G>
                  )}
                </Svg>
              </View>
            )}

            {/* Scanner Borders */}
            <View style={[styles.corner, { top: 20, left: 20, borderTopWidth: 4, borderLeftWidth: 4 }]} />
            <View style={[styles.corner, { top: 20, right: 20, borderTopWidth: 4, borderRightWidth: 4 }]} />
            <View style={[styles.corner, { bottom: 20, left: 20, borderBottomWidth: 4, borderLeftWidth: 4 }]} />
            <View style={[styles.corner, { bottom: 20, right: 20, borderBottomWidth: 4, borderRightWidth: 4 }]} />
          </>
        )}
      </View>

      {/* 20% Status & Score Panel */}
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.title}>Posture Score</Text>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/dashboard')} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>CLOSE</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.scoreRow}>
          <Text style={[styles.scoreNumber, { color: getScoreColor(postureScore) }]}>
            {postureScore ? postureScore : '--'}
          </Text>
          <View style={styles.statusCol}>
            <Text style={styles.statusLabel}>STATUS</Text>
            <Text style={[styles.statusMsg, { color: scanPhase === 0 ? Colors.gray1 : Colors.white }]}>
              {statusMsg}
            </Text>
          </View>
        </View>

        {scanPhase === 0 && permission?.granted && (
          <TouchableOpacity style={styles.startBtn} onPress={() => setIsScanning(true)}>
            <Text style={styles.startBtnText}>START AI SCAN</Text>
          </TouchableOpacity>
        )}

        {scanPhase > 0 && scanPhase < 3 && (
          <TouchableOpacity style={[styles.startBtn, { backgroundColor: 'rgba(255,255,255,0.1)' }]} disabled>
            <Text style={[styles.startBtnText, { color: Colors.white }]}>SCANNING...</Text>
          </TouchableOpacity>
        )}
        
        {scanPhase === 3 && (
          <TouchableOpacity style={styles.startBtn} onPress={() => { setIsScanning(false); setScanPhase(0); setPostureScore(null); setStatusMsg('POSITION YOURSELF IN FRAME'); }}>
            <Text style={styles.startBtnText}>RESCAN</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg0 },
  cameraBox: { 
    height: CAMERA_HEIGHT, 
    width: '100%', 
    backgroundColor: '#0a0a0a', 
    borderBottomLeftRadius: 30, 
    borderBottomRightRadius: 30, 
    overflow: 'hidden',
    position: 'relative'
  },
  cameraHeader: { position: 'absolute', top: 50, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kineBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(0,210,255,0.3)' },
  kineText: { color: Colors.neon, fontSize: 12, fontWeight: 'bold', letterSpacing: 1, marginLeft: 6 },
  flipBtn: { backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  permissionBtn: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: Colors.neon },
  
  panel: { flex: 1, padding: 24, justifyContent: 'center' },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { color: Colors.white, fontSize: 20, fontWeight: '800' },
  closeBtn: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  closeBtnText: { color: Colors.white, fontSize: 12, fontWeight: 'bold' },
  
  scoreRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  scoreNumber: { fontSize: 72, fontWeight: '900', letterSpacing: -2, width: 110 },
  statusCol: { flex: 1, marginLeft: 10, justifyContent: 'center' },
  statusLabel: { color: Colors.gray1, fontSize: 11, fontWeight: 'bold', letterSpacing: 1.5, marginBottom: 4 },
  statusMsg: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  
  startBtn: { backgroundColor: Colors.neon, paddingVertical: 18, borderRadius: 16, alignItems: 'center', shadowColor: Colors.neon, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  startBtnText: { color: '#000', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});
