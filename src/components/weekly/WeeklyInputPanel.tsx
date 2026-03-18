import React, { useState } from 'react';

const TERRA = '#C4622D';

const PREFERENCES = [
  { label: 'ヘルシー重視', emoji: '🥗', value: 'ヘルシー重視' },
  { label: 'コスト重視', emoji: '💰', value: 'コスト重視' },
  { label: '時短重視', emoji: '⚡', value: '時短重視' },
  { label: '和食中心', emoji: '🍱', value: '和食中心' },
];

interface Props {
  loading: boolean;
  isLoggedIn: boolean;
  onGenerate: (preferences: string[]) => void;
  onAuthOpen: () => void;
}

export const WeeklyInputPanel: React.FC<Props> = ({ loading, isLoggedIn, onGenerate, onAuthOpen }) => {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (value: string) => {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  const handleGenerate = () => {
    if (!isLoggedIn) {
      onAuthOpen();
      return;
    }
    onGenerate(selected);
  };

  return (
    <aside
      className="flex flex-col gap-6 p-6 md:h-[calc(100vh-60px)] md:sticky md:top-[60px] md:overflow-y-auto"
      style={{
        background: '#FAFAF7',
        borderBottom: '1px solid rgba(196,98,45,0.15)',
      }}
    >
      <div className="pt-2">
        <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-1">Weekly Dinner</div>
        <div className="font-serif text-[28px] text-[#1A1A1A]">今週の夜ご飯を<br />
          <em className="not-italic" style={{ color: TERRA }}>考えよう</em>
        </div>
      </div>

      <p className="text-[13px] text-[#8C8C7A] leading-relaxed">
        AIが今日から7日間の夜ご飯を自動生成します。栄養バランスと飽きのこない献立をご提案します。
      </p>

      <div className="flex flex-col gap-3">
        <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">こだわり条件</div>
        {PREFERENCES.map(({ label, emoji, value }) => (
          <button
            key={value}
            onClick={() => toggle(value)}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] transition-all text-left"
            style={selected.includes(value) ? {
              background: 'rgba(196,98,45,0.08)',
              border: `1px solid rgba(196,98,45,0.4)`,
              color: TERRA,
            } : {
              background: 'white',
              border: '1px solid rgba(196,98,45,0.15)',
              color: '#8C8C7A',
            }}
          >
            <span>{emoji}</span>{label}
          </button>
        ))}
      </div>

      {!isLoggedIn && (
        <div
          className="p-4 rounded-xl text-center"
          style={{ background: 'rgba(196,98,45,0.05)', border: '1px solid rgba(196,98,45,0.2)' }}
        >
          <p className="text-[12px] text-[#8C8C7A] mb-3">献立生成はログインが必要です</p>
          <button
            onClick={onAuthOpen}
            className="px-6 py-2 rounded-xl text-white text-[13px] font-serif hover:opacity-90 transition-all"
            style={{ background: TERRA }}
          >
            ログイン / アカウント作成
          </button>
        </div>
      )}

      <button
        onClick={handleGenerate}
        disabled={loading}
        className="mt-auto py-4 rounded-xl text-white font-serif text-[17px] tracking-wider transition-all hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed sticky bottom-4"
        style={{ background: TERRA }}
      >
        {loading ? '生成中…' : isLoggedIn ? '✦ 献立を生成する' : '🔒 ログインして生成する'}
      </button>
    </aside>
  );
};