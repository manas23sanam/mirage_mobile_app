import { Tabs } from 'expo-router';
import { Home, Dumbbell, Activity, Salad, Flame } from 'lucide-react-native';
import { View } from 'react-native';
import GlobalHeader from '../../components/GlobalHeader';
import { Colors } from '../../theme/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <GlobalHeader />,
        headerShown: true,
        tabBarStyle: {
          backgroundColor: Colors.bg1,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: 10,
          paddingTop: 6,
          height: 70,
        },
        tabBarActiveTintColor: Colors.neon,
        tabBarInactiveTintColor: Colors.gray1,
        sceneStyle: { backgroundColor: Colors.bg0 },
      }}
    >
      {/* ── Hidden screens — not in bottom nav ── */}
      <Tabs.Screen name="leaderboard" options={{ href: null }} />
      <Tabs.Screen name="profile"     options={{ href: null }} />
      <Tabs.Screen name="coach"       options={{ href: null }} />
      <Tabs.Screen name="posture"     options={{ href: null }} />

      {/* ══ VISIBLE 5 TABS ══ */}

      {/* 1 — Home */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size - 2} />,
        }}
      />

      {/* 2 — Exercises */}
      <Tabs.Screen
        name="exercises-tab"
        options={{
          title: 'Exercises',
          tabBarIcon: ({ color, size }) => <Dumbbell color={color} size={size - 2} />,
        }}
      />

      {/* 3 — Run (center floating button) */}
      <Tabs.Screen
        name="running"
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={{
              backgroundColor: Colors.neon,
              borderRadius: 32,
              width: 56,
              height: 56,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              shadowColor: Colors.neon,
              shadowOpacity: 0.45,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 4 },
              elevation: 8,
            }}>
              <Activity color="#000" size={24} />
            </View>
          ),
        }}
      />

      {/* 4 — Diet */}
      <Tabs.Screen
        name="diet"
        options={{
          title: 'Diet',
          tabBarIcon: ({ color, size }) => <Salad color={color} size={size - 2} />,
        }}
      />

      {/* 5 — Streak */}
      <Tabs.Screen
        name="streak-tab"
        options={{
          title: 'Streak',
          tabBarIcon: ({ color, size }) => <Flame color={color} size={size - 2} />,
        }}
      />

    </Tabs>
  );
}
