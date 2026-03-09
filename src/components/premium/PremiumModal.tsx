import React from 'react';

interface Props {
  onClose: () => void;
  onUpgrade: () => void;
}

export const PremiumModal: React.FC<Props> = ({ onClose, onUpgrade }) => (
  <>
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={onClose} />
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none">
      <div className="w-full max-w-[380px] bg-[#fff9f4] rounded-2xl shadow-xl border border-[#e8c4a0]/40 p-8 pointer-events-auto">

        {/* ヘッダー */}
        <div className="text-center mb-6">
          <div className="text-[32px] mb-2">👑</div>
          <div className="font-serif text-[22px] text-[#2d2016] mb-1">プレミアムプラン</div>
          <div className="text-[13px] font-mono text-[#8a6a50]/60">月額 ¥300（税込）</div>
        </div>

        {/* 機能一覧 */}
        <div className="flex flex-col gap-3 mb-6">
          {[
            { icon: '✦', label: 'レシピ生成 無制限', free: '1日3回まで' },
            { icon: '📅', label: '週間献立 無制限生成', free: '1日1回まで' },
            { icon: '♥', label: 'お気に入り 無制限保存', free: '7件まで' },
            { icon: '🕐', label: '履歴 1ヶ月保存', free: 'なし' },
            { icon: '🛒', label: '買い物リスト自動生成', free: 'なし' },
            { icon: '🚫', label: '広告非表示', free: '広告あり' },
          ].map(({ icon, label, free }) => (
            <div
              key={label}
              className="flex items-center justify-between px-4 py-3 rounded-xl"
              style={{
                background: 'rgba(244,165,106,0.08)',
                border: '1px solid rgba(232,196,160,0.4)',
              }}
            >
              <div className="flex items-center gap-3">
                <span className="text-[16px]">{icon}</span>
                <span className="font-mono text-[12px] text-[#2d2016]">{label}</span>
              </div>
              <span className="font-mono text-[10px] text-[#8a6a50]/50">{free}</span>
            </div>
          ))}
        </div>

        {/* ボタン */}
        <button
          onClick={onUpgrade}
          className="w-full py-3.5 rounded-xl bg-gradient-to-br from-[#f4a56a] to-[#d4845a] text-white font-serif text-[16px] tracking-wider shadow-md shadow-[#d4845a]/20 hover:opacity-90 transition-all"
        >
          👑 アップグレードする
        </button>

        <button
          onClick={onClose}
          className="w-full mt-3 py-2.5 rounded-xl font-mono text-[12px] text-[#8a6a50]/50 hover:text-[#d4845a] transition-colors"
        >
          今はしない
        </button>
      </div>
    </div>
  </>
);