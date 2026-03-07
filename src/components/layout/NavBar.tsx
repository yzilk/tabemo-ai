import React from 'react';

export type AppMode = 'recipe' | 'weekly';

interface Props {
  mode: AppMode;
  onChange: (mode: AppMode) => void;
}

export const NavBar: React.FC<Props> = ({ mode, onChange }) => (
  <div className="flex justify-center py-3 px-6 sticky top-[60px] z-20 pointer-events-none">
    <div
      className="flex gap-1 p-1 rounded-full pointer-events-auto"
      style={{
        background: 'rgba(253,248,243,0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(232,196,160,0.4)',
        boxShadow: '0 4px 24px rgba(212,132,90,0.12)',
      }}
    >
      {[
        { key: 'recipe', icon: '🍽️', label: 'レシピ作成' },
        { key: 'weekly', icon: '📅', label: '週間献立' },
      ].map(({ key, icon, label }) => (
        <button
          key={key}
          onClick={() => onChange(key as AppMode)}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full transition-all duration-200 font-mono text-[13px]"
          style={mode === key ? {
            background: 'linear-gradient(135deg, #f4a56a, #d4845a)',
            color: 'white',
            boxShadow: '0 2px 12px rgba(212,132,90,0.3)',
          } : {
            color: '#8a6a50',
          }}
        >
          <span>{icon}</span>
          {label}
        </button>
      ))}
    </div>
  </div>
);