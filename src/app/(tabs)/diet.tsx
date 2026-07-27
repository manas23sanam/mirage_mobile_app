import React, { useState, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ImageBackground,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useProfileStore } from '../../store/useProfileStore';
import { useDietStore, FOOD_DATABASE, FoodItem, MealSlotData, MealItem } from '../../store/useDietStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { useAlertStore } from '../../store/useAlertStore';
import { Colors } from '../../theme/colors';

export default function DietScreen() {
  const router = useRouter();

  // Store integration
  const { user } = useAuthStore();
  const activeUserId = user?.id || 'mock-user-id';
  const activeUserName = user?.user_metadata?.full_name || 'Athlete';

  const {
    age,
    weight,
    height,
    sex,
    activityLevel,
    goal,
    preference,
    region,
    fetchProfile,
    updateProfile,
    getCalculatedMacros
  } = useProfileStore();

  const {
    meals,
    extraIntake,
    fetchMealPlan,
    saveMealPlan,
    updateMultiplier,
    removeItem,
    addItem,
    addExtraIntake,
    clearExtraIntake
  } = useDietStore();

  const {
    logs,
    fetchLogs
  } = useHistoryStore();

  // Data fetching on mount
  useEffect(() => {
    if (activeUserId) {
      fetchProfile(activeUserId);
      fetchMealPlan(activeUserId);
      fetchLogs(activeUserId);
    }
  }, [activeUserId]);

  // Mifflin-St Jeor engine calculations
  const macros = getCalculatedMacros();
  const targetKcal = macros.target > 0 ? macros.target : 2000;
  const targetP = macros.p > 0 ? macros.p : 150;
  const targetC = macros.c > 0 ? macros.c : 200;
  const targetF = macros.f > 0 ? macros.f : 60;

  // Net Calories calculations
  let consumedCals = extraIntake.cals || 0;
  let consumedP = extraIntake.p || 0;
  let consumedC = extraIntake.c || 0;
  let consumedF = extraIntake.f || 0;

  meals.forEach(meal => {
    meal.items.forEach(item => {
      consumedCals += (item.food.cals * item.multiplier);
      consumedP += (item.food.p * item.multiplier);
      consumedC += (item.food.c * item.multiplier);
      consumedF += (item.food.f * item.multiplier);
    });
  });

  consumedCals = Math.round(consumedCals);
  consumedP = Math.round(consumedP);
  consumedC = Math.round(consumedC);
  consumedF = Math.round(consumedF);

  // Active workout logs calories
  const todayStr = new Date().toISOString().split('T')[0];
  const burnedToday = logs
    .filter(log => log.timestamp && log.timestamp.startsWith(todayStr))
    .reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);

  const netCals = consumedCals - burnedToday;
  const budget = targetKcal + burnedToday;
  const remainingBudget = budget - consumedCals;

  // Search and inline options state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSearchFood, setSelectedSearchFood] = useState<FoodItem | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<'breakfast' | 'lunch' | 'snack' | 'dinner'>('breakfast');
  const [searchMultiplier, setSearchMultiplier] = useState(1.0);
  const [activeTab, setActiveTab] = useState<'planner' | 'info'>('planner');

  // Profile Modal State
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editAge, setEditAge] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editSex, setEditSex] = useState('Male');
  const [editActivityLevel, setEditActivityLevel] = useState('Moderate');
  const [editGoal, setEditGoal] = useState('Fat loss');
  const [editPreference, setEditPreference] = useState('Vegetarian');
  const [editRegion, setEditRegion] = useState('North Indian');

  // AI recommendations loading
  const [loadingRegen, setLoadingRegen] = useState(false);

  // AI Food Scanner State
  const [isScanning, setIsScanning] = useState(false);
  const [scannerImage, setScannerImage] = useState<string | null>(null);
  const [scannerResult, setScannerResult] = useState<any | null>(null);

  const handleSelectPhoto = async (source: 'camera' | 'gallery') => {
    try {
      let permissionResult;
      if (source === 'camera') {
        permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      } else {
        permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }

      if (!permissionResult.granted) {
        useAlertStore.getState().showAlert('Permission Denied', 'Permission to access ' + source + ' is required.');
        return;
      }

      let pickerResult;
      if (source === 'camera') {
        pickerResult = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          base64: true,
          quality: 0.8,
        });
      } else {
        pickerResult = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          base64: true,
          quality: 0.8,
        });
      }

      if (pickerResult.canceled) {
        return;
      }

      const asset = pickerResult.assets?.[0];
      if (asset) {
        setScannerImage(asset.uri);
        const base64Data = asset.base64;
        if (base64Data) {
          setIsScanning(true);
          setScannerResult(null);
          try {
            const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
            const response = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        {
                          text: 'Estimate the calories and macros for this food. Return ONLY a valid JSON object in this format: { "name": "Food Name", "cals": 500, "p": 20, "c": 50, "f": 10 }',
                        },
                        {
                          inline_data: {
                            mime_type: 'image/jpeg',
                            data: base64Data,
                          },
                        },
                      ],
                    },
                  ],
                }),
              }
            );

            if (!response.ok) {
              throw new Error(`API Error: ${response.status}`);
            }

            const resData = await response.json();
            const text = resData?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) {
              throw new Error('No content returned from Gemini API.');
            }

            // Strip markdown code block wrappers
            let cleanText = text.trim();
            cleanText = cleanText.replace(/^```(json)?\s*/i, '').replace(/\s*```$/i, '');

            const resultJson = JSON.parse(cleanText);
            setScannerResult(resultJson);
          } catch (e: any) {
            console.error(e);
            useAlertStore.getState().showAlert('Scan Failed', e?.message || 'Failed to analyze the food image.');
            setScannerImage(null);
            setScannerResult(null);
          } finally {
            setIsScanning(false);
          }
        } else {
          useAlertStore.getState().showAlert('Error', 'Could not retrieve image base64 data.');
        }
      }
    } catch (e) {
      console.error(e);
      useAlertStore.getState().showAlert('Error', 'Failed to pick image.');
    }
  };

  const triggerScanAlert = () => {
    useAlertStore.getState().showAlert(
      'Scan Food Item',
      'Choose a source to scan your food image:',
      [
        {
          text: 'Take Photo',
          onPress: () => handleSelectPhoto('camera'),
        },
        {
          text: 'Choose from Gallery',
          onPress: () => handleSelectPhoto('gallery'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  const openEditModal = () => {
    setEditAge(age ? age.toString() : '25');
    setEditWeight(weight ? weight.toString() : '70');
    setEditHeight(height ? height.toString() : '175');
    setEditSex(sex || 'Male');
    setEditActivityLevel(activityLevel || 'Moderate');
    setEditGoal(goal || 'Fat loss');
    setEditPreference(preference || 'Vegetarian');
    setEditRegion(region || 'North Indian');
    setShowProfileModal(true);
  };

  const handleUpdateProfile = async () => {
    const parsedAge = parseInt(editAge, 10);
    const parsedWeight = parseFloat(editWeight);
    const parsedHeight = parseFloat(editHeight);

    if (isNaN(parsedAge) || parsedAge <= 0) {
      useAlertStore.getState().showAlert('Invalid Age', 'Please enter a valid age.');
      return;
    }
    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      useAlertStore.getState().showAlert('Invalid Weight', 'Please enter a valid weight.');
      return;
    }
    if (isNaN(parsedHeight) || parsedHeight <= 0) {
      useAlertStore.getState().showAlert('Invalid Height', 'Please enter a valid height.');
      return;
    }

    try {
      await updateProfile(activeUserId, {
        age: parsedAge,
        weight: parsedWeight,
        height: parsedHeight,
        sex: editSex,
        activityLevel: editActivityLevel,
        goal: editGoal,
        preference: editPreference,
        region: editRegion
      });
      setShowProfileModal(false);
      useAlertStore.getState().showAlert('Success', 'Profile updated successfully.');
    } catch (e) {
      console.error(e);
      useAlertStore.getState().showAlert('Error', 'Failed to update profile.');
    }
  };

  const filteredFoods = FOOD_DATABASE.filter(food =>
    food.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddSearchItem = async () => {
    if (!selectedSearchFood) return;
    try {
      await addItem(activeUserId, selectedSlot, selectedSearchFood);
      
      const finalMultiplier = searchMultiplier > 0 ? searchMultiplier : 1.0;
      if (finalMultiplier !== 1.0) {
        const updatedMeals = useDietStore.getState().meals;
        const slot = updatedMeals.find(m => m.id === selectedSlot);
        if (slot && slot.items.length > 0) {
          const newItem = slot.items[slot.items.length - 1];
          if (newItem) {
            await updateMultiplier(activeUserId, selectedSlot, newItem.uniqueId, finalMultiplier);
          }
        }
      }
      
      useAlertStore.getState().showAlert('Added', `${selectedSearchFood.name} added to ${selectedSlot.toUpperCase()}`);
      setSelectedSearchFood(null);
      setSearchMultiplier(1.0);
      setSearchQuery('');
    } catch (e) {
      console.error(e);
      useAlertStore.getState().showAlert('Error', 'Failed to add food item.');
    }
  };

  const handleMultiplierChangeText = (text: string) => {
    const val = parseFloat(text);
    if (!isNaN(val) && val > 0) {
      setSearchMultiplier(val);
    } else if (text === '') {
      setSearchMultiplier(0);
    }
  };

  const getSlotTotals = (items: MealItem[]) => {
    let cals = 0, p = 0, c = 0, f = 0;
    items.forEach(item => {
      cals += item.food.cals * item.multiplier;
      p += item.food.p * item.multiplier;
      c += item.food.c * item.multiplier;
      f += item.food.f * item.multiplier;
    });
    return {
      cals: Math.round(cals),
      p: Math.round(p),
      c: Math.round(c),
      f: Math.round(f)
    };
  };

  const isFoodAllowed = (food: FoodItem, pref: string) => {
    const name = food.name.toLowerCase();
    const id = food.id.toLowerCase();
    if (pref === 'Vegan') {
      if (
        name.includes('chicken') ||
        name.includes('egg') ||
        name.includes('paneer') ||
        name.includes('yogurt') ||
        name.includes('whey') ||
        name.includes('ghee') ||
        name.includes('butter') ||
        id === 'f4' || id === 'f5' || id === 'f7' || id === 'f16' || id === 'f3' || id === 'i9' || id === 'i15' || id === 'i6' || id === 'i12' || id === 'i11' || id === 'd3'
      ) {
        return false;
      }
    } else if (pref === 'Vegetarian') {
      if (
        name.includes('chicken') ||
        id === 'f4' || id === 'i12' || id === 'i11'
      ) {
        return false;
      }
    }
    return true;
  };

  const handleRegenerateAll = async () => {
    setLoadingRegen(true);
    try {
      const pref = preference || 'Vegetarian';
      const allowedFoods = FOOD_DATABASE.filter(f => isFoodAllowed(f, pref));
      
      if (allowedFoods.length === 0) {
        useAlertStore.getState().showAlert('Error', 'No allowed foods found for preference ' + pref);
        setLoadingRegen(false);
        return;
      }

      const slotTargets = [
        { id: 'breakfast', name: 'Breakfast', percent: 0.25 },
        { id: 'lunch', name: 'Lunch', percent: 0.35 },
        { id: 'snack', name: 'Snack', percent: 0.15 },
        { id: 'dinner', name: 'Dinner', percent: 0.25 },
      ];

      const newMeals: MealSlotData[] = slotTargets.map(slot => {
        const slotBudget = targetKcal * slot.percent;
        let slotCals = 0;
        const items: MealItem[] = [];

        let slotFoods = allowedFoods;
        if (slot.id === 'breakfast') {
          slotFoods = allowedFoods.filter(f => 
            ['poha', 'idli', 'dosa', 'upma', 'oats', 'banana', 'apple', 'eggs'].some(k => f.name.toLowerCase().includes(k))
          );
        } else if (slot.id === 'snack') {
          slotFoods = allowedFoods.filter(f => 
            ['almonds', 'cashews', 'walnuts', 'yogurt', 'protein', 'banana', 'apple'].some(k => f.name.toLowerCase().includes(k))
          );
        } else {
          slotFoods = allowedFoods.filter(f => 
            ['roti', 'rice', 'dal', 'paneer', 'chicken', 'rajma', 'chole', 'biryani', 'curry', 'butter masala', 'tikka', 'palak', 'bhurji', 'salad', 'spinach', 'broccoli', 'sweet potato'].some(k => f.name.toLowerCase().includes(k))
          );
        }

        if (slotFoods.length === 0) {
          slotFoods = allowedFoods;
        }

        const numItems = slot.id === 'snack' || slot.id === 'breakfast' ? 1 : 2;
        for (let i = 0; i < numItems; i++) {
          if (slotCals >= slotBudget) break;
          const randomFood = slotFoods[Math.floor(Math.random() * slotFoods.length)];
          
          if (items.some(it => it.food.id === randomFood.id)) {
            continue;
          }

          const remainingSlotBudget = slotBudget - slotCals;
          let mult = 1.0;
          if (remainingSlotBudget <= 0) {
            mult = 0.5;
          } else {
            mult = Math.round((remainingSlotBudget / randomFood.cals) * 2) / 2;
            mult = Math.max(0.5, Math.min(3.0, mult));
          }

          const uniqueId = `${Date.now()}-${slot.id}-${randomFood.id}-${i}-${Math.random().toString(36).substr(2, 4)}`;
          items.push({
            uniqueId,
            food: randomFood,
            multiplier: mult
          });
          slotCals += randomFood.cals * mult;
        }

        return {
          id: slot.id,
          name: slot.name,
          allocationPercent: slot.percent * 100,
          items
        };
      });

      await saveMealPlan(activeUserId, newMeals);
      useAlertStore.getState().showAlert('Regenerated', 'Meal plan regenerated based on your targets and dietary preference.');
    } catch (e) {
      console.error(e);
      useAlertStore.getState().showAlert('Error', 'Failed to regenerate meal plan.');
    } finally {
      setLoadingRegen(false);
    }
  };

  const getAIRecommendations = () => {
    const proteinDeficit = targetP - consumedP;
    const calorieDeficit = targetKcal - consumedCals;
    const pref = preference || 'Vegetarian';
    const recs = [];

    if (proteinDeficit > 20) {
      if (pref === 'Vegetarian' || pref === 'Vegan') {
        recs.push(`Short ${proteinDeficit}g protein. Add Paneer or Soya Chunks.`);
      } else {
        recs.push(`Short ${proteinDeficit}g protein. Add Chicken Breast or Eggs.`);
      }
    } else if (proteinDeficit > 0) {
      recs.push(`Short ${proteinDeficit}g protein. Add almonds or yogurt.`);
    } else {
      recs.push(`Protein goal achieved.`);
    }

    if (calorieDeficit > 300) {
      recs.push(`${calorieDeficit} kcal left. Add Oats or Bananas.`);
    } else if (calorieDeficit < 0) {
      recs.push(`Over budget by ${Math.abs(calorieDeficit)} kcal.`);
    } else {
      recs.push(`Calories on track.`);
    }

    return recs;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>

      {/* â”€â”€ HEADER â”€â”€ */}
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 }}>
        <Text style={{ fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5 }}>
          Diet Plan
        </Text>
        <Text style={{ fontSize: 13, color: '#444', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          Track nutrition Â· Scan food Â· AI meals
        </Text>
      </View>

      {/* â”€â”€ TABS â”€â”€ */}
      <View style={{ flexDirection: 'row', marginHorizontal: 20, marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4 }}>
        <TouchableOpacity
          style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8, backgroundColor: activeTab === 'planner' ? '#00d2ff' : 'transparent' }}
          onPress={() => setActiveTab('planner')}
        >
          <Text style={{ color: activeTab === 'planner' ? '#000' : '#888', fontWeight: '700', fontSize: 14 }}>Diet Planner</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8, backgroundColor: activeTab === 'info' ? '#00d2ff' : 'transparent' }}
          onPress={() => setActiveTab('info')}
        >
          <Text style={{ color: activeTab === 'info' ? '#000' : '#888', fontWeight: '700', fontSize: 14 }}>Food Info (AI)</Text>
        </TouchableOpacity>
      </View>

      {/* â”€â”€ AI FOOD SCANNER â€” Hero Card (info tab) â”€â”€ */}
      {activeTab === 'info' && (
        <View>
          <TouchableOpacity
            style={{
              marginHorizontal: 20, marginBottom: 16, borderRadius: 20, overflow: 'hidden',
              backgroundColor: '#111', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
            }}
            onPress={triggerScanAlert}
            activeOpacity={0.8}
          >
            <ImageBackground
              source={{ uri: 'https://images.unsplash.com/photo-1490818387583-1b5ba4597b87?auto=format&fit=crop&w=800' }}
              style={{ padding: 24, justifyContent: 'center', minHeight: 120 }}
              imageStyle={{ opacity: 0.3 }}
              blurRadius={10}
            >
              <Text style={{ fontSize: 24, fontWeight: '900', color: '#fff', marginBottom: 4 }}>
                AI Food Scanner
              </Text>
              <Text style={{ fontSize: 13, color: '#e0e0e0', fontWeight: '500' }}>
                Tap to instantly estimate calories & macros
              </Text>
            </ImageBackground>
          </TouchableOpacity>

        {isScanning && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.neon} />
            <Text style={styles.loadingText}>Analyzing food image...</Text>
          </View>
        )}

        {scannerImage && !isScanning && (
          <View style={styles.previewContainer}>
            <View style={styles.imageWrapper}>
              <Image source={{ uri: scannerImage }} style={styles.imagePreview} />
            </View>
            
            {scannerResult && (
              <View style={styles.resultContainer}>
                <Text style={styles.resultFoodName}>{scannerResult.name}</Text>
                
                <View style={styles.resultStatsRow}>
                  <View style={styles.resultStatBox}>
                    <Text style={styles.resultStatVal}>{scannerResult.cals}</Text>
                    <Text style={styles.resultStatLabel}>kcal</Text>
                  </View>
                  <View style={styles.resultStatBox}>
                    <Text style={styles.resultStatVal}>{scannerResult.p}g</Text>
                    <Text style={styles.resultStatLabel}>Prot</Text>
                  </View>
                  <View style={styles.resultStatBox}>
                    <Text style={styles.resultStatVal}>{scannerResult.c}g</Text>
                    <Text style={styles.resultStatLabel}>Carb</Text>
                  </View>
                  <View style={styles.resultStatBox}>
                    <Text style={styles.resultStatVal}>{scannerResult.f}g</Text>
                    <Text style={styles.resultStatLabel}>Fat</Text>
                  </View>
                </View>

                <View style={styles.scannerActionButtons}>
                  <TouchableOpacity
                    style={[styles.scannerActionBtn, styles.scannerConfirmBtn]}
                    onPress={async () => {
                      await addExtraIntake(
                        scannerResult.cals,
                        scannerResult.p,
                        scannerResult.c,
                        scannerResult.f
                      );
                      useAlertStore.getState().showAlert('Added', `${scannerResult.name} added to extra intake.`);
                      setScannerImage(null);
                      setScannerResult(null);
                    }}
                  >
                    <Text style={styles.scannerActionBtnText}>Confirm & Add</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.scannerActionBtn, styles.scannerCancelBtn]}
                    onPress={() => {
                      setScannerImage(null);
                      setScannerResult(null);
                    }}
                  >
                    <Text style={styles.scannerActionBtnText}>Cancel / Clear</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            
            {!scannerResult && (
              <View style={styles.resultContainer}>
                <View style={styles.scannerActionButtons}>
                  <TouchableOpacity
                    style={[styles.scannerActionBtn, styles.scannerCancelBtn]}
                    onPress={() => {
                      setScannerImage(null);
                      setScannerResult(null);
                    }}
                  >
                    <Text style={styles.scannerActionBtnText}>Cancel / Clear</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}


        </View>
      )}

      {/* Minimalist Calories Overview */}
      {activeTab === 'planner' && (
        <View style={{ marginHorizontal: 20, marginTop: 20, marginBottom: 10, padding: 24, backgroundColor: '#111', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', alignItems: 'center' }}>
          <Text style={{ color: Colors.gray1, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, fontWeight: '700' }}>
            Calories Today
          </Text>
          <Text style={{ color: Colors.white, fontSize: 36, fontWeight: '900', letterSpacing: -1 }}>
            {consumedCals} <Text style={{ color: Colors.gray1, fontSize: 18, fontWeight: '600' }}>/ {targetKcal} kcal</Text>
          </Text>
        </View>
      )}

      {/* Search and Add Food section */}
      {activeTab === 'info' && (
      <View style={styles.searchCard}>
        <Text style={styles.sectionTitle}>ðŸ” Search & Add Food</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search foods (e.g., Roti, Paneer, Dal)..."
          placeholderTextColor={Colors.gray1}
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            if (selectedSearchFood) setSelectedSearchFood(null);
          }}
        />

        <View style={styles.searchResultsContainer}>
          {filteredFoods.slice(0, 20).map((food) => (
            <TouchableOpacity
              key={food.id}
              style={[
                styles.searchResultItem,
                selectedSearchFood?.id === food.id && styles.searchResultItemActive
              ]}
              onPress={() => {
                setSelectedSearchFood(food);
                setSelectedSlot('breakfast');
                setSearchMultiplier(1.0);
              }}
            >
              <Image source={{ uri: food.image }} style={styles.foodThumb} />
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Text style={styles.foodNameText}>{food.name}</Text>
                <Text style={styles.foodMacrosText}>{food.cals} kcal Â· P:{food.p} C:{food.c} F:{food.f}</Text>
              </View>
            </TouchableOpacity>
          ))}
          {filteredFoods.length === 0 && (
            <Text style={styles.noResultsText}>No foods found matching "{searchQuery}"</Text>
          )}
        </View>

        {/* Add Food Modal */}
        <Modal
          visible={!!selectedSearchFood}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setSelectedSearchFood(null)}
        >
          <View style={styles.addFoodModalOverlay}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.addFoodModalContainer}>
              {selectedSearchFood && (
                <View>
                  <View style={styles.addFoodModalHeader}>
                    <Image source={{ uri: selectedSearchFood.image }} style={styles.addFoodModalThumb} />
                    <View style={{ flex: 1, justifyContent: 'center' }}>
                      <Text style={styles.addFoodModalTitle}>{selectedSearchFood.name}</Text>
                      <Text style={styles.addFoodModalCals}>{selectedSearchFood.cals} kcal Â· P:{selectedSearchFood.p} C:{selectedSearchFood.c} F:{selectedSearchFood.f}</Text>
                    </View>
                  </View>

                  <Text style={styles.inputLabel}>Select Meal Slot</Text>
                  <View style={styles.slotButtonsRow}>
                    {(['breakfast', 'lunch', 'snack', 'dinner'] as const).map((slot) => (
                      <TouchableOpacity
                        key={slot}
                        style={[
                          styles.slotSelectButton,
                          selectedSlot === slot && styles.slotSelectButtonActive
                        ]}
                        onPress={() => setSelectedSlot(slot)}
                      >
                        <Text
                          style={[
                            styles.slotSelectButtonText,
                            selectedSlot === slot && styles.slotSelectButtonTextActive
                          ]}
                        >
                          {slot.toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.inputLabel}>Serving Multiplier</Text>
                  <View style={styles.stepperContainer}>
                    <TouchableOpacity onPress={() => setSearchMultiplier(prev => Math.max(0.5, prev - 0.5))} style={styles.searchStepperButton}>
                      <Text style={styles.stepperButtonText}>-</Text>
                    </TouchableOpacity>
                    <TextInput style={styles.searchStepperInput} value={searchMultiplier.toString()} onChangeText={handleMultiplierChangeText} keyboardType="numeric" />
                    <TouchableOpacity onPress={() => setSearchMultiplier(prev => prev + 0.5)} style={styles.searchStepperButton}>
                      <Text style={styles.stepperButtonText}>+</Text>
                    </TouchableOpacity>
                    <Text style={styles.calculatedAddCals}>
                      = {Math.round(selectedSearchFood.cals * (searchMultiplier || 1))} kcal
                    </Text>
                  </View>

                  <View style={styles.inlineActionButtonsRow}>
                    <TouchableOpacity onPress={() => setSelectedSearchFood(null)} style={[styles.actionBtn, styles.cancelBtn]}>
                      <Text style={styles.actionBtnText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleAddSearchItem} style={[styles.actionBtn, styles.confirmBtn]}>
                      <Text style={styles.actionBtnText}>Add to Diary</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </View>
      )}

      {/* Meal Plan Slots */}
      {activeTab === 'planner' && (
      <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
        <Text style={styles.sectionTitle}>Daily Meal Slots</Text>
        {meals.map((meal) => {
          const totals = getSlotTotals(meal.items);
          const targetSlotCals = Math.round(budget * (meal.allocationPercent / 100));

          return (
            <View key={meal.id} style={styles.mealCard}>
              <View style={styles.mealHeader}>
                <View>
                  <Text style={styles.mealName}>{meal.name}</Text>
                  <Text style={styles.mealTarget}>Target: {targetSlotCals} kcal ({meal.allocationPercent}%)</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.mealCals}>{totals.cals} kcal</Text>
                  <Text style={styles.mealMacros}>P: {totals.p}g Â· C: {totals.c}g Â· F: {totals.f}g</Text>
                </View>
              </View>

              {meal.items.length === 0 ? (
                <View style={styles.emptyMealBox}>
                  <Text style={{ color: Colors.gray1 }}>No foods added yet. Search above to add.</Text>
                </View>
              ) : (
                meal.items.map((item) => {
                  const itemCals = Math.round(item.food.cals * item.multiplier);
                  const itemP = Math.round(item.food.p * item.multiplier);
                  const itemC = Math.round(item.food.c * item.multiplier);
                  const itemF = Math.round(item.food.f * item.multiplier);

                  return (
                    <View key={item.uniqueId} style={styles.mealItemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>{item.food.name}</Text>
                        <Text style={styles.itemServing}>{item.food.serving} x {item.multiplier.toFixed(1)}</Text>
                        <Text style={styles.itemMacrosDetail}>
                          {itemCals} kcal Â· P: {itemP}g Â· C: {itemC}g Â· F: {itemF}g
                        </Text>
                      </View>

                      {/* Stepper & Delete */}
                      <View style={styles.itemActionContainer}>
                        <TouchableOpacity
                          onPress={() => updateMultiplier(activeUserId, meal.id, item.uniqueId, Math.max(0.5, item.multiplier - 0.5))}
                          style={styles.stepperButton}
                        >
                          <Text style={styles.stepperButtonText}>-</Text>
                        </TouchableOpacity>
                        
                        <Text style={styles.multiplierText}>{item.multiplier.toFixed(1)}</Text>
                        
                        <TouchableOpacity
                          onPress={() => updateMultiplier(activeUserId, meal.id, item.uniqueId, item.multiplier + 0.5)}
                          style={styles.stepperButton}
                        >
                          <Text style={styles.stepperButtonText}>+</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => removeItem(activeUserId, meal.id, item.uniqueId)}
                          style={styles.deleteButton}
                        >
                          <Text style={styles.deleteButtonText}>âœ•</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          );
        })}
      </View>
      )}

      {/* Clean AI Nutrition Advisor */}
      {activeTab === 'planner' && (
      <View style={[styles.advisorCard, { marginBottom: 40 }]}>
        <Text style={styles.advisorTitle}>AI Nutrition Advisor</Text>
        <Text style={styles.advisorDesc}>
          Dynamic feedback matched to your profile deficit and settings:
        </Text>
        
        {getAIRecommendations().map((rec, idx) => (
          <View key={idx} style={styles.advisorRecRow}>
            <Text style={styles.advisorRecText}>{rec}</Text>
          </View>
        ))}

        <TouchableOpacity
          style={[styles.regenButton, loadingRegen && styles.regenButtonDisabled]}
          onPress={handleRegenerateAll}
          disabled={loadingRegen}
        >
          {loadingRegen ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <Text style={styles.regenButtonText}>Regenerate All Slots</Text>
          )}
        </TouchableOpacity>
      </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg0
  },
  scrollContent: {
    paddingBottom: 40
  },
  addFoodModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  addFoodModalContainer: {
    backgroundColor: '#1c1c1e',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 32,
    paddingHorizontal: 24,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  addFoodModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  addFoodModalThumb: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginRight: 16,
  },
  addFoodModalTitle: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  addFoodModalCals: {
    color: Colors.gray1,
    fontSize: 14,
    fontWeight: '600',
  },
  profileBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: Colors.bg1 || '#111111'
  },
  profileNameText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2
  },
  profileStatsText: {
    color: Colors.gray1,
    fontSize: 13,
    marginBottom: 2
  },
  profileSubStatsText: {
    color: Colors.gray1,
    fontSize: 12
  },
  editProfileBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  editProfileBtnText: {
    color: Colors.neon,
    fontSize: 12,
    fontWeight: '600'
  },
  dashboardCard: {
    margin: 20,
    padding: 20,
    backgroundColor: Colors.bg1 || '#111111',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border
  },
  dashboardTitle: {
    color: Colors.neon,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 15,
    letterSpacing: 1
  },
  dashboardGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20
  },
  dashboardGridItem: {
    alignItems: 'center',
    flex: 1
  },
  dashboardItemLabel: {
    color: Colors.gray1,
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 4
  },
  dashboardItemValue: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: '800'
  },
  dashboardItemUnit: {
    color: Colors.gray1,
    fontSize: 10,
    marginTop: 2
  },
  dashboardOperator: {
    color: Colors.gray1,
    fontSize: 20,
    marginHorizontal: 5
  },
  budgetDetailsContainer: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 15
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  budgetText: {
    color: Colors.gray1,
    fontSize: 13
  },
  budgetValText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600'
  },
  progressContainer: {
    marginBottom: 15
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4
  },
  progressLabel: {
    color: Colors.gray1,
    fontSize: 11,
    textAlign: 'right'
  },
  macroProgressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 15
  },
  macroCol: {
    flex: 1
  },
  macroLabel: {
    color: Colors.gray1,
    fontSize: 10,
    marginBottom: 4
  },
  macroBarBg: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 2,
    overflow: 'hidden'
  },
  macroBarFill: {
    height: '100%',
    borderRadius: 2
  },
  searchCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: Colors.bg1 || '#111111',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border
  },
  sectionTitle: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12
  },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    color: Colors.white,
    padding: 12,
    fontSize: 15,
    marginBottom: 10
  },
  searchResultsContainer: {
    marginTop: 15,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  searchResultItemActive: {
    backgroundColor: 'rgba(0,191,255,0.08)',
    borderColor: Colors.neon
  },
  foodThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    marginRight: 12
  },
  foodNameText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2
  },
  foodMacrosText: {
    color: Colors.gray1,
    fontSize: 13,
    fontWeight: '500'
  },
  noResultsText: {
    color: Colors.gray1,
    fontSize: 13,
    padding: 15,
    textAlign: 'center'
  },
  inlineOptionsContainer: {
    backgroundColor: 'rgba(0,191,255,0.02)',
    borderRadius: 12,
    padding: 15,
    marginTop: 10
  },
  inlineOptionsTitle: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12
  },
  inputLabel: {
    color: Colors.gray1,
    fontSize: 12,
    marginBottom: 6,
    fontWeight: '600'
  },
  slotButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap'
  },
  slotSelectButton: {
    flex: 1,
    minWidth: 70,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center'
  },
  slotSelectButtonActive: {
    backgroundColor: 'rgba(0,191,255,0.1)'
  },
  slotSelectButtonText: {
    color: Colors.gray1,
    fontSize: 10,
    fontWeight: '700'
  },
  slotSelectButtonTextActive: {
    color: Colors.neon
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15
  },
  searchStepperButton: {
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchStepperInput: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 8,
    color: Colors.white,
    width: 60,
    height: 36,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600'
  },
  calculatedAddCals: {
    color: Colors.amber,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 'auto'
  },
  inlineActionButtonsRow: {
    flexDirection: 'row',
    gap: 10
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  confirmBtn: {
    backgroundColor: Colors.neon
  },
  actionBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '700'
  },
  mealCard: {
    backgroundColor: Colors.bg1 || '#111111',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    paddingBottom: 10
  },
  mealName: {
    color: Colors.neon,
    fontSize: 18,
    fontWeight: 'bold'
  },
  mealTarget: {
    color: Colors.gray1,
    fontSize: 11,
    marginTop: 2
  },
  mealCals: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold'
  },
  mealMacros: {
    color: Colors.gray1,
    fontSize: 11,
    marginTop: 2
  },
  emptyMealBox: {
    padding: 20,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    alignItems: 'center'
  },
  mealItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.03)'
  },
  itemName: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600'
  },
  itemServing: {
    color: Colors.gray1,
    fontSize: 12,
    marginTop: 1
  },
  itemMacrosDetail: {
    color: Colors.neon,
    fontSize: 11,
    marginTop: 2
  },
  itemActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  stepperButton: {
    width: 28,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border
  },
  stepperButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold'
  },
  multiplierText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
    width: 32,
    textAlign: 'center'
  },
  deleteButton: {
    marginLeft: 4,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deleteButtonText: {
    color: Colors.red,
    fontSize: 16,
    fontWeight: 'bold'
  },
  advisorCard: {
    margin: 20,
    padding: 20,
    backgroundColor: Colors.bg1 || '#111111',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border
  },
  advisorTitle: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8
  },
  advisorDesc: {
    color: Colors.gray1,
    fontSize: 13,
    marginBottom: 15
  },
  advisorRecRow: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: Colors.neon
  },
  advisorRecText: {
    color: Colors.white,
    fontSize: 12,
    lineHeight: 18
  },
  regenButton: {
    backgroundColor: 'rgba(255,184,0,0.1)',
    borderWidth: 1,
    borderColor: Colors.amber,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15
  },
  regenButtonDisabled: {
    opacity: 0.5
  },
  regenButtonText: {
    color: Colors.amber,
    fontSize: 14,
    fontWeight: 'bold'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: Colors.bg1 || '#111111',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden'
  },
  modalScrollContent: {
    padding: 20
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 20,
    textAlign: 'center'
  },
  formGroup: {
    marginBottom: 16
  },
  formLabel: {
    color: Colors.gray1,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8
  },
  formInput: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    color: Colors.white,
    padding: 12,
    fontSize: 16
  },
  selectorRow: {
    flexDirection: 'row',
    gap: 10
  },
  selectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  selectorOption: {
    flex: 1,
    minWidth: 100,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectorOptionActive: {
    borderColor: Colors.neon,
    backgroundColor: 'rgba(0,191,255,0.1)'
  },
  selectorText: {
    color: Colors.gray1,
    fontSize: 13,
    fontWeight: '600'
  },
  selectorTextActive: {
    color: Colors.neon
  },
  modalActions: {
    flexDirection: 'row',
    gap: 15,
    marginTop: 24,
    marginBottom: 10
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalCancelBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: Colors.border
  },
  modalConfirmBtn: {
    backgroundColor: Colors.neon
  },
  modalBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold'
  },
  clearScannedBtn: {
    marginTop: 15,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: Colors.red,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearScannedBtnText: {
    color: Colors.red,
    fontSize: 13,
    fontWeight: 'bold',
  },
  scannerCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: Colors.bg1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scannerTitle: {
    color: Colors.neon,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 15,
    letterSpacing: 1,
  },
  scanBtn: {
    backgroundColor: 'rgba(0, 191, 255, 0.05)',
    borderWidth: 1,
    borderColor: Colors.neon,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBtnText: {
    color: Colors.neon,
    fontSize: 14,
    fontWeight: 'bold',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    color: Colors.gray1,
    fontSize: 13,
    marginTop: 10,
  },
  previewContainer: {
    flexDirection: 'row',
    gap: 15,
    alignItems: 'flex-start',
  },
  imageWrapper: {
    width: 120,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  resultContainer: {
    flex: 1,
  },
  resultFoodName: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  resultStatsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  resultStatBox: {
    flex: 1,
    backgroundColor: Colors.bg2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 6,
    alignItems: 'center',
  },
  resultStatVal: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  resultStatLabel: {
    color: Colors.gray1,
    fontSize: 8,
    marginTop: 2,
  },
  scannerActionButtons: {
    flexDirection: 'column',
    gap: 8,
  },
  scannerActionBtn: {
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerConfirmBtn: {
    backgroundColor: Colors.neon,
  },
  scannerCancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scannerActionBtnText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  }
});
