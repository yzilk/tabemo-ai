import React, { useEffect, useState } from 'react';
import type { DayPlan } from '../../hooks/useWeeklyPlan';

const MEAL_LABELS = ['朝', '昼', '夜'];
const MEAL_KEYS = ['breakfast', 'lunch', 'dinner'] as const;

interface Props {
  plans: DayPlan[];
  loading: boolean;
  generated: boolean;
  onGenerate: () => void;
  onUpdateAte: (dayIndex: number, meal: 'breakfast' | 'lunch' | 'dinner', value: string) => void;
}

interface MealCellProps {
  label: string;
  mealKey: typeof MEAL_KEYS[number];
  plan: DayPlan;
  onUpdateAte: Props['onUpdateAte'];
  flipDelay: number;
  generated: boolean;
  loading: boolean; 
}

const MealCell: React.FC<MealCellProps> = ({ label, mealKey, plan, onUpdateAte, flipDelay, generated, loading }) => {
  const [flipped, setFlipped] = useState(false);
  const recipe = plan[mealKey];
  const ateValue = plan.ate?.[mealKey] ?? '';

  useEffect(() => {
    if (generated && recipe) {
      const timer = setTimeout(() => setFlipped(true), flipDelay);
      return () => clearTimeout(timer);
    }
    setFlipped(false);
  }, [generated, recipe, flipDelay]);

  return (
    <div
      className="rounded-xl p-3 flex flex-col gap-1.5"
      style={{
        background: recipe ? 'rgba(244,165,106,0.1)' : 'rgba(255,255,255,0.6)',
        border: '1px solid rgba(232,196,160,0.3)',
        perspective: '400px',
      }}
    >
      <div className="text-[10px] font-mono text-[#8a6a50]/50">{label}</div>

      {plan.isPast ? (
        <input
          type="text"
          value={ateValue}
          onChange={(e) => onUpdateAte(plan.dayIndex, mealKey, e.target.value)}
          placeholder="入力"
          className="text-[11px] font-mono text-[#2d2016] bg-transparent outline-none placeholder:text-[#8a6a50]/30 w-full"
        />
      ) : flipped && recipe ? (
        <div className="flip-in text-[11px] font-serif text-[#2d2016] leading-tight">
          {recipe.name}
        </div>
      ) : loading ? (
        <div className="text-[10px] font-mono text-[#8a6a50]/30 animate-pulse">…</div>
      ) : (
        <div className="text-[10px] font-mono text-[#8a6a50]/30">未設定</div>
      )}
    </div>
  );
};

export const WeeklyPlan: React.FC<Props> = ({ plans, loading, generated, onGenerate, onUpdateAte }) => (
  <div className="flex flex-col gap-4 p-6 md:p-10">
    <div className="flex items-center justify-between mb-2">
      <div>
        <div className="text-[11px] text-[#8a6a50]/60 font-mono tracking-widest uppercase mb-1">Weekly Menu</div>
        <div className="font-serif text-[24px] text-[#2d2016]">今週の献立</div>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      {plans.map((plan, planIndex) => (
        <div
          key={plan.day}
          className="rounded-2xl p-4"
          style={{
            background: plan.isPast ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.75)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: plan.isToday
              ? '1px solid rgba(244,165,106,0.6)'
              : '1px solid rgba(232,196,160,0.4)',
            boxShadow: plan.isToday
              ? '0 2px 16px rgba(212,132,90,0.12)'
              : '0 2px 8px rgba(212,132,90,0.04)',
            opacity: plan.isPast ? 0.7 : 1,
          }}
        >
          {/* 曜日ヘッダー */}
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-serif text-[14px] text-white"
              style={{
                background: plan.isToday
                  ? 'linear-gradient(135deg, #f4a56a, #d4845a)'
                  : plan.isPast
                  ? '#c4a88a'
                  : 'linear-gradient(135deg, #f4c58a, #e8a06a)',
              }}
            >
              {plan.day}
            </div>
            <div className="text-[11px] font-mono text-[#8a6a50]/50 tracking-widest">
              {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][plan.dayIndex]}
            </div>
            {plan.isToday && (
              <div className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#f4a56a]/20 text-[#d4845a]">
                TODAY
              </div>
            )}
            {plan.isPast && (
              <div className="ml-auto text-[10px] font-mono text-[#8a6a50]/40">
                食べたものを入力
              </div>
            )}
          </div>

          {/* 朝昼晩 */}
          <div className="grid grid-cols-3 gap-2">
            {MEAL_KEYS.map((mealKey, j) => (
              <MealCell
                key={mealKey}
                label={MEAL_LABELS[j]}
                mealKey={mealKey}
                plan={plan}
                onUpdateAte={onUpdateAte}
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
);