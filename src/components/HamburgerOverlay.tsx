import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useUIStore } from '../store/useUIStore';
import { User, Trophy, Apple, Settings, X, Eye, Camera, Leaf } from 'lucide-react-native';
import { Colors } from '../theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.72;

export default function HamburgerOverlay() {
  const router = useRouter();
  const { isMenuOpen, closeMenu } = useUIStore();
  const slideAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isMenuOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: DRAWER_WIDTH,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isMenuOpen]);

  if (!isMenuOpen) return null;

  const navigate = (route: string) => {
    closeMenu();
    router.push(route as any);
  };

  const menuItems = [
    {
      icon: <User color="#ffffff" size={20} />,
      label: 'Profile',
      onPress: () => navigate('/(tabs)/profile'),
    },
    {
      icon: <Trophy color="#00d2ff" size={20} />,
      label: 'Leaderboard',
      onPress: () => navigate('/(tabs)/leaderboard'),
    },
    {
      icon: <Apple color="#00e87a" size={20} />,
      label: 'Diet Plan',
      onPress: () => navigate('/(tabs)/diet'),
    },
    {
      icon: <Eye color="#a78bfa" size={20} />,
      label: 'Posture AI',
      onPress: () => navigate('/(hamburger)/posture'),
    },
    {
      icon: <Leaf color="#34d399" size={20} />,
      label: 'Yoga Studio',
      onPress: () => navigate('/(hamburger)/yoga'),
    },
    {
      icon: <Camera color="#60a5fa" size={20} />,
      label: 'AI Coach',
      onPress: () => navigate('/(tabs)/coach'),
    },
    {
      icon: <Settings color="#444444" size={20} />,
      label: 'Settings',
      onPress: () => closeMenu(),
    },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Backdrop */}
      <Animated.View
        style={[styles.backdrop, { opacity: backdropAnim }]}
        pointerEvents={isMenuOpen ? 'auto' : 'none'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} />
      </Animated.View>

      {/* Drawer */}
      <Animated.View
        style={[
          styles.drawer,
          { transform: [{ translateX: slideAnim }] },
        ]}>
        {/* Header */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>Menu</Text>
          <Pressable onPress={closeMenu} style={styles.closeButton} hitSlop={12}>
            <X color="#ffffff" size={20} />
          </Pressable>
        </View>

        {/* Menu Items */}
        <View style={styles.menuList}>
          {menuItems.map((item, index) => (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.menuItem,
                index < menuItems.length - 1 && styles.menuItemBorder,
                pressed && styles.menuItemPressed,
              ]}>
              <View style={styles.menuIcon}>{item.icon}</View>
              <Text style={styles.menuLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Footer Branding */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>MirageFit</Text>
          <Text style={styles.footerSub}>AI Fitness Platform</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Colors.bg1,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.07)',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 40,
    justifyContent: 'flex-start',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  drawerTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  closeButton: {
    padding: 4,
  },
  menuList: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    gap: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  menuItemPressed: {
    opacity: 0.6,
  },
  menuIcon: {
    width: 28,
    alignItems: 'center',
  },
  menuLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  footerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerSub: {
    color: '#333333',
    fontSize: 12,
    marginTop: 4,
    letterSpacing: 0.3,
  },
});
