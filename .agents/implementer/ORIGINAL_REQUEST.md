## 2026-07-02T00:25:53Z
Modify the existing Profile Store file `C:\Users\BIT\OneDrive\Desktop\mirage-mobile\src\store\useProfileStore.ts` to implement the Mifflin-St Jeor engine and default Indian preferences, without removing the existing Supabase sync logic or profile properties.

Detailed Instructions:
1. Open the existing file `C:\Users\BIT\OneDrive\Desktop\mirage-mobile\src\store\useProfileStore.ts`.
2. Update the `ProfileState` interface to:
   - Change the initial types of `region` and `preference` to be `string` rather than `string | null`.
   - Add the signature `getCalculatedMacros: () => { bmr: number; tdee: number; target: number; p: number; c: number; f: number; }`.
3. Update the initial state:
   - `region: 'North Indian'`
   - `preference: 'Vegetarian'`
4. Update `fetchProfile`:
   - Change `region: data.region || null` to `region: data.region || 'North Indian'`
   - Change `preference: data.preference || null` to `preference: data.preference || 'Vegetarian'`
5. Update `useProfileStore` creation to pass `(set, get)` instead of `(set)` so that `get()` is available.
6. Implement `getCalculatedMacros` inside the store actions.
7. Verify that the file compiles without typescript errors. Do not delete other existing store actions like `updateStreak`, `updateWeight`, or `updateProfile`.

## 2026-07-01T19:00:09Z
Your task is to implement the complete mobile Diet Screen in `C:\Users\BIT\OneDrive\Desktop\mirage-mobile\src\app\(hamburger)\diet.tsx`.

MANDATORY INTEGRITY WARNING: DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Requirements:
1. Store Integration:
   - Import `useAuthStore` from `../../store/useAuthStore` to get the logged-in user.
   - Import `useProfileStore` from `../../store/useProfileStore` to read profile configuration and calculations.
   - Import `useDietStore` from `../../store/useDietStore` to read meals, extraIntake, database, and trigger actions.
   - Import `useHistoryStore` from `../../store/useHistoryStore` to calculate active workout calories burned.
2. Data Fetching & Syncing:
   - On screen mount (or user changes), call `fetchProfile(user.id)` and `fetchMealPlan(user.id)`. Also call `fetchLogs(user.id)` to load workout logs.
3. Mifflin-St Jeor Engine Integration:
   - Call `getCalculatedMacros()` to retrieve calculated target, bmr, tdee, protein (p), carbs (c), and fat (f) targets.
4. Net Calories Dashboard:
   - Calculate Consumed Calories: sum of items in meals + `extraIntake.cals`.
   - Calculate Active Calories Burned: sum `caloriesBurned` from `useHistoryStore.logs` where `timestamp.startsWith(todayStr)` (using `new Date().toISOString().split('T')[0]`).
   - Calculate Net Calories: `Consumed - Burned`.
   - Calculate Budget: `target + Burned`. Show Consumed, Burned, and remaining Net budget progress cards.
5. UI Elements:
   - Header bar showing user stats (age, weight, height, goal, preference, region) with an "Edit Profile" button.
   - "Edit Profile" Modal: configuration form inputs for Age, Weight, Height, Sex (Male/Female), Activity Level (Sedentary, Light, Moderate, Active), Goal (Fat loss, Muscle gain, Recomposition), Dietary Preference (Vegetarian, Vegan, Non-vegetarian), and Region (North Indian, South Indian, Continental). Submitting calls `updateProfile` and saves to DB. Defaults to Vegetarian and North Indian.
   - Search section: filters foods in `FOOD_DATABASE` by name. In the search list, tapping on an item should open a simple inline options bar or popup/picker allowing the user to select a target slot (Breakfast, Lunch, Snack, Dinner) and a quantity/serving multiplier (with stepper buttons `-` and `+` or direct input), then call `addItem(user.id, slotId, food)`.
   - Daily meal plan slots (Breakfast, Lunch, Snack, Dinner). For each item in a slot:
     - Stepper buttons (`-` and `+` changing multiplier by 0.5 steps) to modify Serving Multiplier, calling `updateMultiplier(user.id, slotId, item.uniqueId, newMult)`.
     - A delete button (`✕`) calling `removeItem(user.id, slotId, item.uniqueId)`.
     - Display aggregated calories and macros for each meal slot.
   - AI recommendations panel:
     - Displays suggestions targeting the protein/calorie budget deficits (e.g. Vegetarian/Vegan high protein foods like Paneer, Soya, Tofu, Dal if deficit > 20g).
     - "Regenerate All" button: clears current slots and generates random/balanced meals matching the budget using allowed foods based on the user's dietary preference (Non-vegetarian, Vegetarian, Vegan), then saves the meal plan using `saveMealPlan`.
6. Styling:
   - Use MirageFit's premium neon-cyberpunk dark theme styles from `Colors` (`Colors.bg0`, `Colors.surface`, `Colors.neon`, `Colors.emerald`, `Colors.emerald2`, `Colors.amber`, `Colors.red`, `Colors.white`, `Colors.gray1`, `Colors.border`). Ensure scrolling is fluid and inputs are fully functional on React Native.

Please modify `C:\Users\BIT\OneDrive\Desktop\mirage-mobile\src\app\(hamburger)\diet.tsx` and verify that the file compiles without errors. Provide your handoff report when done.
