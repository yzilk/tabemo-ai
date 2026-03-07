import React from 'react';

export const PrivacyPolicy: React.FC = () => (
  <div className="min-h-screen bg-[#fdf8f3] text-[#2d2016]">
    <div className="max-w-[720px] mx-auto px-6 py-16">
      <div className="font-serif text-[28px] text-[#d4845a] mb-2">プライバシーポリシー</div>
      <p className="text-[12px] font-mono text-[#8a6a50]/60 mb-12">最終更新日：2026年3月</p>

      {[
        {
          title: '1. 事業者情報',
          content: '運営者：Bbitbear\nサービス名：tabemo',
        },
        {
          title: '2. 収集する情報',
          content: '当サービスでは以下の情報を収集する場合があります。\n・メールアドレス（会員登録時）\n・IPアドレス（利用回数制限のため）\n・お気に入りレシピ（ブラウザのローカルストレージに保存）',
        },
        {
          title: '3. 情報の利用目的',
          content: '収集した情報は以下の目的で利用します。\n・サービスの提供・運営\n・利用回数の管理\n・プレミアムプランの管理\n・サービス改善',
        },
        {
          title: '4. 第三者提供',
          content: '収集した個人情報は、法令に基づく場合を除き、第三者に提供することはありません。',
        },
        {
          title: '5. 利用するサービス',
          content: '当サービスでは以下の外部サービスを利用しています。\n・Amazon Web Services（サーバー・データベース）\n・Amazon Bedrock（AI生成）\n・Stripe（決済処理）\n・Google AdSense（広告配信）',
        },
        {
          title: '6. Cookieについて',
          content: '当サービスでは、サービス改善および広告配信のためにCookieを使用する場合があります。',
        },
        {
          title: '7. お問い合わせ',
          content: 'プライバシーポリシーに関するお問い合わせは、下記メールアドレスまでご連絡ください。\nメール：yuzzzn@gmail.com',
        },
        {
          title: '8. 改定',
          content: '本ポリシーは予告なく改定する場合があります。最新版は当ページにて公開します。',
        },
      ].map(({ title, content }) => (
        <div key={title} className="mb-8">
          <div className="font-serif text-[18px] text-[#2d2016] mb-3">{title}</div>
          <div className="text-[13px] font-mono text-[#5a3e2b]/80 leading-relaxed whitespace-pre-line">{content}</div>
        </div>
      ))}
    </div>
  </div>
);