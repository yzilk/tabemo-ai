import React from 'react';
import type { Ingredient, NutritionInfo } from '../../types';

const TERRA = '#C4622D';

interface IngredientsProps {
  ingredients: Ingredient[];
  suggestions: Record<string, string[]>;
  ingredientEdited: boolean;
  onDelete: (id: string) => void;
  onSuggest: (id: string, name: string) => void;
  onReplace: (id: string, newName: string, newAmount: string) => void;
  onApplyIngredients: () => void;
}

export const IngredientsCard: React.FC<IngredientsProps> = ({
  ingredients, suggestions, ingredientEdited,
  onDelete, onSuggest, onReplace, onApplyIngredients,
}) => (
  <div className="bg-white rounded-2xl p-5" style={{ border: '1px solid rgba(196,98,45,0.15)' }}>
    <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-1">食材リスト</div>
    <p className="text-[11px] text-[#8C8C7A] leading-relaxed mb-4">
      ない食材は × で削除、食材名タップで代替提案ができます
    </p>
    <ul className="flex flex-col gap-2">
      {ingredients.map((ing) => (
        <li key={ing.id} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[14px]">
            <button
              onClick={() => onSuggest(ing.id, ing.name)}
              className="min-w-[100px] text-left text-[#1A1A1A] transition-colors hover:opacity-70"
              style={{ color: '#1A1A1A' }}
              onMouseEnter={e => (e.currentTarget.style.color = TERRA)}
              onMouseLeave={e => (e.currentTarget.style.color = '#1A1A1A')}
            >
              {ing.name}
              {ing.optional && (
                <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full text-[#8C8C7A]" style={{ background: '#F3F3F0' }}>任意</span>
              )}
            </button>
            <div className="flex-1 h-[4px] rounded overflow-hidden" style={{ background: '#F3F3F0' }}>
              <div
                className="h-full rounded transition-all duration-700"
                style={{ width: `${ing.ratio * 100}%`, background: TERRA }}
              />
            </div>
            <span className="font-mono text-[13px] min-w-[52px] text-right" style={{ color: TERRA }}>{ing.amount}</span>
            <button
              onClick={() => onDelete(ing.id)}
              className="text-[#8C8C7A] hover:text-red-400 transition-colors text-[16px] ml-1 leading-none"
            >
              ×
            </button>
          </div>

          {suggestions[ing.id] && (
            <div className="flex flex-wrap gap-1.5 pl-2 animate-fade-up">
              <span className="text-[10px] text-[#8C8C7A] self-center">代替：</span>
              {suggestions[ing.id].map((alt) => (
                <button
                  key={alt}
                  onClick={() => onReplace(ing.id, alt, ing.amount)}
                  className="text-[11px] px-2.5 py-1 rounded-full transition-all hover:opacity-80"
                  style={{
                    background: 'rgba(196,98,45,0.08)',
                    border: '1px solid rgba(196,98,45,0.25)',
                    color: TERRA,
                  }}
                >
                  {alt}
                </button>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>

    {ingredientEdited && (
      <div className="mt-5 pt-4 animate-fade-up" style={{ borderTop: '1px solid rgba(196,98,45,0.15)' }}>
        <p className="text-[11px] text-[#8C8C7A] mb-3">
          食材の変更を反映してレシピを更新します
        </p>
        <button
          onClick={onApplyIngredients}
          className="w-full py-3 rounded-xl text-white font-serif text-[15px] tracking-wider hover:opacity-90 transition-all"
          style={{ background: TERRA }}
        >
          ✦ この食材でレシピを更新する
        </button>
      </div>
    )}
  </div>
);

interface NutritionProps { nutrition: NutritionInfo }

export const NutritionCard: React.FC<NutritionProps> = ({ nutrition }) => {
  const rows = [
    { label: 'カロリー',   value: nutrition.calories, unit: 'kcal', max: nutrition.calorieMax ?? 800, color: TERRA },
    { label: 'たんぱく質', value: nutrition.protein,  unit: 'g',    max: nutrition.proteinMax ?? 50,  color: '#7ec98e' },
    { label: '炭水化物',   value: nutrition.carbs,    unit: 'g',    max: nutrition.carbsMax ?? 60,    color: '#7ab0e8' },
    { label: '脂質',       value: nutrition.fat,      unit: 'g',    max: nutrition.fatMax ?? 50,      color: '#e07070' },
  ];

  return (
    <div className="bg-white rounded-2xl p-5 col-span-2" style={{ border: '1px solid rgba(196,98,45,0.15)' }}>
      <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-5">栄養バランス（1人前）</div>
      <div className="flex flex-col gap-4">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-4">
            <div className="w-20 text-[13px] text-[#8C8C7A]">{row.label}</div>
            <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: '#F3F3F0' }}>
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((row.value / row.max) * 100, 100)}%`, background: row.color }}
              />
            </div>
            <div className="text-[15px] font-serif text-[#1A1A1A] min-w-[72px] text-right">
              {row.value}<small className="text-[11px] text-[#8C8C7A] ml-0.5">{row.unit}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};