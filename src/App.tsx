import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  Utensils, 
  Flame, 
  Dna, 
  Wheat, 
  Droplet, 
  History,
  Info,
  Loader2,
  Camera,
  X,
  Upload,
  BarChart3
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { InsightModal } from "@/components/InsightModal";

interface NutrientInfo {
  protein: number;
  carbs: number;
  fat: number;
}

interface Ingredient {
  name: string;
  quantity: string;
  calories: number;
}

interface MealData {
  mealName: string;
  totalCalories: number;
  nutrients: NutrientInfo;
  ingredients: Ingredient[];
  healthScore: number;
  summary: string;
}

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mealData, setMealData] = useState<MealData | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [portionWeight, setPortionWeight] = useState<number | "">(""); 
  const [baseMealData, setBaseMealData] = useState<MealData | null>(null);
  
  // New States for Tracking
  const [journal, setJournal] = useState<(MealData & { image?: string | null, id: number; timestamp: string })[]>(() => {
    const saved = localStorage.getItem("caloriePulse_journal");
    return saved ? JSON.parse(saved) : [];
  });

  const [dailyGoal, setDailyGoal] = useState(() => {
    const saved = localStorage.getItem("caloriePulse_dailyGoal");
    return saved ? parseInt(saved) : 2500;
  });

  const [proteinGoal, setProteinGoal] = useState(() => {
    const saved = localStorage.getItem("caloriePulse_proteinGoal");
    return saved ? parseInt(saved) : 150;
  });

  const [carbsGoal, setCarbsGoal] = useState(() => {
    const saved = localStorage.getItem("caloriePulse_carbsGoal");
    return saved ? parseInt(saved) : 250;
  });

  const [fatGoal, setFatGoal] = useState(() => {
    const saved = localStorage.getItem("caloriePulse_fatGoal");
    return saved ? parseInt(saved) : 80;
  });

  const [waterIntake, setWaterIntake] = useState(() => {
    const saved = localStorage.getItem("caloriePulse_waterIntake");
    return saved ? parseInt(saved) : 0;
  });

  const [isInsightOpen, setIsInsightOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("caloriePulse_journal", JSON.stringify(journal));
  }, [journal]);

  useEffect(() => {
    localStorage.setItem("caloriePulse_dailyGoal", dailyGoal.toString());
  }, [dailyGoal]);

  useEffect(() => {
    localStorage.setItem("caloriePulse_proteinGoal", proteinGoal.toString());
    localStorage.setItem("caloriePulse_carbsGoal", carbsGoal.toString());
    localStorage.setItem("caloriePulse_fatGoal", fatGoal.toString());
  }, [proteinGoal, carbsGoal, fatGoal]);

  useEffect(() => {
    localStorage.setItem("caloriePulse_waterIntake", waterIntake.toString());
  }, [waterIntake]);

  const [currentRecipe, setCurrentRecipe] = useState<string | null>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);

  const totalCaloriesToday = journal.reduce((sum, meal) => sum + meal.totalCalories, 0);

  const fetchRecipe = async () => {
    if (!mealData) return;
    setRecipeLoading(true);
    setCurrentRecipe(null);
    try {
      const response = await fetch("/api/recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          mealName: mealData.mealName, 
          ingredients: mealData.ingredients,
          totalCalories: mealData.totalCalories
        }),
      });
      const data = await response.json();
      setCurrentRecipe(data.recipe);
    } catch (error) {
      toast.error("Failed to generate recipe");
    } finally {
      setRecipeLoading(false);
    }
  };

  const logMeal = () => {
    if (!mealData) return;
    const newEntry = {
      ...mealData,
      id: Date.now() + Math.random(),
      image: selectedImage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setJournal([newEntry, ...journal]);
    setMealData(null);
    setSelectedImage(null);
    setCurrentRecipe(null);
    setInput("");
    setIsEditing(false);
    toast.success("Meal logged to journal!");
  };

  const addWater = (amount: number) => {
    setWaterIntake(prev => prev + amount);
    toast.success(`Logged ${amount}ml of water`);
  };

  const updateNutrient = (key: keyof NutrientInfo, value: string) => {
    if (!mealData) return;
    const numValue = parseFloat(value) || 0;
    const newNutrients = { ...mealData.nutrients, [key]: numValue };
    
    // Recalculate total calories based on macros (4/4/9 rule)
    const newTotal = Math.round(newNutrients.protein * 4 + newNutrients.carbs * 4 + newNutrients.fat * 9);
    
    setMealData({
      ...mealData,
      nutrients: newNutrients,
      totalCalories: newTotal
    });
  };

  const updateIngredient = (index: number, key: keyof Ingredient, value: string) => {
    if (!mealData) return;
    const newIngredients = [...mealData.ingredients];
    if (key === 'calories') {
      newIngredients[index] = { ...newIngredients[index], [key]: parseFloat(value) || 0 };
    } else {
      newIngredients[index] = { ...newIngredients[index], [key]: value };
    }

    setMealData({
      ...mealData,
      ingredients: newIngredients
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setInput(""); // Clear text input if image is selected
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyzeImage = async () => {
    if (!selectedImage) return;

    setLoading(true);
    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: selectedImage }),
      });

      if (!response.ok) {
        throw new Error("Failed to analyze image");
      }

      const data: MealData = await response.json();
      setMealData(data);
      setBaseMealData(data);
      setPortionWeight(""); 
      toast.success(`Identified meal: ${data.mealName}`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to analyze the plate. Please try a clearer picture.");
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) {
      toast.error("Please enter what you're eating!");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mealDescription: input }),
      });

      if (!response.ok) {
        throw new Error("Failed to lookup nutrition info");
      }

      const data: MealData = await response.json();
      setMealData(data);
      setBaseMealData(data);
      setPortionWeight("");
      toast.success(`Calculated calories for ${data.mealName}`);
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const adjustPortion = (weight: number) => {
    if (!baseMealData || !weight) return;
    
    // Estimate total weight from quantity strings (e.g. "200g")
    const estimatedTotalWeight = baseMealData.ingredients.reduce((sum, item) => {
      const match = item.quantity.match(/(\d+)/);
      return sum + (match ? parseInt(match[0]) : 0);
    }, 0) || 500; // fallback to 500g

    const factor = weight / estimatedTotalWeight;
    
    setMealData({
      ...baseMealData,
      totalCalories: Math.round(baseMealData.totalCalories * factor),
      nutrients: {
        protein: Math.round(baseMealData.nutrients.protein * factor * 10) / 10,
        carbs: Math.round(baseMealData.nutrients.carbs * factor * 10) / 10,
        fat: Math.round(baseMealData.nutrients.fat * factor * 10) / 10,
      },
      ingredients: baseMealData.ingredients.map(item => ({
        ...item,
        calories: Math.round(item.calories * factor),
        quantity: item.quantity.replace(/\d+/, match => Math.round(parseInt(match) * factor).toString())
      }))
    });
  };

  const getSevenDayData = () => {
    // In a real app, this would come from a server. Here we combine current journal + mock previous days
    const mockDays = [
      { day: "Mon", calories: 2100, protein: 140, carbs: 220, fat: 70 },
      { day: "Tue", calories: 2450, protein: 160, carbs: 260, fat: 85 },
      { day: "Wed", calories: 1980, protein: 130, carbs: 200, fat: 65 },
      { day: "Thu", calories: 2300, protein: 155, carbs: 240, fat: 75 },
      { day: "Fri", calories: 2600, protein: 170, carbs: 290, fat: 90 },
      { day: "Sat", calories: 2800, protein: 150, carbs: 350, fat: 100 },
    ];

    const currentDay = {
      day: "Today",
      calories: totalCaloriesToday,
      protein: Math.round(journal.reduce((s, m) => s + m.nutrients.protein, 0)),
      carbs: Math.round(journal.reduce((s, m) => s + m.nutrients.carbs, 0)),
      fat: Math.round(journal.reduce((s, m) => s + m.nutrients.fat, 0)),
    };

    return [...mockDays, currentDay];
  };

  return (
    <div className="dark min-h-screen w-full bg-slate-950 text-slate-100 font-sans flex flex-col overflow-hidden">
      {/* Top Navigation */}
      <nav className="h-16 px-8 border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl flex items-center justify-between flex-shrink-0 z-10">
        <div className="flex items-center gap-2">
          <motion.div 
            whileHover={{ rotate: 180 }}
            className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20"
          >
            <Flame className="w-4 h-4 text-white" />
          </motion.div>
          <span className="font-black text-xl tracking-tighter text-white">CALORIE<span className="text-emerald-500">PULSE</span></span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold leading-none">Daily Goal</span>
            <div className="flex items-center gap-2 mt-1">
               <Input 
                type="number"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(parseInt(e.target.value) || 0)}
                className="h-6 w-16 text-right px-1 text-xs font-bold bg-slate-900 border-slate-800 text-white"
               />
               <span className="text-sm font-bold text-slate-300">{totalCaloriesToday} / {dailyGoal} kcal</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700 shadow-sm flex items-center justify-center overflow-hidden">
             <Utensils className="w-5 h-5 text-slate-400" />
          </div>
        </div>
      </nav>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden flex-col md:flex-row">
        {/* Left Panel: Meal Builder & Journal */}
        <div className="w-full md:w-3/5 p-8 flex flex-col gap-8 border-r border-slate-800 overflow-y-auto">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold text-white tracking-tight">Daily Record</h1>
            <p className="text-slate-400 text-sm">Analyze new meals or browse your daily nutrition history.</p>
          </div>

          <div className="flex flex-col gap-6">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (selectedImage) handleAnalyzeImage();
                else handleLookup();
              }} 
              className="relative group"
            >
              {selectedImage ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative w-full rounded-xl overflow-hidden border border-slate-800 shadow-sm bg-slate-900 flex flex-col items-center"
                >
                  <img src={selectedImage} alt="Food to analyze" className="w-full max-h-[300px] object-cover" />
                  <button 
                    type="button"
                    onClick={() => setSelectedImage(null)}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full backdrop-blur-md transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="p-4 w-full bg-slate-950 flex justify-between items-center gap-4 border-t border-slate-800">
                    <p className="text-sm text-slate-400 font-medium whitespace-nowrap">Image ready for identification</p>
                    <button 
                      type="submit"
                      disabled={loading}
                      className="bg-emerald-500 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Identify Plate"}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex gap-2">
                  <div className="relative flex-1 group">
                    <input 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={loading}
                      type="text" 
                      placeholder="Add ingredient or snap a plate..." 
                      className="w-full h-14 pl-12 pr-4 bg-slate-900 border border-slate-800 rounded-xl shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all text-lg placeholder:text-slate-600 text-white"
                    />
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-emerald-500 transition-colors">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                    </div>
                  </div>
                  
                  <label title="Take Photo" className="h-14 w-14 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl shadow-sm cursor-pointer hover:border-emerald-500 hover:text-emerald-500 transition-all active:scale-95 flex-shrink-0 group">
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment"
                      onChange={handleImageChange}
                      className="hidden" 
                    />
                    <Camera className="w-6 h-6 text-slate-600 group-hover:text-emerald-500 transition-colors" />
                  </label>

                  <label title="Upload Photo" className="h-14 w-14 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl shadow-sm cursor-pointer hover:border-emerald-500 hover:text-emerald-500 transition-all active:scale-95 flex-shrink-0 group">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageChange}
                      className="hidden" 
                    />
                    <Upload className="w-6 h-6 text-slate-600 group-hover:text-emerald-500 transition-colors" />
                  </label>

                  {input && !loading && (
                    <button 
                      type="submit"
                      className="h-14 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                    >
                      Analyze
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>

          <div className="flex-1 flex flex-col gap-6">
            <AnimatePresence mode="popLayout">
              {/* CURRENT ANALYSIS */}
              {mealData && (
                <motion.div
                  key="current-meal-analysis"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-emerald-950/20 p-6 rounded-2xl border-2 border-emerald-500/20 shadow-lg shadow-emerald-500/5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <div className="p-1.5 bg-emerald-500 text-white rounded-lg"><Utensils className="w-4 h-4"/></div>
                       <h3 className="font-bold text-white">New Analysis</h3>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 shadow-sm">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Portion:</span>
                        <Input 
                          type="number"
                          placeholder="Scale (g)"
                          className="h-6 w-16 text-xs font-bold border-none bg-transparent p-0 focus-visible:ring-0 text-white"
                          value={portionWeight}
                          onChange={(e) => {
                            const val = e.target.value === "" ? "" : parseFloat(e.target.value);
                            setPortionWeight(val);
                            if (typeof val === 'number') adjustPortion(val);
                          }}
                        />
                        <span className="text-[10px] font-bold text-slate-500">g</span>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={fetchRecipe} disabled={recipeLoading} className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10">
                          {recipeLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                          Get Recipe
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setIsEditing(!isEditing)} className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/10">
                          {isEditing ? "Save Edits" : "Correct Data"}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {currentRecipe && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="bg-slate-900 p-4 rounded-xl border border-emerald-500/30 text-sm prose prose-invert prose-sm max-w-none"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] uppercase font-bold text-emerald-400">Suggested Recipe</span>
                        <button onClick={() => setCurrentRecipe(null)} className="text-slate-500 hover:text-white"><X className="w-3 h-3"/></button>
                      </div>
                      <div className="markdown-body">
                        <ReactMarkdown>{currentRecipe}</ReactMarkdown>
                      </div>
                    </motion.div>
                  )}

                  <div className="space-y-3">
                    {mealData.ingredients.map((item, idx) => (
                      <div key={`${item.name}-${idx}`} className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between shadow-sm">
                         {isEditing ? (
                           <div className="flex gap-2 flex-1 items-center">
                             <Input className="h-8 flex-1 bg-slate-950 border-slate-800 text-white" value={item.name} onChange={(e) => updateIngredient(idx, 'name', e.target.value)} />
                             <Input className="h-8 w-24 bg-slate-950 border-slate-800 text-white" value={item.quantity} onChange={(e) => updateIngredient(idx, 'quantity', e.target.value)} />
                             <Input type="number" className="h-8 w-16 bg-slate-950 border-slate-800 text-white" value={item.calories} onChange={(e) => updateIngredient(idx, 'calories', e.target.value)} />
                           </div>
                         ) : (
                           <>
                             <div>
                               <p className="text-sm font-bold text-white">{item.name}</p>
                               <p className="text-xs text-slate-500">{item.quantity}</p>
                             </div>
                             <div className="text-right">
                               <p className="text-sm font-bold text-emerald-400">{item.calories} kcal</p>
                             </div>
                           </>
                         )}
                      </div>
                    ))}
                  </div>

                  <Button onClick={logMeal} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 rounded-xl shadow-lg shadow-emerald-600/20">
                    Log to Journal
                  </Button>
                </motion.div>
              )}

              {/* JOURNAL HISTORY */}
              <div className="space-y-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 font-bold px-1 flex items-center justify-between">
                  <span>Today's Journal</span>
                  <Badge variant="outline" className="text-slate-500 border-slate-800">{journal.length} Entry</Badge>
                </div>

                {journal.length === 0 && !loading && !mealData && (
                   <div className="py-20 flex flex-col items-center justify-center text-center gap-4 opacity-40">
                     <History className="w-12 h-12 text-slate-800" />
                     <p className="text-sm font-medium text-slate-500 max-w-[200px]">No meals logged today</p>
                   </div>
                )}

                {journal.map((entry) => (
                  <motion.div 
                    layout
                    key={entry.id}
                    className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm overflow-hidden flex flex-col sm:flex-row border-l-4 border-l-emerald-500"
                  >
                    {entry.image && (
                      <div className="w-full sm:w-32 h-32 flex-shrink-0 bg-slate-800 relative group overflow-hidden">
                        <img src={entry.image} alt={entry.mealName} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                        <div className="absolute top-1 left-1 bg-black/50 backdrop-blur-sm text-white px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest">{entry.timestamp}</div>
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-center gap-1">
                       <div className="flex justify-between items-start">
                         <h3 className="font-bold text-white text-lg">{entry.mealName}</h3>
                         <span className="text-lg font-black text-emerald-400">{entry.totalCalories} kcal</span>
                       </div>
                       <p className="text-xs text-slate-500 italic line-clamp-1">{entry.summary}</p>
                       <div className="flex gap-4 mt-2">
                          <div className="flex items-center gap-1.5 opacity-60">
                             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                             <span className="text-[10px] font-bold text-slate-400">{entry.nutrients.protein}g P</span>
                          </div>
                          <div className="flex items-center gap-1.5 opacity-60">
                             <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                             <span className="text-[10px] font-bold text-slate-400">{entry.nutrients.carbs}g C</span>
                          </div>
                          <div className="flex items-center gap-1.5 opacity-60">
                             <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                             <span className="text-[10px] font-bold text-slate-400">{entry.nutrients.fat}g F</span>
                          </div>
                       </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Panel: Summary & Analytics */}
        <div className="hidden md:flex w-2/5 bg-slate-950 p-8 flex-col gap-8 shadow-[-10px_0_30px_rgba(0,0,0,0.2)] overflow-y-auto">
          {/* DAILY PROGRESS RING */}
          <div className="flex flex-col items-center py-6 border-b border-slate-800">
            <div className="relative w-48 h-48">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="96" cy="96" r="88" stroke="#1e293b" strokeWidth="12" fill="transparent" />
                <motion.circle 
                  cx="96" cy="96" r="88" 
                  stroke={totalCaloriesToday > 0 ? "#10b981" : "#1e293b"} 
                  strokeWidth="12" 
                  fill="transparent" 
                  strokeDasharray="552.92" 
                  initial={{ strokeDashoffset: 552.92 }}
                  animate={{ strokeDashoffset: 552.92 * (1 - Math.min(totalCaloriesToday / dailyGoal, 1)) }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  strokeLinecap="round" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span 
                  key={totalCaloriesToday}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-4xl font-black text-white tracking-tighter"
                >
                  {totalCaloriesToday}
                </motion.span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-none mt-1">/ {dailyGoal} kcal</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* AGGREGATED MACROS */}
            {[
              { label: "Protein", key: "protein", color: "indigo", unit: "g", target: proteinGoal, setter: setProteinGoal },
              { label: "Carbs", key: "carbs", color: "amber", unit: "g", target: carbsGoal, setter: setCarbsGoal },
              { label: "Fat", key: "fat", color: "rose", unit: "g", target: fatGoal, setter: setFatGoal }
            ].map((macro) => {
              const val = journal.reduce((sum, m) => sum + (m.nutrients[macro.key as keyof NutrientInfo] || 0), 0);
              return (
                <div key={macro.label} className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
                  <div className={`text-[10px] font-bold text-${macro.color}-500 uppercase mb-1`}>{macro.label}</div>
                  <div className="text-xl font-black text-white">{Math.round(val)}{macro.unit}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[9px] text-slate-500 font-bold uppercase">Goal:</span>
                    <Input 
                      type="number"
                      value={macro.target}
                      onChange={(e) => macro.setter(parseInt(e.target.value) || 0)}
                      className="h-4 w-10 p-0 text-[10px] font-bold border-none bg-transparent focus-visible:ring-0 text-white"
                    />
                  </div>
                  <div className="w-full h-1 bg-slate-800 mt-2 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((val / macro.target) * 100, 100)}%` }}
                      className={`h-full bg-${macro.color}-500 rounded-full`} 
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* WATER TRACKING */}
          <div className="flex flex-col gap-4">
             <div className="bg-blue-950/20 rounded-2xl p-5 border border-blue-900/50 flex flex-col gap-4">
               <div className="flex items-center justify-between">
                 <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2">
                   <Droplet className="w-4 h-4" />
                   Water Tracking
                 </h4>
                 <span className="text-sm font-black text-blue-400">{waterIntake}ml</span>
               </div>
               
               <div className="flex gap-2">
                 {[100, 250, 500].map((ml) => (
                   <button 
                    key={ml}
                    onClick={() => addWater(ml)}
                    className="flex-1 h-10 bg-slate-900 border border-blue-900 text-[10px] font-bold rounded-xl text-blue-400 hover:bg-blue-500 hover:text-white transition-all active:scale-95 shadow-sm"
                   >
                     +{ml}ml
                   </button>
                 ))}
                 <button 
                  onClick={() => setWaterIntake(0)}
                  className="w-10 h-10 bg-slate-900 border border-red-900 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all active:scale-95"
                 >
                   <X className="w-4 h-4" />
                 </button>
               </div>
               
               <div className="w-full h-2 bg-blue-900/20 rounded-full overflow-hidden">
                 <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((waterIntake / 3000) * 100, 100)}%` }}
                  className="h-full bg-blue-500 rounded-full" 
                 />
               </div>
             </div>
          </div>

          <div className="mt-auto flex flex-col gap-3">
             <div className="p-4 bg-slate-900 rounded-xl text-[11px] text-slate-400 leading-relaxed font-medium flex items-start gap-3 border border-slate-800">
                <Info className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Goal status: {totalCaloriesToday > dailyGoal ? "Over limit" : (dailyGoal - totalCaloriesToday) + " kcal remaining"} today to hit your target.</span>
             </div>
             <Button 
                onClick={() => setIsInsightOpen(true)}
                variant="outline" 
                className="w-full h-14 border-slate-800 text-slate-300 rounded-xl font-bold flex items-center gap-2 group hover:bg-slate-900 transition-colors"
              >
               <BarChart3 className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
               View 7-Day Insight
             </Button>
          </div>
        </div>
      </div>
      
      <InsightModal 
        isOpen={isInsightOpen} 
        onClose={() => setIsInsightOpen(false)} 
        data={getSevenDayData()} 
        goal={dailyGoal}
      />

      <Toaster position="bottom-center" />
    </div>
  );
}

