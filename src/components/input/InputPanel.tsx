import React, { useState } from 'react';
import type { RecipeInput, DietStyle, CalorieRange } from '../../types';
import { DIET_STYLE_LABELS, CALORIE_LABELS } from '../../data/mockRecipe';

interface Props {
  input: RecipeInput;
  loading: boolean;
  isLoggedIn: boolean;
  onInputChange: (patch: Partial<RecipeInput>) => void;
  onGenerate: () => void;
  onAuthOpen: () => void;
}

const DIET_STYLES: DietStyle[] = ['japanese', 'western', 'chinese', 'healthy', 'hearty', 'diet'];
const CALORIE_RANGES: CalorieRange[] = ['under400', 'under600', 'under800', 'unlimited'];

const TERRA = '#C4622D';
const TERRA_LIGHT = 'rgba(196,98,45,0.1)';
const TERRA_BORDER = 'rgba(196,98,45,0.5)';

export const InputPanel: React.FC<Props> = ({ input, loading, isLoggedIn, onInputChange, onGenerate, onAuthOpen }) => {
  const [optionsOpen, setOptionsOpen] = useState(false);

  const toggleDietStyle = (style: DietStyle) => {
    const next = input.dietStyles.includes(style)
      ? input.dietStyles.filter((s) => s !== style)
      : [...input.dietStyles, style];
    onInputChange({ dietStyles: next });
  };

  const stepServings = (delta: number) => {
    const next = Math.round((input.servings + delta) * 2) / 2;
    if (next < 0.5 || next > 6) return;
    onInputChange({ servings: next });
  };

  const stepMinutes = (delta: number) => {
    const next = input.maxMinutes + delta;
    if (next < 20 || next > 90) return;
    onInputChange({ maxMinutes: next });
  };

  return (
    <aside className="flex flex-col gap-6 p-6 pb-24 bg-[#FAFAF7] md:h-[calc(100vh-60px)] md:sticky md:top-[60px] md:overflow-y-auto">
      {/* 見出し */}
      <div className="pt-2">
        <h1 className="font-serif text-[30px] leading-snug text-[#1A1A1A]">
          今日は何を<br />
          <em style={{ color: TERRA }} className="not-italic">食べる？</em>
        </h1>
        <p className="text-[12px] text-[#8C8C7A] leading-relaxed mt-3">
          食材・気分・料理名をなんでも入力。<br />AIがレシピを生成します。
        </p>
      </div>

      {/* テキスト入力 */}
      <textarea
        className="bg-[#F3F3F0] rounded-xl text-[#1A1A1A] text-[14px] p-4 resize-none outline-none leading-relaxed placeholder:text-[#8C8C7A]/60 transition-colors"
        style={{ border: 'none' }}
        placeholder="例：鶏もも肉とトマトが余ってる。サクッと作れる夕食を"
        value={input.query}
        onChange={(e) => onInputChange({ query: e.target.value })}
        rows={3}
      />

      {/* 人数 / 時間 ステッパー */}
      <div className="flex gap-4">
        {/* 人数 */}
        <div className="flex-1 flex flex-col gap-2">
          <span className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">人数</span>
          <div className="flex items-center justify-between bg-[#F3F3F0] rounded-xl px-3 py-2.5">
            <button
              onClick={() => stepServings(-0.5)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-white transition-all text-[18px] leading-none"
            >−</button>
            <span className="font-serif text-[16px] text-[#1A1A1A]">{input.servings}<span className="text-[11px] text-[#8C8C7A] ml-1">人</span></span>
            <button
              onClick={() => stepServings(0.5)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-white transition-all text-[18px] leading-none"
            >＋</button>
          </div>
        </div>

        {/* 時間 */}
        <div className="flex-1 flex flex-col gap-2">
          <span className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">調理時間</span>
          <div className="flex items-center justify-between bg-[#F3F3F0] rounded-xl px-3 py-2.5">
            <button
              onClick={() => stepMinutes(-5)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-white transition-all text-[18px] leading-none"
            >−</button>
            <span className="font-serif text-[16px] text-[#1A1A1A]">{input.maxMinutes}<span className="text-[11px] text-[#8C8C7A] ml-1">分</span></span>
            <button
              onClick={() => stepMinutes(5)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-white transition-all text-[18px] leading-none"
            >＋</button>
          </div>
        </div>
      </div>

      {/* オプション折りたたみ */}
      <div className="flex flex-col gap-3">
        <button
          onClick={() => setOptionsOpen(!optionsOpen)}
          className="flex items-center justify-between text-[12px] text-[#8C8C7A] hover:text-[#1A1A1A] transition-colors"
        >
          <span className="tracking-widest uppercase">こだわり条件</span>
          <span className="text-[16px]">{optionsOpen ? '−' : '＋'}</span>
        </button>

        {optionsOpen && (
          <div className="flex flex-col gap-4">
            {/* 食事スタイル */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">食事スタイル</span>
              <div className="flex flex-wrap gap-2">
                {DIET_STYLES.map((style) => (
                  <button
                    key={style}
                    onClick={() => toggleDietStyle(style)}
                    className="px-3 py-1.5 rounded-full text-[12px] transition-all"
                    style={input.dietStyles.includes(style) ? {
                      background: TERRA_LIGHT,
                      border: `1px solid ${TERRA_BORDER}`,
                      color: TERRA,
                    } : {
                      background: 'transparent',
                      border: '1px solid rgba(140,140,122,0.3)',
                      color: '#8C8C7A',
                    }}
                  >
                    {DIET_STYLE_LABELS[style]}
                  </button>
                ))}
              </div>
            </div>

            {/* カロリー */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">カロリー目安</span>
              <div className="flex flex-wrap gap-2">
                {CALORIE_RANGES.map((cal) => (
                  <button
                    key={cal}
                    onClick={() => onInputChange({ calorieRange: cal })}
                    className="px-3 py-1.5 rounded-full text-[12px] transition-all"
                    style={input.calorieRange === cal ? {
                      background: TERRA_LIGHT,
                      border: `1px solid ${TERRA_BORDER}`,
                      color: TERRA,
                    } : {
                      background: 'transparent',
                      border: '1px solid rgba(140,140,122,0.3)',
                      color: '#8C8C7A',
                    }}
                  >
                    {CALORIE_LABELS[cal]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ログイン訴求 */}
      {!isLoggedIn && (
        <div
          className="p-4 rounded-xl text-center"
          style={{ background: 'rgba(196,98,45,0.05)', border: '1px solid rgba(196,98,45,0.2)' }}
        >
          <p className="text-[12px] text-[#8C8C7A] mb-3">レシピ生成はログインが必要です</p>
          <button
            onClick={onAuthOpen}
            className="px-6 py-2 rounded-xl text-white text-[13px] font-serif hover:opacity-90 transition-all"
            style={{ background: TERRA }}
          >
            ログイン / アカウント作成
          </button>
        </div>
      )}

      {/* 生成ボタン */}
      <button
        onClick={isLoggedIn ? onGenerate : onAuthOpen}
        disabled={loading}
        className="mt-auto py-4 rounded-xl text-white font-serif text-[17px] tracking-wider transition-all hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ background: TERRA }}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            生成中…
          </span>
        ) : isLoggedIn ? '✦ レシピを生成する' : '🔒 ログインして生成する'}
      </button>
    </aside>
  );
};