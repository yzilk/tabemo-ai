import React, { useEffect, useState } from 'react';
import type { Recipe, AdjustmentType, StepAdjustment } from '../../types';
import { ResultPanel } from '../recipe/ResultPanel';
import { generateRecipe } from '../../services/recipeService';

const TERRA = '#C4622D';

interface Props {
  dishName: string;
  onClose: () => void;
}

export const WeeklyRecipeModal: React.FC<Props> = ({ dishName, onClose }) => {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    generateRecipe({
      query: dishName,
    servings: 2,
    maxMinutes: 60,
    dietStyles: [],
    calorieRange: 'unlimited',
    skillLevel: 'beginner', 
    excludeIngredients: [],
    }).then((r) => {
      setRecipe(r);
      setLoading(false);
    }).catch((e) => {
      setError(String(e));
      setLoading(false);
    });
  }, [dishName]);

  return (
    <>
      <div
        className="fixed inset-0 z-50"
        style={{ background: 'rgba(0,0,0,0.6)' }}
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center pointer-events-none">
        <div
          className="w-full md:max-w-[800px] bg-[#FAFAF7] rounded-t-2xl md:rounded-2xl pointer-events-auto overflow-y-auto"
          style={{
            maxHeight: '90vh',
            border: '1px solid rgba(196,98,45,0.2)',
          }}
        >
          {/* ヘッダー */}
          <div
            className="sticky top-0 flex items-center justify-between px-6 py-4 bg-[#FAFAF7]/95 backdrop-blur-sm z-10"
            style={{ borderBottom: '1px solid rgba(196,98,45,0.15)' }}
          >
            <div className="font-serif text-[18px] text-[#1A1A1A]">{dishName}</div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-[#F3F3F0] transition-all"
            >
              ✕
            </button>
          </div>

          {/* コンテンツ */}
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
              <div className="text-[36px] animate-pulse" style={{ color: TERRA }}>✦</div>
              <div className="font-serif text-[18px] text-[#1A1A1A]">レシピを生成中…</div>
              <p className="text-[13px] text-[#8C8C7A]">{dishName}のレシピを考えています</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
              <div className="text-red-400 text-[36px]">⚠</div>
              <div className="font-serif text-[18px] text-[#1A1A1A]">生成に失敗しました</div>
              <p className="text-[13px] text-[#8C8C7A]">{error}</p>
            </div>
          )}

          {recipe && !loading && (
            <ResultPanel
              recipe={recipe}
              loading={false}
              savedIds={[]}
              stepAdjustments={{}}
              ingredientSuggestions={{}}
              ingredientEdited={false}
              onAdjust={() => {}}
              onSave={() => {}}
              onAdjustStep={() => {}}
              onDeleteIngredient={() => {}}
              onSuggestIngredient={() => {}}
              onReplaceIngredient={() => {}}
              onApplyIngredients={() => {}}
            />
          )}
        </div>
      </div>
    </>
  );
};