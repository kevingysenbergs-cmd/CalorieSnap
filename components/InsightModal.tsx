import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, TrendingUp, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from "recharts";

interface DayData {
  day: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface InsightModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: DayData[];
  goal: number;
}

export function InsightModal({ isOpen, onClose, data, goal }: InsightModalProps) {
  if (!isOpen) return null;

  const averageCalories = Math.round(data.reduce((sum, d) => sum + d.calories, 0) / data.length);
  const maxCalories = Math.max(...data.map(d => d.calories));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-4xl bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-800"
        >
          <div className="p-8">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                  <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  7-Day Nutrition Insights
                </h2>
                <p className="text-slate-500 mt-1 font-medium">Tracking your performance over the past week</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-slate-500 hover:text-white" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Stats Summary Area */}
              <div className="lg:col-span-1 flex flex-col gap-4">
                <Card className="border border-slate-800 bg-slate-950 shadow-none">
                  <CardContent className="p-6">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Avg. Daily Intake</span>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-3xl font-black text-emerald-500">{averageCalories}</span>
                      <span className="text-sm font-bold text-slate-500">kcal / day</span>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border border-slate-800 bg-slate-950 shadow-none">
                  <CardContent className="p-6">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Peak Consumption</span>
                    <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-black text-white">{maxCalories}</span>
                    <span className="text-sm font-bold text-slate-500">kcal</span>
                    </div>
                  </CardContent>
                </Card>
                <div className="p-6 bg-slate-950 rounded-2xl border border-emerald-500/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-emerald-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Consistency</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    You've hit your calorie target on <span className="text-emerald-500 font-bold">{data.filter(d => d.calories <= goal * 1.1 && d.calories >= goal * 0.9).length}</span> out of the last 7 days.
                  </p>
                </div>
              </div>

              {/* Chart Area */}
              <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-3xl p-6 min-h-[350px]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-slate-500 uppercase text-xs tracking-wider">Calorie Trend</h3>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                      <span className="text-[10px] font-bold text-slate-500">Calories</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 bg-slate-800 border border-slate-700 rounded-full border-dashed" />
                      <span className="text-[10px] font-bold text-slate-500">Goal ({goal})</span>
                    </div>
                  </div>
                </div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                      <XAxis 
                        dataKey="day" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }}
                        dy={10}
                      />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'transparent' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{d.day}</p>
                                <p className="text-lg font-black">{d.calories} <span className="text-xs font-normal">kcal</span></p>
                                <div className="grid grid-cols-3 gap-3 mt-2 border-t border-slate-800 pt-2">
                                  <div>
                                    <p className="text-[8px] text-indigo-400 font-bold uppercase">P</p>
                                    <p className="text-xs font-bold">{d.protein}g</p>
                                  </div>
                                  <div>
                                    <p className="text-[8px] text-amber-400 font-bold uppercase">C</p>
                                    <p className="text-xs font-bold">{d.carbs}g</p>
                                  </div>
                                  <div>
                                    <p className="text-[8px] text-rose-400 font-bold uppercase">F</p>
                                    <p className="text-xs font-bold">{d.fat}g</p>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar 
                        dataKey="calories" 
                        radius={[6, 6, 6, 6]}
                        barSize={32}
                      >
                        {data.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.calories > goal ? '#f43f5e' : '#10b981'} 
                            fillOpacity={0.8}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-800">
              <Button onClick={onClose} className="rounded-xl px-12 h-12 bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition-all shadow-lg shadow-emerald-500/20">
                Close Insights
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
