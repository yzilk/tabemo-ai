import React from 'react';
import type { Recipe } from '../../types';
import { Link } from 'react-router-dom';

const TERRA = '#C4622D';

interface Props {
  isOpen: boolean;
  savedRecipes: Recipe[];
  onClose: () => void;
  onSelectRecipe: (recipe: Recipe) => void;
  onUnsaveRecipe: (recipeId: string) => void;
  onModeChange: (mode: 'recipe' | 'weekly') => void;
}

export const Sidebar: React.FC<Props> = ({ isOpen, savedRecipes, onClose, onSelectRecipe, onUnsaveRecipe, onModeChange }) => (
  <>
    {isOpen && (
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
    )}

    <div className={`fixed top-0 left-0 z-50 h-full w-[300px] bg-[#FAFAF7] shadow-xl transition-transform duration-300 ease-in-out flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      style={{ borderRight: '1px solid rgba(196,98,45,0.15)' }}>

      <div className="flex items-center justify-between px-6 h-[60px]" style={{ borderBottom: '1px solid rgba(196,98,45,0.15)' }}>
        <div className="font-serif text-[18px]" style={{ color: TERRA }}>
          <span className="text-[#1A1A1A]">Tabemo </span>AI
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C8C7A] hover:bg-[#F3F3F0] transition-all">✕</button>
      </div>

      <nav className="flex flex-col gap-1 p-4" style={{ borderBottom: '1px solid rgba(196,98,45,0.15)' }}>
        {[
          { icon: '🍽️', label: 'レシピ生成', mode: 'recipe' as const },
          { icon: '📅', label: '週間献立', mode: 'weekly' as const },
        ].map(({ icon, label, mode }) => (
          <button
            key={label}
            onClick={() => { onModeChange(mode); onClose(); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] text-[#8C8C7A] hover:bg-[#F3F3F0] hover:text-[#1A1A1A] transition-all text-left"
          >
            <span>{icon}</span>{label}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-3">
          お気に入り ({savedRecipes.length}/7)
        </div>

        {savedRecipes.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-[32px] mb-2">♡</div>
            <p className="text-[11px] text-[#8C8C7A]">お気に入りはまだありません</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {savedRecipes.map((recipe) => (
              <li key={recipe.id} className="group flex items-center gap-2">
                <button
                  onClick={() => { onSelectRecipe(recipe); onClose(); }}
                  className="flex-1 text-left px-3 py-3 rounded-xl hover:bg-[#F3F3F0] transition-all"
                >
                  <div className="text-[14px] font-serif text-[#1A1A1A] mb-0.5">{recipe.name}</div>
                  <div className="text-[11px] text-[#8C8C7A]">
                    ⏱ {recipe.totalMinutes}分 🔥 {recipe.nutrition.calories}kcal
                  </div>
                </button>
                <button
                  onClick={() => onUnsaveRecipe(recipe.id)}
                  className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full flex items-center justify-center text-[#8C8C7A] hover:text-red-400 hover:bg-red-50 transition-all text-[14px]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {savedRecipes.length >= 7 && (
          <div className="mt-4 p-4 rounded-xl text-center" style={{ background: 'rgba(196,98,45,0.06)', border: '1px solid rgba(196,98,45,0.2)' }}>
            <div className="text-[11px] tracking-widest mb-1" style={{ color: TERRA }}>✦ PREMIUM</div>
            <p className="text-[11px] text-[#8C8C7A] mb-2">無制限に保存するには<br />プレミアムプランへ</p>
            <button className="w-full py-2 rounded-lg text-white text-[11px] tracking-wider" style={{ background: TERRA }}>
              アップグレード
            </button>
          </div>
        )}
      </div>

      <div className="p-4" style={{ borderTop: '1px solid rgba(196,98,45,0.15)' }}>
        <p className="text-[10px] text-[#8C8C7A] text-center mb-2">tabemo v0.1.0 by Bbitbear</p>
        <div className="flex justify-center gap-4 flex-wrap">
          <Link to="/privacy" className="text-[10px] text-[#8C8C7A] hover:text-[#C4622D] transition-colors">
            プライバシーポリシー
          </Link>
          <Link to="/specified-commercial" className="text-[10px] text-[#8C8C7A] hover:text-[#C4622D] transition-colors">
            特定商取引法
          </Link>
          <a href="mailto:yuzzzn@gmail.com" className="text-[10px] text-[#8C8C7A] hover:text-[#C4622D] transition-colors">
            お問い合わせ
          </a>
        </div>
      </div>
    </div>
  </>
);