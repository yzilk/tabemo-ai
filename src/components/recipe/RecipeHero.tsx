import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUtensils } from '@fortawesome/free-solid-svg-icons';
import type { Recipe, AdjustmentType } from '../../types';
import { DIFFICULTY_LABELS } from '../../data/mockRecipe';

const TERRA = '#C4622D';

interface Props {
  recipe: Recipe;
  loading: boolean;
  isSaved: boolean;
  onAdjust: (type: AdjustmentType) => void;
  onSave: () => void;
  onStartCooking: () => void;
}

const COST_MARKS = ['¥', '¥¥', '¥¥¥'];

const QUICK_ADJUSTMENTS: { type: AdjustmentType; label: string }[] = [
  { type: 'simpler',   label: '⚡ もっと簡単に' },
  { type: 'healthier', label: '🥗 もっとヘルシーに' },
  { type: 'heartier',  label: '🍖 がっつりに' },
  { type: 'faster',    label: '⏩ 時短バージョン' },
];

export const RecipeHero: React.FC<Props> = ({ recipe, loading, isSaved, onAdjust, onSave, onStartCooking }) => (
  <div className="flex flex-col gap-3">
    <div
      className="relative rounded-2xl p-8"
      style={{
        background: 'rgba(196,98,45,0.05)',
        border: '1px solid rgba(196,98,45,0.2)',
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="text-[11px] tracking-widest uppercase px-2.5 py-1 rounded-full"
              style={{
                background: 'white',
                border: '1px solid rgba(196,98,45,0.2)',
                color: TERRA,
              }}
            >
              AIレシピ
            </span>
            <span className="text-[11px] text-[#8C8C7A]">{DIFFICULTY_LABELS[recipe.difficulty]}</span>
          </div>
          <h2 className="font-serif text-[36px] leading-tight text-[#1A1A1A] mb-2">{recipe.name}</h2>
          <p className="text-[14px] text-[#8C8C7A] leading-relaxed mb-5">{recipe.description}</p>

          <div className="flex gap-3 flex-wrap">
            {[
              { icon: '⏱', label: '調理時間', value: `${recipe.totalMinutes}分` },
              { icon: '👥', label: '人数', value: `${recipe.servings}人前` },
              { icon: '🔥', label: 'カロリー', value: `${recipe.nutrition.calories} kcal` },
              { icon: '💰', label: 'コスト', value: COST_MARKS[recipe.costLevel - 1] },
            ].map(({ icon, label, value }) => (
              <div
                key={label}
                className="rounded-xl px-3 py-2"
                style={{ background: 'white', border: '1px solid rgba(196,98,45,0.15)' }}
              >
                <div className="text-[10px] text-[#8C8C7A] mb-0.5">{icon} {label}</div>
                <div className="text-[14px] font-serif text-[#1A1A1A]">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 flex-shrink-0">
          <button
            onClick={onStartCooking}
            title="料理モードで開く"
            className="w-10 h-10 rounded-full flex items-center justify-center text-white transition-all hover:opacity-90"
            style={{ background: TERRA }}
          >
            <FontAwesomeIcon icon={faUtensils} className="text-[14px]" />
          </button>

          <button
            onClick={onSave}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[20px] transition-all"
            style={isSaved ? {
              background: 'rgba(196,98,45,0.1)',
              border: `1px solid ${TERRA}`,
              color: TERRA,
            } : {
              background: 'white',
              border: '1px solid rgba(196,98,45,0.2)',
              color: '#8C8C7A',
            }}
          >
            {isSaved ? '♥' : '♡'}
          </button>
        </div>
      </div>
    </div>

    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[11px] text-[#8C8C7A] tracking-widest whitespace-nowrap">ワンクリック調整</span>
      <div className="flex gap-2 flex-wrap">
        {QUICK_ADJUSTMENTS.map(({ type, label }) => (
          <button
            key={type}
            onClick={() => onAdjust(type)}
            disabled={loading}
            className="px-3.5 py-1.5 rounded-full text-[12px] transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F3F3F0]"
            style={{ border: '1px solid rgba(140,140,122,0.3)', color: '#8C8C7A' }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  </div>
);