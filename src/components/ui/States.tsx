import React from 'react';

export const EmptyState: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
    <div className="text-[48px] mb-1">🍽️</div>
    <div className="font-serif text-[22px] text-[#2d2016]">レシピを生成しよう</div>
    <p className="text-[13px] text-[#8a6a50]/70 leading-relaxed font-mono">
      左のパネルに食材や気分を入力して<br />
      「レシピを生成する」を押してください。
    </p>
  </div>
);

export const LoadingState: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
    <div className="text-[#d4845a] text-[36px] animate-pulse">✦</div>
    <div className="font-serif text-[22px] text-[#2d2016]">レシピを考えています…</div>
    <p className="text-[13px] text-[#8a6a50]/70 font-mono">食材の組み合わせと栄養バランスを分析中</p>
    <div className="flex flex-col gap-2 mt-2">
      {['食材を解析中', 'レシピを設計中', '栄養バランスを計算中'].map((step, i) => (
        <div
          key={step}
          className="flex items-center gap-2.5 text-[12px] font-mono text-[#8a6a50]/70 opacity-0 animate-fade-up"
          style={{ animationDelay: `${i * 0.3}s`, animationFillMode: 'forwards' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#f4a56a] animate-pulse" />
          {step}
        </div>
      ))}
    </div>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => {
  const isLimitExceeded = message === 'LIMIT_EXCEEDED';

  if (isLimitExceeded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 p-16 text-center">
        <div className="text-[48px]">👑</div>
        <div className="font-serif text-[24px] text-[#2d2016]">本日の無料回数を使い切りました</div>
        <p className="text-[13px] text-[#8a6a50]/70 font-mono leading-relaxed">
          無料プランは1日3回まで利用できます。<br />
          プレミアムプランで無制限に使いましょう。
        </p>

        <div className="bg-gradient-to-br from-[#fdf3eb] to-[#fde8d0] border border-[#e8c4a0]/60 rounded-2xl p-6 w-full max-w-[320px]">
          <div className="text-[11px] font-mono text-[#d4845a] tracking-widest mb-3">✦ PREMIUM</div>
          <ul className="text-left flex flex-col gap-2 text-[13px] font-mono text-[#5a3e2b]/80 mb-5">
            <li>✓ レシピ生成 無制限</li>
            <li>✓ お気に入り 無制限保存</li>
            <li>✓ 履歴機能</li>
            <li>✓ 広告なし</li>
          </ul>
          <button className="w-full py-3 rounded-xl bg-gradient-to-br from-[#f4a56a] to-[#d4845a] text-white font-serif text-[15px] tracking-wider shadow-sm shadow-[#d4845a]/20 hover:opacity-90 transition-all">
            プレミアムにアップグレード
          </button>
        </div>

        <p className="text-[11px] text-[#8a6a50]/40 font-mono">
          明日また無料で3回ご利用いただけます
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
      <div className="text-[#e07070] text-[36px]">⚠</div>
      <div className="font-serif text-[22px] text-[#2d2016]">生成に失敗しました</div>
      <p className="text-[13px] text-[#8a6a50]/70 font-mono">{message}</p>
      <button
        onClick={onRetry}
        className="mt-2 px-6 py-2.5 rounded-xl bg-white border border-[#e8c4a0]/60 text-[#2d2016] font-mono text-[13px] hover:border-[#d4845a] hover:text-[#d4845a] transition-all shadow-sm"
      >
        もう一度試す
      </button>
    </div>
  );
};