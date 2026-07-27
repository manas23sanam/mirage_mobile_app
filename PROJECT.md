# Project: MirageFit V2

## Architecture
MirageFit V2 is a React Native mobile application built with Expo (v54), TypeScript, Expo Router for navigation, Supabase for backend database and storage, and Zustand for state management.

### Key Modules:
1. **Authentication**: Manages sessions and profiles (`src/store/useAuthStore.ts`, `src/store/useProfileStore.ts`, `src/app/(auth)/login.tsx`).
2. **Dashboard**: Central dashboard showing daily calories burned, streaks, weekly schedule, and recent workouts (`src/app/(tabs)/dashboard.tsx`).
3. **GPS Runner**: Outdoor run tracker utilizing `expo-location` (`src/app/(tabs)/running.tsx`).
4. **Exercise Library**: Manual log and AI Coach entry points (`src/app/(hamburger)/exercises.tsx`).
5. **Posture AI**: Real-time camera scanner providing live score (0-100) and feedback (`src/app/(hamburger)/posture.tsx`).
6. **Social & Gamification Engine**: Zustand store tracking XP, level-up milestones, leaderboards, inviting friends, and generating beautiful social share cards (`src/store/useGamificationStore.ts`, `src/app/(tabs)/leaderboard.tsx`).
7. **Diet Plan (Untouched)**: Core nutrition and meal planner module (`src/app/(hamburger)/diet.tsx`, `src/store/useDietStore.ts`).

## Code Layout
- `src/app/` - Application routes and screens.
- `src/app/(auth)/` - Login, signup, and authentication flows.
- `src/app/(tabs)/` - Tab navigation: dashboard, coach, running, leaderboard, profile.
- `src/app/(hamburger)/` - Drawer navigation: diet, exercises, posture.
- `src/store/` - Zustand global stores.
- `src/components/` - Shared UI components.
- `src/ai/` - AI engine, posture rules, feedback engine, rep counter, joint angle calculation.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| M1 | Login Redesign | Refactor `src/app/index.tsx` & `login.tsx` for a seamless Name + Phone Number login without sales pitch. | None | PLANNED |
| M2 | Gamification & XP Engine | Build Zustand store tracking XP, streaks, levels, calories, 30-day streak massive XP, and Level 1 ease. | None | PLANNED |
| M3 | Central Unified Dashboard | Rebuild dashboard with editable Weekly Schedule Planner and Unified Calorie Summation. | M2 | PLANNED |
| M4 | GPS Runner | Track Distance, Pace, Calories using `expo-location` and push calories to unified dashboard. | M3 | PLANNED |
| M5 | Viral Marketing & Social Engine | Invite friends, Global Leaderboard, and Share Card (Mirror Selfie + Level/Streak overlay via Supabase). | M2, M3 | PLANNED |
| M6 | Posture AI Enhancements | Live 0-100 Score and precise text feedback without linking to XP engine. | None | PLANNED |

## Interface Contracts
- **useGamificationStore ↔ Dashboard / GPS Runner / Exercises**: All calorie-burning sources must log/add to gamification store or unified calorie summation.
- **useGamificationStore ↔ useProfileStore**: Level and Streak values are shared/synchronized. Gamification store rewards consistency (streaks, calories).
- **Supabase Storage ↔ Share Card**: Supabase storage bucket `selfies` or similar is used for uploading mirror selfies, overlaying stats, and exporting.
- **Posture AI**: Self-contained engine (`src/app/(hamburger)/posture.tsx`, utilizing feedbackEngine or custom rule). Output must not award XP.
