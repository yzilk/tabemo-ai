import React, { useEffect, useState } from 'react';
import type { DayPlan } from '../../hooks/useWeeklyPlan';
import { WeeklyRecipeModal } from './WeeklyRecipeModal';

const TERRA = '#C4622D';
const MEAL_LABELS = ['夜'];
const MEAL_KEYS = ['dinner'] as const;

interface Props {
  plans: DayPlan[];
  loading: boolean;
  generated: boolean;
  onUpdateAte: (dayIndex: number, meal: 'breakfast' | 'lunch' | 'dinner', value: string) => void;
}

interface MealCellProps {
  label: string;
  mealKey: typeof MEAL_KEYS[number];
  plan: DayPlan;
  onUpdateAte: Props['onUpdateAte'];
  onViewRecipe: (name: string) => void; // 追加
  flipDelay: number;
  generated: boolean;
  loading: boolean;
}

const MealCell: React.FC<MealCellProps> = ({ 
  label, mealKey, plan, onUpdateAte, onViewRecipe, flipDelay, generated, loading 
}) => {
  const [flipped, setFlipped] = useState(false);
  const recipe = plan[mealKey];
  const ateValue = plan.ate?.[mealKey] ?? '';

  // generated/recipe/flipDelayが変わったらレンダー中に即座にflippedをリセットする
  // （Reactが推奨する派生state更新パターン。タイマーのスケジューリングのみeffectに残す）
  const [prevDeps, setPrevDeps] = useState({ generated, recipe, flipDelay });
  if (prevDeps.generated !== generated || prevDeps.recipe !== recipe || prevDeps.flipDelay !== flipDelay) {
    setPrevDeps({ generated, recipe, flipDelay });
    setFlipped(false);
  }

  useEffect(() => {
    if (generated && recipe) {
      const timer = setTimeout(() => setFlipped(true), flipDelay);
      return () => clearTimeout(timer);
    }
  }, [generated, recipe, flipDelay]);

  return (
    <div
      className="rounded-xl p-3 flex flex-col gap-1.5"
      style={{
        background: recipe ? 'rgba(196,98,45,0.06)' : 'white',
        border: '1px solid rgba(196,98,45,0.12)',
        perspective: '400px',
      }}
    >
      <div className="text-[10px] text-[#8C8C7A]">{label}</div>

      {plan.isPast ? (
        <input
          type="text"
          value={ateValue}
          onChange={(e) => onUpdateAte(plan.dayIndex, mealKey, e.target.value)}
          placeholder="入力"
          className="text-[11px] text-[#1A1A1A] bg-transparent outline-none placeholder:text-[#8C8C7A]/40 w-full"
        />
      ) : flipped && recipe ? (
        // ボタン付きの表示にアップデート
        <div className="flex flex-col gap-2">
          <div className="flip-in text-[11px] font-serif text-[#1A1A1A] leading-tight">
            {recipe.name}
          </div>
          <button
            onClick={(e) => { 
              e.stopPropagation(); 
              onViewRecipe(recipe.name); 
            }}
            className="text-[10px] px-2 py-1 rounded-lg transition-all text-center hover:opacity-80"
            style={{ 
              background: 'rgba(196,98,45,0.08)', 
              color: '#C4622D', 
              border: '1px solid rgba(196,98,45,0.2)' 
            }}
          >
            🍳 レシピを見る
          </button>
        </div>
      ) : loading ? (
        <div className="text-[10px] text-[#8C8C7A] animate-pulse">…</div>
      ) : (
        <div className="text-[10px] text-[#8C8C7A]/50">未設定</div>
      )}
    </div>
  );
};

export const WeeklyPlan: React.FC<Props> = ({ plans, loading, generated, onUpdateAte }) => {
  const [selectedDish, setSelectedDish] = useState<string | null>(null);

  return (
    <>
      {/* モーダルの表示制御 */}
      {selectedDish && (
        <WeeklyRecipeModal
          dishName={selectedDish}
          onClose={() => setSelectedDish(null)}
        />
      )}

      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-1">Weekly Menu</div>
            <div className="font-serif text-[24px] text-[#1A1A1A]">今週の献立</div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {plans.map((plan, planIndex) => (
            <div
              key={plan.day}
              className="rounded-2xl p-4"
              style={{
                background: plan.isPast ? 'rgba(255,255,255,0.5)' : 'white',
                border: plan.isToday
                  ? `1px solid rgba(196,98,45,0.4)`
                  : '1px solid rgba(196,98,45,0.12)',
                boxShadow: plan.isToday
                  ? '0 2px 16px rgba(196,98,45,0.1)'
                  : '0 2px 8px rgba(196,98,45,0.04)',
                opacity: plan.isPast ? 0.7 : 1,
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-serif text-[14px] text-white"
                  style={{
                    background: plan.isToday ? TERRA : plan.isPast ? '#aaaaaa' : 'rgba(196,98,45,0.6)',
                  }}
                >
                  {plan.day}
                </div>
                <div className="text-[11px] text-[#8C8C7A] tracking-widest">
                  {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][plan.dayIndex]}
                </div>
                {plan.isToday && (
                  <div
                    className="ml-auto text-[10px] px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(196,98,45,0.1)', color: TERRA }}
                  >
                    TODAY
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                {MEAL_KEYS.map((mealKey, j) => (
                  <MealCell
                    key={mealKey}
                    label={MEAL_LABELS[j]}
                    mealKey={mealKey}
                    plan={plan}
                    onUpdateAte={onUpdateAte}
                    onViewRecipe={setSelectedDish} // ここで関数を渡す
                    flipDelay={planIndex * 250 + j * 120}
                    generated={generated}
                    loading={loading}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};