import { useReducer, useCallback, useEffect } from 'react';
import type { RecipeState, RecipeInput, AdjustmentType, Recipe  } from '../types';
import { generateRecipe, adjustRecipe, adjustStep, suggestIngredientAlternatives, adjustRecipeByIngredients } from '../services/recipeService';
import { listFavorites, saveFavorite, deleteFavorite } from '../services/favoritesService';

// PremiumModal の無料プラン表示（7件）と一致させる。実際の上限判定はサーバー側で行う
const FREE_FAVORITES_LIMIT = 7;

const DEFAULT_INPUT: RecipeInput = {
  query: '',
  dietStyles: [],
  servings: 1,
  maxMinutes: 30,
  calorieRange: 'under600',
  skillLevel: 'beginner',
  excludeIngredients: [],
};

const STORAGE_KEY = 'tabemo-saved-recipes';

function loadSavedRecipes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const initialState: RecipeState = {
  input: DEFAULT_INPUT,
  recipe: null,
  status: 'idle',
  error: null,
  stepAdjustments: {},
  savedRecipes: loadSavedRecipes(),
  ingredientSuggestions: {},
  ingredientEdited: false,
};

type Action =
  | { type: 'SET_INPUT'; payload: Partial<RecipeInput> }
  | { type: 'GENERATE_START' }
  | { type: 'GENERATE_SUCCESS'; payload: RecipeState['recipe'] }
  | { type: 'GENERATE_ERROR'; payload: string }
  | { type: 'STEP_ADJUST_START'; stepId: string; adjustType: 'detail' | 'simple' }
  | { type: 'STEP_ADJUST_SUCCESS'; stepId: string; adjustType: 'detail' | 'simple'; content: string }
  | { type: 'STEP_ADJUST_CLEAR'; stepId: string }
  | { type: 'INGREDIENT_DELETE'; ingredientId: string }
  | { type: 'INGREDIENT_REPLACE'; ingredientId: string; newName: string; newAmount: string }
  | { type: 'INGREDIENT_SUGGEST_SUCCESS'; ingredientId: string; suggestions: string[] }
  | { type: 'INGREDIENT_SUGGEST_CLEAR'; ingredientId: string }
  | { type: 'INGREDIENT_EDITED_RESET' }
  | { type: 'SAVE_RECIPE' }
  | { type: 'UNSAVE_RECIPE'; recipeId: string }
  | { type: 'LOAD_FAVORITES'; payload: Recipe[] }
  | { type: 'RESET' }
  | { type: 'LOAD_RECIPE'; payload: Recipe };

function reducer(state: RecipeState, action: Action): RecipeState {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, input: { ...state.input, ...action.payload } };
    case 'GENERATE_START':
      return { ...state, status: 'loading', error: null, stepAdjustments: {}, ingredientSuggestions: {}, ingredientEdited: false };
    case 'GENERATE_SUCCESS':
      return { ...state, status: 'success', recipe: action.payload };
    case 'GENERATE_ERROR':
      return { ...state, status: 'error', error: action.payload };

    case 'STEP_ADJUST_START':
      return {
        ...state,
        stepAdjustments: {
          ...state.stepAdjustments,
          [action.stepId]: { stepId: action.stepId, type: action.adjustType, content: '', loading: true },
        },
      };
    case 'STEP_ADJUST_SUCCESS':
      return {
        ...state,
        stepAdjustments: {
          ...state.stepAdjustments,
          [action.stepId]: { stepId: action.stepId, type: action.adjustType, content: action.content, loading: false },
        },
      };
    case 'STEP_ADJUST_CLEAR': {
      const next = { ...state.stepAdjustments };
      delete next[action.stepId];
      return { ...state, stepAdjustments: next };
    }

    case 'INGREDIENT_DELETE':
      if (!state.recipe) return state;
      return {
        ...state,
        ingredientEdited: true,
        recipe: {
          ...state.recipe,
          ingredients: state.recipe.ingredients.filter((i) => i.id !== action.ingredientId),
        },
      };

    case 'INGREDIENT_REPLACE':
      if (!state.recipe) return state;
      return {
        ...state,
        ingredientEdited: true,
        recipe: {
          ...state.recipe,
          ingredients: state.recipe.ingredients.map((i) =>
            i.id === action.ingredientId
              ? { ...i, name: action.newName, amount: action.newAmount }
              : i
          ),
        },
        ingredientSuggestions: (() => {
          const next = { ...state.ingredientSuggestions };
          delete next[action.ingredientId];
          return next;
        })(),
      };

    case 'INGREDIENT_SUGGEST_SUCCESS':
      return {
        ...state,
        ingredientSuggestions: {
          ...state.ingredientSuggestions,
          [action.ingredientId]: action.suggestions,
        },
      };

    case 'INGREDIENT_SUGGEST_CLEAR': {
      const next = { ...state.ingredientSuggestions };
      delete next[action.ingredientId];
      return { ...state, ingredientSuggestions: next };
    }

    case 'INGREDIENT_EDITED_RESET':
      return { ...state, ingredientEdited: false };

    case 'SAVE_RECIPE':
      if (!state.recipe) return state;
      return {
        ...state,
        savedRecipes: [state.recipe, ...state.savedRecipes.filter((r) => r.id !== state.recipe!.id)],
      };

    case 'UNSAVE_RECIPE':
      return {
        ...state,
        savedRecipes: state.savedRecipes.filter((r) => r.id !== action.recipeId),
      };

    case 'LOAD_FAVORITES':
      return { ...state, savedRecipes: action.payload };

    case 'RESET':
      return { ...initialState };

    case 'LOAD_RECIPE':
      return { ...state, status: 'success', recipe: action.payload, stepAdjustments: {}, ingredientSuggestions: {}, ingredientEdited: false };

    default:
      return state;
  }
}

export function useRecipe(isLoggedIn: boolean) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // 未ログイン時のみlocalStorageに保存（ログイン時はサーバーが正）
  useEffect(() => {
    if (isLoggedIn) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.savedRecipes));
    } catch (e) {
      console.error('localStorage save error:', e);
    }
  }, [state.savedRecipes, isLoggedIn]);

  // ログイン状態が変わるたびにお気に入りを読み直す（ログイン→サーバー、ログアウト→localStorage）
  useEffect(() => {
    if (isLoggedIn) {
      listFavorites()
        .then((recipes) => dispatch({ type: 'LOAD_FAVORITES', payload: recipes }))
        .catch((e) => console.error('お気に入りの取得に失敗しました:', e));
    } else {
      dispatch({ type: 'LOAD_FAVORITES', payload: loadSavedRecipes() });
    }
  }, [isLoggedIn]);

  const setInput = useCallback((payload: Partial<RecipeInput>) => {
    dispatch({ type: 'SET_INPUT', payload });
  }, []);

  const generate = useCallback(async () => {
    dispatch({ type: 'GENERATE_START' });
    try {
      const recipe = await generateRecipe(state.input);
      dispatch({ type: 'GENERATE_SUCCESS', payload: recipe });
    } catch (e) {
      dispatch({ type: 'GENERATE_ERROR', payload: String(e) });
    }
  }, [state.input]);

  const adjust = useCallback(async (type: AdjustmentType) => {
    if (!state.recipe) return;
    dispatch({ type: 'GENERATE_START' });
    try {
      const recipe = await adjustRecipe(state.recipe, type);
      dispatch({ type: 'GENERATE_SUCCESS', payload: recipe });
    } catch (e) {
      dispatch({ type: 'GENERATE_ERROR', payload: String(e) });
    }
  }, [state.recipe]);

  const adjustByIngredients = useCallback(async () => {
    if (!state.recipe) return;
    dispatch({ type: 'GENERATE_START' });
    try {
      const recipe = await adjustRecipeByIngredients(state.recipe);
      dispatch({ type: 'GENERATE_SUCCESS', payload: recipe });
    } catch (e) {
      dispatch({ type: 'GENERATE_ERROR', payload: String(e) });
    }
  }, [state.recipe]);

  const adjustStepAction = useCallback(async (stepId: string, adjustType: 'detail' | 'simple') => {
    const step = state.recipe?.steps.find((s) => s.id === stepId);
    if (!step) return;
    const existing = state.stepAdjustments[stepId];
    if (existing && existing.type === adjustType && !existing.loading) {
      dispatch({ type: 'STEP_ADJUST_CLEAR', stepId });
      return;
    }
    dispatch({ type: 'STEP_ADJUST_START', stepId, adjustType });
    try {
      const content = await adjustStep(step, adjustType);
      dispatch({ type: 'STEP_ADJUST_SUCCESS', stepId, adjustType, content });
    } catch (e) {
      dispatch({ type: 'STEP_ADJUST_CLEAR', stepId });
    }
  }, [state.recipe, state.stepAdjustments]);

  const deleteIngredient = useCallback((ingredientId: string) => {
    dispatch({ type: 'INGREDIENT_DELETE', ingredientId });
  }, []);

  const replaceIngredient = useCallback((ingredientId: string, newName: string, newAmount: string) => {
    dispatch({ type: 'INGREDIENT_REPLACE', ingredientId, newName, newAmount });
  }, []);

  const suggestAlternatives = useCallback(async (ingredientId: string, ingredientName: string) => {
    const existing = state.ingredientSuggestions[ingredientId];
    if (existing) {
      dispatch({ type: 'INGREDIENT_SUGGEST_CLEAR', ingredientId });
      return;
    }
    try {
      const suggestions = await suggestIngredientAlternatives(ingredientName);
      dispatch({ type: 'INGREDIENT_SUGGEST_SUCCESS', ingredientId, suggestions });
    } catch (e) {
      console.error(e);
    }
  }, [state.ingredientSuggestions]);

  const saveRecipe = useCallback(async () => {
    if (!state.recipe) return;
    if (isLoggedIn) {
      try {
        await saveFavorite(state.recipe);
      } catch (e) {
        if (e instanceof Error && e.message === 'FAVORITES_LIMIT_EXCEEDED') {
          window.alert(`お気に入りは${FREE_FAVORITES_LIMIT}件までです。プレミアムプランで無制限に保存できます。`);
        } else {
          console.error(e);
          window.alert('お気に入りの保存に失敗しました。時間をおいて再度お試しください。');
        }
        return;
      }
    }
    dispatch({ type: 'SAVE_RECIPE' });
  }, [state.recipe, isLoggedIn]);

  const unsaveRecipe = useCallback(async (recipeId: string) => {
    if (isLoggedIn) {
      try {
        await deleteFavorite(recipeId);
      } catch (e) {
        console.error(e);
        return;
      }
    }
    dispatch({ type: 'UNSAVE_RECIPE', recipeId });
  }, [isLoggedIn]);

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);
  const loadRecipe = useCallback((recipe: Recipe) => {
    dispatch({ type: 'LOAD_RECIPE', payload: recipe });
  }, []);
  return {
    state, setInput, generate, adjust, adjustByIngredients, adjustStepAction,
    deleteIngredient, replaceIngredient, suggestAlternatives,
    saveRecipe, unsaveRecipe, loadRecipe, reset,
  };
}