import React from 'react';

interface Props {
  loading: boolean;
  onGenerate: () => void;
}

export const WeeklyInputPanel: React.FC<Props> = ({ loading, onGenerate }) => (
  <aside className="flex flex-col gap-6 p-6 bg-[#fff9f4] border-b md:border-b-0 md:border-r border-[#e8c4a0]/40 md:h-[calc(100vh-60px)] md:sticky md:top-[60px] md:overflow-y-auto">
    <div>
      <div className="text-[11px] text-[#8a6a50]/60 font-mono tracking-widest uppercase mb-1">Weekly Menu</div>
      <div className="font-serif text-[22px] text-[#2d2016]">今週の献立を作ろう</div>
    </div>

    <p className="text-[13px] font-mono text-[#8a6a50]/70 leading-relaxed">
      AIが月〜日の7日間分の献立を自動生成します。朝・昼・夜のバランスを考慮した献立をご提案します。
    </p>

    <div className="flex flex-col gap-3">
      <div className="text-[11px] font-mono text-[#8a6a50]/60 tracking-widest uppercase">こだわり条件</div>
      {[
        { label: 'ヘルシー重視', emoji: '🥗' },
        { label: 'コスト重視', emoji: '💰' },
        { label: '時短重視', emoji: '⚡' },
        { label: '和食中心', emoji: '🍱' },
      ].map(({ label, emoji }) => (
        <button
          key={label}
          className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[#e8c4a0]/40 bg-white font-mono text-[13px] text-[#5a3e2b]/70 hover:border-[#d4845a] hover:text-[#d4845a] transition-all text-left"
        >
          <span>{emoji}</span>{label}
        </button>
      ))}
    </div>

    <button
      onClick={onGenerate}
      disabled={loading}
      className="mt-auto py-3.5 rounded-xl bg-gradient-to-br from-[#f4a56a] to-[#d4845a] text-white font-serif text-[17px] tracking-wider shadow-md shadow-[#d4845a]/20 transition-all hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed sticky bottom-4"
    >
      {loading ? '生成中…' : '✦ 献立を生成する'}
    </button>
  </aside>
);