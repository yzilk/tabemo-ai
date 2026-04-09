import type { Recipe, RecipeInput, AdjustmentType, RecipeStep } from '../types';
import { MOCK_RECIPE, STEP_ADJUST_MOCK } from '../data/mockRecipe';
import { api } from './api';
import { setSessionKey, getSessionKey } from './sessionStore';

const USE_MOCK = false; // Gemini実装後に false に切り替える
const MOCK_DELAY = 1800;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Generate ─────────────────────────────────
export async function generateRecipe(input: RecipeInput): Promise<Recipe> {
  if (USE_MOCK) {
    await sleep(MOCK_DELAY);
    return { ...MOCK_RECIPE, id: `recipe-${Date.now()}`, createdAt: new Date() };
  }

  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/recipe/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input }),
  });

  if (res.status === 429) {
    throw new Error('LIMIT_EXCEEDED');
  }

  if (!res.ok) throw new Error(`API Error ${res.status}`);
  const data = await res.json();
  if (data.sessionKey) setSessionKey(data.sessionKey);
  return data;
}
// ── Adjust（ワンクリック） ────────────────────
export async function adjustRecipe(recipe: Recipe, type: AdjustmentType): Promise<Recipe> {
  if (USE_MOCK) {
    await sleep(MOCK_DELAY);
    return { ...MOCK_RECIPE, id: `recipe-${Date.now()}`, createdAt: new Date() };
  }
  return api.post<Recipe>('/recipe/adjust', { recipe, type, sessionKey: getSessionKey() });
}

// ── Adjust by ingredients（食材変更） ─────────
// Geminiプロンプト方針:
// 「食材リストが変更されました。手順と栄養情報を最小限の変更で更新してください。レシピの全体的なコンセプトは維持してください。」
export async function adjustRecipeByIngredients(recipe: Recipe): Promise<Recipe> {
  if (USE_MOCK) {
    await sleep(MOCK_DELAY);
    return {
      ...recipe,
      id: `recipe-${Date.now()}`,
      createdAt: new Date(),
      aiComment: '食材の変更を反映してレシピを微調整しました。手順はほぼそのままで、食材に合わせた細かい調整を加えています。',
    };
  }
  return api.post<Recipe>('/recipe/adjust-ingredients', { recipe, sessionKey: getSessionKey() });
}

// ── Step adjust ──────────────────────────────
export async function adjustStep(step: RecipeStep, type: 'detail' | 'simple'): Promise<string> {
  if (USE_MOCK) {
    await sleep(1000);
    return type === 'detail' ? STEP_ADJUST_MOCK.moreDetail : STEP_ADJUST_MOCK.simpler;
  }
  const res = await api.post<{ content: string }>('/recipe/adjust-step', { step, type, sessionKey: getSessionKey() });
  return res.content;
}

// ── Ingredient alternatives ──────────────────
export async function suggestIngredientAlternatives(ingredientName: string): Promise<string[]> {
  if (USE_MOCK) {
    await sleep(800);
    const mockSuggestions: Record<string, string[]> = {
      '鶏もも肉': ['鶏むね肉', '豚こま肉', '豆腐'],
      'トマト（中）': ['トマト缶', 'ミニトマト', 'パプリカ'],
      'にんにく': ['にんにくチューブ', '玉ねぎ', 'しょうが'],
      'バジル': ['パセリ', '大葉', 'オレガノ'],
      'オリーブオイル': ['サラダ油', 'ごま油', 'バター'],
    };
    return mockSuggestions[ingredientName] ?? ['代替食材A', '代替食材B', '代替食材C'];
  }
  const res = await api.post<{ suggestions: string[] }>('/recipe/suggest-ingredients', { ingredientName, sessionKey: getSessionKey() });
  return res.suggestions;
}

// ── Weekly Generate ──────────────────────────
export async function weeklyGenerateRecipes(
  atePlans: { day: string; dayIndex: number; ate?: { breakfast?: string; lunch?: string; dinner?: string } }[],
  preferences: string[]
): Promise<{ plans: { dayIndex: number; breakfast: { id: string; name: string }; lunch: { id: string; name: string }; dinner: { id: string; name: string } }[] }> {
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/recipe/weekly-generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ atePlans, preferences }),
  });

  if (!res.ok) throw new Error(`API Error ${res.status}`);
  const data = await res.json();
  if (data.sessionKey) setSessionKey(data.sessionKey);
  return data;
}