# Original User Request

## Initial Request — 2026-07-02T02:37:49+05:30

# MirageFit V2: Execution Master Plan

The Diet Plan module is fully completed. DO NOT touch the Diet Plan code (`src/app/(hamburger)/diet.tsx`, `useDietStore.ts`). 

Your mission is to execute the remaining massive MirageFit V2 architecture. Always ask: "Is this feasible? Does it help the user? Will people use it?" before writing a feature.

Working directory: C:\Users\BIT\OneDrive\Desktop\mirage-mobile
Integrity mode: development

## Requirements

### R1. Login Redesign
Refactor `src/app/index.tsx`. Remove the hectic sales pitch. The login input must be frictionless: ask ONLY for Phone Number and Name. Model the UI after top-tier consumer apps.

### R2. Gamification & XP Engine
Build a centralized Zustand gamification store. 
- Earning XP is tied to Calories Burned and Streaks.
- Level 1 must be exceptionally easy to achieve.
- 30-day streaks must award massive XP drops.
- Posture AI is completely independent and does NOT award XP.

### R3. Central Unified Dashboard
Build the new Dashboard. 
- Implement a Weekly Schedule Planner.
- Implement Unified Calorie Summation: All calories burned from the AI Scanner, Manual Exercises, and the GPS Runner must sum into one central daily variable on the dashboard.

### R4. GPS Runner
Build a minimalist GPS running interface (`expo-location`). Track Distance, Pace, and calculate Calories burned. Push the calories to the unified Dashboard sum.

### R5. Viral Marketing & Social Engine
The marketing strategy relies on organic public promotion. 
- Build a Global Leaderboard.
- Build an "Invite Friends" section.
- Build the "Share Card" feature: Allow users to generate a beautiful branded card combining a Mirror Selfie (Supabase upload) with their Level/Streak overlay, optimized for sharing to social media.

### R6. Posture AI Enhancements
Rebuild the Posture AI engine to output a live 0-100 Score and provide precise textual feedback. Do NOT link this to the XP engine.

## Acceptance Criteria
- [ ] `index.tsx` is simplified to Phone Number and Name login.
- [ ] Gamification math is simple and effectively rewards consistency.
- [ ] The dashboard flawlessly aggregates Calorie Burns from all disparate fitness modules (Running, Manual, AI).
- [ ] The Social Share card successfully generates an exportable image featuring the user's selfie and MirageFit stats.
- [ ] The Diet Planner codebase remains completely untouched and unbroken.

## Follow-up — 2026-07-01T21:09:48Z

"i hope you rembember to fetch the basics from web version"

Note: The UI Engineers and Full Stack developers must heavily utilize the existing React Web Version (`C:\Users\BIT\OneDrive\Desktop\mirage-react\`) as their foundational base for the UI placements, layout basics, and the gamification/leaderboard data structures. Sync the mobile app closely with what has already been built on the web!

## Follow-up — 2026-07-02T03:46:57Z

"i want designer to be active to look at the design fit to mobile size and good user interactiom"

Note: A dedicated Designer/UI subagent must review the layout of all new components (especially the Dashboard, Leaderboard, and simplified Login) to guarantee perfect mobile responsiveness and highly polished user interactions.
