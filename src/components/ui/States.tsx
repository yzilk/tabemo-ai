import React from 'react';

const TERRA = '#C4622D';

export const EmptyState: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
    <div className="text-[48px] mb-1">🍽️</div>
    <div className="font-serif text-[22px] text-[#1A1A1A]">レシピを生成しよう</div>
    <p className="text-[13px] text-[#8C8C7A] leading-relaxed">
      左のパネルに食材や気分を入力して<br />
      「レシピを生成する」を押してください。
    </p>
  </div>
);

export const LoadingState: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
    <div className="text-[36px] animate-pulse" style={{ color: TERRA }}>✦</div>
    <div className="font-serif text-[22px] text-[#1A1A1A]">レシピを考えています…</div>
    <p className="text-[13px] text-[#8C8C7A]">食材の組み合わせと栄養バランスを分析中</p>
    <div className="flex flex-col gap-2 mt-2">
      {['食材を解析中', 'レシピを設計中', '栄養バランスを計算中'].map((step, i) => (
        <div
          key={step}
          className="flex items-center gap-2.5 text-[12px] text-[#8C8C7A] opacity-0 animate-fade-up"
          style={{ animationDelay: `${i * 0.3}s`, animationFillMode: 'forwards' }}
        >
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: TERRA }} />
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
        <div className="font-serif text-[24px] text-[#1A1A1A]">本日の無料回数を使い切りました</div>
        <p className="text-[13px] text-[#8C8C7A] leading-relaxed">
          無料プランは1日3回まで利用できます。<br />
          プレミアムプランで無制限に使いましょう。
        </p>

        <div
          className="rounded-2xl p-6 w-full max-w-[320px]"
          style={{
            background: 'rgba(196,98,45,0.05)',
            border: '1px solid rgba(196,98,45,0.2)',
          }}
        >
          <div className="text-[11px] tracking-widest mb-3" style={{ color: TERRA }}>✦ PREMIUM</div>
          <ul className="text-left flex flex-col gap-2 text-[13px] text-[#8C8C7A] mb-5">
            <li>✓ レシピ生成 無制限</li>
            <li>✓ お気に入り 無制限保存</li>
            <li>✓ 履歴機能</li>
            <li>✓ 広告なし</li>
          </ul>
          <button
            className="w-full py-3 rounded-xl text-white font-serif text-[15px] tracking-wider hover:opacity-90 transition-all"
            style={{ background: TERRA }}
          >
            プレミアムにアップグレード
          </button>
        </div>

        <p className="text-[11px] text-[#8C8C7A]">
          明日また無料で3回ご利用いただけます
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-16 text-center">
      <div className="text-red-400 text-[36px]">⚠</div>
      <div className="font-serif text-[22px] text-[#1A1A1A]">生成に失敗しました</div>
      <p className="text-[13px] text-[#8C8C7A]">{message}</p>
      <button
        onClick={onRetry}
        className="mt-2 px-6 py-2.5 rounded-xl text-[13px] hover:opacity-70 transition-all"
        style={{
          background: 'white',
          border: '1px solid rgba(196,98,45,0.2)',
          color: '#1A1A1A',
        }}
      >
        もう一度試す
      </button>
    </div>
  );
};