import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from './useAuthStore';

export interface FoodItem {
  id: string;
  name: string;
  serving: string;
  cals: number;
  p: number;
  c: number;
  f: number;
  image: string;
}

export interface MealItem {
  uniqueId: string;
  food: FoodItem;
  multiplier: number;
}

export interface MealSlotData {
  id: string;
  name: string;
  allocationPercent: number;
  items: MealItem[];
}

export const FOOD_DATABASE: FoodItem[] = [
  // Indian Staples & Specific (Prioritized at the top)
  { id: 'f1', name: 'Roti / Chapati', serving: '1 piece (40g)', cals: 120, p: 3, c: 20, f: 3, image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=100' },
  { id: 'f2', name: 'Dal Tadka', serving: '1 bowl (150g)', cals: 160, p: 9, c: 22, f: 5, image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=100' },
  { id: 'f3', name: 'Paneer Tikka', serving: '100g', cals: 265, p: 18, c: 5, f: 20, image: 'https://images.unsplash.com/photo-1628294895950-9805252327bc?w=100' },
  { id: 'i1', name: 'Poha', serving: '1 plate (150g)', cals: 250, p: 4, c: 45, f: 7, image: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=100' },
  { id: 'i2', name: 'Idli', serving: '2 pieces', cals: 120, p: 4, c: 24, f: 0.5, image: 'https://images.unsplash.com/photo-1626777552726-4c6b54131df3?w=100' },
  { id: 'i3', name: 'Plain Dosa', serving: '1 piece', cals: 130, p: 3, c: 25, f: 3, image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=100' },
  { id: 'i13', name: 'Masala Dosa', serving: '1 piece', cals: 250, p: 4, c: 42, f: 8, image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=100' },
  { id: 'i14', name: 'Upma', serving: '1 bowl (150g)', cals: 190, p: 4, c: 34, f: 4, image: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=100' },
  { id: 'i8', name: 'Moong Dal Khichdi', serving: '1 bowl (200g)', cals: 215, p: 8, c: 38, f: 4, image: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=100' },
  { id: 'i9', name: 'Palak Paneer', serving: '1 bowl (200g)', cals: 290, p: 14, c: 10, f: 22, image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=100' },
  { id: 'i15', name: 'Paneer Bhurji', serving: '1 plate (150g)', cals: 280, p: 16, c: 8, f: 21, image: 'https://images.unsplash.com/photo-1628294895950-9805252327bc?w=100' },
  { id: 'i7', name: 'Rajma', serving: '1 bowl (150g)', cals: 180, p: 10, c: 30, f: 2, image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=100' },
  { id: 'i4', name: 'Chole Bhature', serving: '1 plate', cals: 450, p: 10, c: 55, f: 20, image: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=100' },
  { id: 'i6', name: 'Paneer Butter Masala', serving: '1 bowl (200g)', cals: 350, p: 12, c: 15, f: 28, image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=100' },
  { id: 'i12', name: 'Tandoori Chicken', serving: '1 piece (150g)', cals: 220, p: 30, c: 3, f: 10, image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=100' },
  { id: 'i11', name: 'Chicken Biryani', serving: '1 plate (300g)', cals: 480, p: 22, c: 62, f: 16, image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=100' },
  { id: 'i5', name: 'Samosa', serving: '1 piece', cals: 260, p: 3, c: 32, f: 14, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=100' },

  // Staples & Proteins (Original & General)
  { id: 'f9', name: 'White Rice', serving: '100g (Cooked)', cals: 130, p: 2, c: 28, f: 0, image: 'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?w=100' },
  { id: 'f14', name: 'Brown Rice', serving: '100g (Cooked)', cals: 112, p: 2.6, c: 24, f: 0.9, image: 'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?w=100' },
  { id: 'f4', name: 'Chicken Breast', serving: '100g (Raw)', cals: 165, p: 31, c: 0, f: 3.6, image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=100' },
  { id: 'f5', name: 'Eggs', serving: '2 Large', cals: 140, p: 12, c: 1, f: 10, image: 'https://images.unsplash.com/photo-1587486913049-53fc88980cfc?w=100' },
  { id: 'f7', name: 'Whey Protein', serving: '1 scoop', cals: 120, p: 25, c: 3, f: 1, image: 'https://images.unsplash.com/photo-1579722820308-d74e721eb35e?w=100' },
  { id: 'f16', name: 'Greek Yogurt', serving: '150g', cals: 89, p: 15, c: 6, f: 0, image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=100' },
  { id: 'f17', name: 'Tofu', serving: '100g (Firm)', cals: 144, p: 16, c: 3, f: 9, image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100' },
  { id: 'f18', name: 'Soya Chunks', serving: '50g (Raw)', cals: 170, p: 26, c: 16, f: 0.5, image: 'https://images.unsplash.com/photo-1611077544837-d2a8b92b95b8?w=100' },

  // Veggies & Fruits
  { id: 'f6', name: 'Oats', serving: '100g (Dry)', cals: 389, p: 17, c: 66, f: 7, image: 'https://images.unsplash.com/photo-1515543904379-3d75700cb3fa?w=100' },
  { id: 'f8', name: 'Banana', serving: '1 medium', cals: 105, p: 1, c: 27, f: 0, image: 'https://images.unsplash.com/photo-1571501478200-a619089856f6?w=100' },
  { id: 'f10', name: 'Apple', serving: '1 medium', cals: 95, p: 0.5, c: 25, f: 0.3, image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6fac6?w=100' },
  { id: 'f11', name: 'Broccoli', serving: '100g (Steamed)', cals: 34, p: 2.8, c: 7, f: 0.4, image: 'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=100' },
  { id: 'f12', name: 'Spinach', serving: '100g (Raw)', cals: 23, p: 3, c: 4, f: 0.4, image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=100' },
  { id: 'f13', name: 'Sweet Potato', serving: '100g (Baked)', cals: 90, p: 2, c: 21, f: 0.2, image: 'https://images.unsplash.com/photo-1596097635121-14b63b7a0c19?w=100' },

  // Fats & Nuts
  { id: 'f15', name: 'Almonds', serving: '30g', cals: 173, p: 6, c: 6, f: 15, image: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d91?w=100' },
  { id: 'd1', name: 'Cashews', serving: '30g', cals: 157, p: 5, c: 9, f: 12, image: 'https://images.unsplash.com/photo-1599908611100-2410a5160eb8?w=100' },
  { id: 'd2', name: 'Walnuts', serving: '30g', cals: 185, p: 4, c: 4, f: 18, image: 'https://images.unsplash.com/photo-1597825316410-6c9c670b33da?w=100' },
  { id: 'd3', name: 'Ghee', serving: '1 tbsp (15g)', cals: 135, p: 0, c: 0, f: 15, image: 'https://images.unsplash.com/photo-1627308594246-8869a8b16c87?w=100' },
  { id: 'd4', name: 'Olive Oil', serving: '1 tbsp (15ml)', cals: 119, p: 0, c: 0, f: 14, image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=100' },
];

const DEFAULT_MEALS: MealSlotData[] = [
  {
    id: 'breakfast',
    name: 'Breakfast',
    allocationPercent: 25,
    items: []
  },
  {
    id: 'lunch',
    name: 'Lunch',
    allocationPercent: 35,
    items: []
  },
  {
    id: 'snack',
    name: 'Snack',
    allocationPercent: 15,
    items: []
  },
  {
    id: 'dinner',
    name: 'Dinner',
    allocationPercent: 25,
    items: []
  }
];

interface DietStoreState {
  meals: MealSlotData[];
  extraIntake: { cals: number; p: number; c: number; f: number };
  savingStatus: 'idle' | 'saving' | 'saved';
  loading: boolean;
  
  fetchMealPlan: (userId: string) => Promise<void>;
  saveMealPlan: (userId: string, meals: MealSlotData[]) => Promise<void>;
  updateMultiplier: (userId: string, mealId: string, uniqueId: string, val: number) => Promise<void>;
  removeItem: (userId: string, mealId: string, uniqueId: string) => Promise<void>;
  addItem: (userId: string, mealId: string, food: FoodItem) => Promise<void>;
  addExtraIntake: (cals: number, p: number, c: number, f: number) => Promise<void>;
  clearExtraIntake: () => Promise<void>;
}

export const useDietStore = create<DietStoreState>((set, get) => ({
  meals: DEFAULT_MEALS,
  extraIntake: { cals: 0, p: 0, c: 0, f: 0 },
  savingStatus: 'idle',
  loading: false,

  fetchMealPlan: async (userId) => {
    set({ loading: true });
    try {
      const realUserId = userId || useAuthStore.getState().user?.id;
      if (!realUserId || realUserId.startsWith('mock-') || realUserId === 'guest') {
        set({ meals: DEFAULT_MEALS, extraIntake: { cals: 0, p: 0, c: 0, f: 0 }, loading: false });
        return;
      }

      // Fetch from Supabase for today's date
      const todayStr = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('meal_plans')
        .select('breakfast_items, lunch_items, snack_items, dinner_items, extra_cals, extra_p, extra_c, extra_f')
        .eq('user_id', realUserId)
        .eq('date', todayStr)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        const constructedMeals: MealSlotData[] = [
          { id: 'breakfast', name: 'Breakfast', allocationPercent: 25, items: data.breakfast_items || [] },
          { id: 'lunch', name: 'Lunch', allocationPercent: 35, items: data.lunch_items || [] },
          { id: 'snack', name: 'Snack', allocationPercent: 15, items: data.snack_items || [] },
          { id: 'dinner', name: 'Dinner', allocationPercent: 25, items: data.dinner_items || [] }
        ];
        set({
          meals: constructedMeals,
          extraIntake: {
            cals: data.extra_cals || 0,
            p: data.extra_p || 0,
            c: data.extra_c || 0,
            f: data.extra_f || 0,
          }
        });
      } else {
        set({ meals: DEFAULT_MEALS, extraIntake: { cals: 0, p: 0, c: 0, f: 0 } });
      }
    } catch (err) {
      console.error('Error fetching meal plan:', err);
    } finally {
      set({ loading: false });
    }
  },

  saveMealPlan: async (userId, meals) => {
    set({ savingStatus: 'saving' });
    try {
      const realUserId = userId || useAuthStore.getState().user?.id;
      if (!realUserId || realUserId.startsWith('mock-') || realUserId === 'guest') {
        set({ savingStatus: 'idle' });
        return;
      }

      const breakfast = meals.find(m => m.id === 'breakfast')?.items || [];
      const lunch = meals.find(m => m.id === 'lunch')?.items || [];
      const snack = meals.find(m => m.id === 'snack')?.items || [];
      const dinner = meals.find(m => m.id === 'dinner')?.items || [];
      const extra = get().extraIntake;

      const todayStr = new Date().toISOString().split('T')[0];
      const { error } = await supabase
        .from('meal_plans')
        .upsert(
          {
            user_id: realUserId,
            date: todayStr,
            breakfast_items: breakfast,
            lunch_items: lunch,
            snack_items: snack,
            dinner_items: dinner,
            extra_cals: extra.cals,
            extra_p: extra.p,
            extra_c: extra.c,
            extra_f: extra.f,
          },
          { onConflict: 'user_id,date' }
        );
        
      if (error) throw error;
      set({ savingStatus: 'saved' });

      setTimeout(() => {
        if (get().savingStatus === 'saved') {
          set({ savingStatus: 'idle' });
        }
      }, 2000);
    } catch (err) {
      console.error('Error saving meal plan:', err);
      set({ savingStatus: 'idle' });
    }
  },

  updateMultiplier: async (userId, mealId, uniqueId, val) => {
    const clampedVal = Math.min(10.0, Math.max(0.1, val));
    const updatedMeals = get().meals.map(meal => {
      if (meal.id === mealId) {
        return {
          ...meal,
          items: meal.items.map(item =>
            item.uniqueId === uniqueId ? { ...item, multiplier: clampedVal } : item
          )
        };
      }
      return meal;
    });
    set({ meals: updatedMeals });
    await get().saveMealPlan(userId, updatedMeals);
  },

  removeItem: async (userId, mealId, uniqueId) => {
    const updatedMeals = get().meals.map(meal => {
      if (meal.id === mealId) {
        return {
          ...meal,
          items: meal.items.filter(item => item.uniqueId !== uniqueId)
        };
      }
      return meal;
    });
    set({ meals: updatedMeals });
    await get().saveMealPlan(userId, updatedMeals);
  },

  addItem: async (userId, mealId, food) => {
    const uniqueId = `${Date.now().toString()}-${Math.random().toString(36).substr(2, 9)}`;
    const updatedMeals = get().meals.map(meal => {
      if (meal.id === mealId) {
        return {
          ...meal,
          items: [...meal.items, { uniqueId, food, multiplier: 1 }]
        };
      }
      return meal;
    });
    set({ meals: updatedMeals });
    await get().saveMealPlan(userId, updatedMeals);
  },

  addExtraIntake: async (cals, p, c, f) => {
    const current = get().extraIntake;
    const updated = {
      cals: current.cals + cals,
      p: current.p + p,
      c: current.c + c,
      f: current.f + f
    };
    set({ extraIntake: updated });
    
    const userId = useAuthStore.getState().user?.id;
    if (userId) {
      await get().saveMealPlan(userId, get().meals);
    }
  },

  clearExtraIntake: async () => {
    const cleared = { cals: 0, p: 0, c: 0, f: 0 };
    set({ extraIntake: cleared });
    
    const userId = useAuthStore.getState().user?.id;
    if (userId) {
      await get().saveMealPlan(userId, get().meals);
    }
  }
}));
