import React from 'react';

export type AppMode = 'recipe' | 'weekly';

const TERRA = '#C4622D';

interface Props {
  mode: AppMode;
  onChange: (mode: AppMode) => void;
}

export const NavBar: React.FC<Props> = ({ mode, onChange }) => (
  <div className="flex justify-center py-3 px-6 sticky top-[60px] z-20 pointer-events-none">
    <div
      className="flex gap-1 p-1 rounded-full pointer-events-auto"
      style={{
        background: 'rgba(250,250,247,0.9)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(196,98,45,0.2)',
        boxShadow: '0 4px 24px rgba(196,98,45,0.08)',
      }}
    >
      {[
        { key: 'recipe', icon: '🍳', label: 'レシピ' },
        { key: 'weekly', icon: '📅', label: '週間献立' },
      ].map(({ key, icon, label }) => (
        <button
          key={key}
          onClick={() => onChange(key as AppMode)}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full transition-all duration-200 text-[13px]"
          style={mode === key ? {
            background: TERRA,
            color: 'white',
            boxShadow: '0 2px 12px rgba(196,98,45,0.3)',
          } : {
            color: '#8C8C7A',
          }}
        >
          <span>{icon}</span>
          {label}
        </button>
      ))}
    </div>
  </div>
);