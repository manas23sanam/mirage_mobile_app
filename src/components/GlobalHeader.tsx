import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Menu } from 'lucide-react-native';
import { useUIStore } from '../store/useUIStore';
import { Colors } from '../theme/colors';

export default function GlobalHeader() {
  const insets = useSafeAreaInsets();
  const { openMenu } = useUIStore();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <Text style={styles.logo}>Mirage<Text style={{color: Colors.neon}}>Fit</Text></Text>
      <Pressable
        onPress={openMenu}
        style={styles.menuBtn}
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        <Menu color={Colors.white} size={26} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: Colors.bg0,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    zIndex: 50,
    elevation: 50,
  },
  logo: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.5,
  },
  menuBtn: {
    padding: 10,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  }
});
