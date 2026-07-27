import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function PostureTab() {
  const router = useRouter();
  useEffect(() => {
    setTimeout(() => router.replace('/(hamburger)/posture' as any), 1);
  }, []);
  return (
    <View style={styles.container}>
      <ActivityIndicator color="#00d2ff" size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505', alignItems: 'center', justifyContent: 'center' },
});
