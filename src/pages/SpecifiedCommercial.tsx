import React from 'react';

export const SpecifiedCommercial: React.FC = () => (
  <div className="min-h-screen bg-[#fdf8f3] text-[#2d2016]">
    <div className="max-w-[720px] mx-auto px-6 py-16">
      <div className="font-serif text-[28px] text-[#d4845a] mb-2">特定商取引法に基づく表記</div>
      <p className="text-[12px] font-mono text-[#8a6a50]/60 mb-12">最終更新日：2026年3月</p>

      <table className="w-full text-[13px] font-mono">
        <tbody>
          {[
            { label: '販売業者', value: 'Bbitbear' },
            { label: '代表者', value: 'YugoNoji' },
            { label: '所在地', value: '請求があった場合、遅滞なく開示します' },
            { label: '電話番号', value: '請求があった場合、遅滞なく開示します' },
            { label: 'メールアドレス', value: 'yuzzzn@gmail.com' },
            { label: 'サービス名', value: 'tabemo' },
            { label: 'サービスURL', value: 'https://tabemo.com' },
            { label: '販売価格', value: 'プレミアムプラン：月額[価格]円（税込）' },
            { label: '支払い方法', value: 'クレジットカード（Stripe）' },
            { label: 'サービス提供時期', value: '決済完了後、即時' },
            { label: 'キャンセル・返金', value: '月額プランは次回更新日までご利用いただけます。日割り返金は対応しておりません。' },
            { label: '動作環境', value: 'Chrome・Safari・Edge 最新版推奨' },
          ].map(({ label, value }) => (
            <tr key={label} className="border-b border-[#e8c4a0]/40">
              <td className="py-4 pr-6 text-[#8a6a50]/70 w-[160px] align-top">{label}</td>
              <td className="py-4 text-[#5a3e2b]/80 leading-relaxed">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);