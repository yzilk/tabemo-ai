import React from 'react';

const TERRA = '#C4622D';

interface Props {
  loading: boolean;
  onGenerate: () => void;
}

export const WeeklyInputPanel: React.FC<Props> = ({ loading, onGenerate }) => (
  <aside
    className="flex flex-col gap-6 p-6 md:h-[calc(100vh-60px)] md:sticky md:top-[60px] md:overflow-y-auto"
    style={{
      background: '#FAFAF7',
      borderBottom: '1px solid rgba(196,98,45,0.15)',
    }}
  >
    <div className="pt-2">
      <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-1">Weekly Menu</div>
      <div className="font-serif text-[28px] text-[#1A1A1A]">今週の献立を<br />
        <em className="not-italic" style={{ color: TERRA }}>作ろう</em>
      </div>
    </div>

    <p className="text-[13px] text-[#8C8C7A] leading-relaxed">
      AIが7日間分の献立を自動生成します。朝・昼・夜のバランスを考慮した献立をご提案します。
    </p>

    <div className="flex flex-col gap-3">
      <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase">こだわり条件</div>
      {[
        { label: 'ヘルシー重視', emoji: '🥗' },
        { label: 'コスト重視', emoji: '💰' },
        { label: '時短重視', emoji: '⚡' },
        { label: '和食中心', emoji: '🍱' },
      ].map(({ label, emoji }) => (
        <button
          key={label}
          className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white text-[13px] text-[#8C8C7A] hover:text-[#1A1A1A] transition-all text-left"
          style={{ border: '1px solid rgba(196,98,45,0.15)' }}
        >
          <span>{emoji}</span>{label}
        </button>
      ))}
    </div>

    <button
      onClick={onGenerate}
      disabled={loading}
      className="mt-auto py-4 rounded-xl text-white font-serif text-[17px] tracking-wider transition-all hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed sticky bottom-4"
      style={{ background: TERRA }}
    >
      {loading ? '生成中…' : '✦ 献立を生成する'}
    </button>
  </aside>
);