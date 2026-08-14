import { useState } from 'react';
import type { Recipe } from '../types';
import { weeklyGenerateRecipes } from '../services/recipeService';

export interface DayPlan {
  day: string;
  dayIndex: number;
  isPast: boolean;
  isToday: boolean;
  isGenerated: boolean;
  ate?: { breakfast?: string; lunch?: string; dinner?: string };
  breakfast?: Recipe;
  lunch?: Recipe;
  dinner?: Recipe;
}

const DAYS = ['月', '火', '水', '木', '金', '土', '日'];

// 生成前: 過去7日間（食べたもの入力用）
function buildPastPlans(): DayPlan[] {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - i));
    const jsD = date.getDay();
    const dayIndex = jsD === 0 ? 6 : jsD - 1;
    return {
      day: DAYS[dayIndex],
      dayIndex,
      isPast: i < 6,
      isToday: i === 6,
      isGenerated: false,
    };
  });
}

// 生成後: 今日から7日間（献立結果用）
function buildFuturePlans(): DayPlan[] {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const jsD = date.getDay();
    const dayIndex = jsD === 0 ? 6 : jsD - 1;
    return {
      day: DAYS[dayIndex],
      dayIndex,
      isPast: false,
      isToday: i === 0,
      isGenerated: true,
    };
  });
}

export function useWeeklyPlan() {
  const [pastPlans, setPastPlans] = useState<DayPlan[]>(buildPastPlans());
  const [futurePlans, setFuturePlans] = useState<DayPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateAte = (dayIndex: number, meal: 'breakfast' | 'lunch' | 'dinner', value: string) => {
    setPastPlans((prev) =>
      prev.map((p) =>
        p.dayIndex === dayIndex ? { ...p, ate: { ...p.ate, [meal]: value } } : p
      )
    );
  };

 const generate = async (preferences: string[] = []) => {
  setLoading(true);
  setError(null);
  try {
    const result = await weeklyGenerateRecipes(pastPlans, preferences);
    const newPlans = buildFuturePlans().map((p, i) => {
      const plan = result.plans.find(r => r.dayIndex === i);
      // APIは { id, name } のみを返す簡易形式のため、詳細はSheet表示時に別途取得する前提でRecipeとして扱う
      return {
        ...p,
        isGenerated: true,
        breakfast: plan?.breakfast ? { ...plan.breakfast } as unknown as Recipe : undefined,
        lunch: plan?.lunch ? { ...plan.lunch } as unknown as Recipe : undefined,
        dinner: plan?.dinner ? { ...plan.dinner } as unknown as Recipe : undefined,
      };
    });
    setFuturePlans(newPlans);
    setGenerated(true);
  } catch (e) {
    setError(String(e));
  } finally {
    setLoading(false);
  }
};

  const reset = () => {
    setGenerated(false);
    setFuturePlans([]);
  };

  return {
    plans: generated ? futurePlans : pastPlans,
    loading,
    error,
    generated,
    generate,
    updateAte,
    reset,
  };
}