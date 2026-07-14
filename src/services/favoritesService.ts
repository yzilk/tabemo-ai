import type { Recipe } from '../types';
import { api } from './api';

export async function listFavorites(): Promise<Recipe[]> {
  const res = await api.get<{ recipes: Recipe[] }>('/favorites');
  return res.recipes;
}

export async function saveFavorite(recipe: Recipe): Promise<Recipe> {
  try {
    const res = await api.post<{ recipe: Recipe }>('/favorites', { recipe });
    return res.recipe;
  } catch (e) {
    if (e instanceof Error && e.message.includes('API Error 403')) throw new Error('FAVORITES_LIMIT_EXCEEDED');
    throw e;
  }
}

export async function deleteFavorite(recipeId: string): Promise<void> {
  await api.delete(`/favorites/${encodeURIComponent(recipeId)}`);
}
