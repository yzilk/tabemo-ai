import React from 'react';

const TERRA = '#C4622D';

interface Props {
  onClose: () => void;
  onUpgrade: () => void;
}

export const PremiumModal: React.FC<Props> = ({ onClose, onUpgrade }) => (
  <>
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={onClose} />
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none">
      <div
        className="w-full max-w-[400px] bg-[#FAFAF7] rounded-2xl shadow-xl p-8 pointer-events-auto"
        style={{ border: '1px solid rgba(196,98,45,0.2)' }}
      >
        <div className="text-center mb-6">
          <div className="text-[32px] mb-2">👑</div>
          <div className="font-serif text-[22px] text-[#1A1A1A] mb-1">プレミアムプラン</div>
          <div className="text-[13px] text-[#8C8C7A]">月額 ¥300（税込）</div>
        </div>

        {/* 比較表 */}
        <div className="rounded-xl overflow-hidden mb-6" style={{ border: '1px solid rgba(196,98,45,0.15)' }}>
          {/* ヘッダー */}
          <div className="grid grid-cols-3 text-[11px] tracking-widest uppercase">
            <div className="px-4 py-2.5 text-[#8C8C7A] bg-[#F3F3F0]"></div>
            <div className="px-4 py-2.5 text-[#8C8C7A] bg-[#F3F3F0] text-center">無料</div>
            <div className="px-4 py-2.5 text-center text-white" style={{ background: TERRA }}>プレミアム</div>
          </div>

          {/* 行 */}
          {[
            { label: 'レシピ生成', free: '3回/日', premium: '無制限' },
            { label: '週間献立', free: '1回/日', premium: '無制限' },
            { label: 'お気に入り', free: '7件', premium: '無制限' },
            { label: '履歴', free: '—', premium: '1ヶ月' },
            { label: '買い物リスト', free: '—', premium: '✓' },
            { label: '広告', free: 'あり', premium: 'なし' },
          ].map(({ label, free, premium }, i) => (
            <div
              key={label}
              className="grid grid-cols-3 text-[12px]"
              style={{ borderTop: '1px solid rgba(196,98,45,0.1)', background: i % 2 === 0 ? 'white' : '#FAFAF7' }}
            >
              <div className="px-4 py-3 text-[#1A1A1A]">{label}</div>
              <div className="px-4 py-3 text-center text-[#8C8C7A]">{free}</div>
              <div className="px-4 py-3 text-center font-medium" style={{ color: TERRA }}>{premium}</div>
            </div>
          ))}
        </div>

        <button
          onClick={onUpgrade}
          className="w-full py-3.5 rounded-xl text-white font-serif text-[16px] tracking-wider hover:opacity-90 transition-all"
          style={{ background: TERRA }}
        >
          👑 アップグレードする
        </button>

        <button
          onClick={onClose}
          className="w-full mt-3 py-2.5 rounded-xl text-[12px] text-[#8C8C7A] hover:text-[#1A1A1A] transition-colors"
        >
          今はしない
        </button>
      </div>
    </div>
  </>
);