# AIタベモ — エージェント向けコンテキスト

このファイルは AGENTS.md 標準に準拠しており、Kiro・Claude Code・Cursor など
あらゆるAIエージェントで共通して読み込まれます。

---

## プロダクト概要

食材・気分・条件を入力するとAIがレシピを生成するWebアプリ。

- レシピ生成（Bedrock Claude経由）・ワンクリックアレンジ（簡単/ヘルシー/がっつり/時短）
- 食材の代替提案・差し替え・週間献立プランナー・レシピ保存（localStorage）
- 認証必須（Cognito）、無料プランは1日10回まで生成可能

---

## アーキテクチャ

```
[Browser]
  └─ React SPA (Amplify)
       ├─ Amazon Cognito（認証・JWT発行）
       └─ API Gateway (prod)
            └─ Cognito Authorizer（全エンドポイント必須）
                 └─ Lambda (Node.js 20, ap-northeast-1)
                      ├─ DynamoDB（利用回数管理・TTL付き）
                      └─ Bedrock Claude Haiku 4.5（us-east-1 のクロスリージョン推論プロファイル経由）
```

| APIパス | 用途 |
|---------|------|
| POST /recipe/generate | レシピ生成 |
| POST /recipe/adjust | ワンクリックアレンジ |
| POST /recipe/adjust-ingredients | 食材変更反映 |
| POST /recipe/adjust-step | ステップ単位調整 |
| POST /recipe/suggest-ingredients | 代替食材提案 |
| POST /recipe/weekly-generate | 週間献立生成 |

全エンドポイントが Bedrock を呼ぶため、日次利用回数カウントは全エンドポイント共通で消費される。

制約:
- Bedrock クライアントは `us-east-1` 固定。モデルは Claude Haiku 4.5 をクロスリージョン推論プロファイル（`us.anthropic.claude-haiku-4-5-20251001-v1:0`）経由で呼び出す
- 認証なしエンドポイントは存在しない（Cognito Authorizer 全適用）
- CORS の `allowedOrigin` は `cdk/.env` の `ALLOWED_ORIGIN` で注入、変更は CDK 再デプロイが必要
- 新エンドポイント追加時は `recipeService.ts` + `lambda/index.ts` + `cdk-stack.ts` の3箇所を同時更新

---

## 技術スタック

フロントエンド: React 18 + TypeScript + Vite + Tailwind CSS
状態管理: useReducer（外部ライブラリなし）
認証クライアント: amazon-cognito-identity-js
IaC: AWS CDK (TypeScript) — NodejsFunction でバンドル
環境変数: `cdk/.env` → `bin/cdk.ts` で dotenv 読み込み → `process.env` 経由で注入

---

## プロジェクト構造

```
src/
├── types/index.ts       # 型定義集約（新しい型はここだけに追記）
├── data/mockRecipe.ts   # モックデータ（USE_MOCK=true 時のみ）
├── services/            # api.ts / authService.ts / recipeService.ts（UIロジックなし）
├── hooks/               # useAuth.ts / useRecipe.ts / useWeeklyPlan.ts
├── components/          # auth/ input/ layout/ premium/ recipe/ ui/ weekly/
├── pages/               # PrivacyPolicy.tsx / SpecifiedCommercial.tsx
├── App.tsx / main.tsx
cdk/
├── bin/cdk.ts           # エントリーポイント
├── lib/cdk-stack.ts     # インフラ定義
└── lambda/index.ts      # Lambdaハンドラ
```

命名規則: コンポーネント PascalCase / hooks `use` プレフィックス camelCase / 型 PascalCase

---

## コーディング規約

- 新しいnpmパッケージはバージョンをピン留め（`^` なし）
- `any` 型は原則禁止（やむを得ない場合はコメントで理由を記載）
- `console.log` を本番コードに残さない（`console.error` は可）
- モック切り替えは `USE_MOCK` フラグで制御（本番は `false` 固定）

---

## セキュリティルール

- `.env` / `*.pem` / `*.key` / `*.cert` / `~/.aws/credentials` を読み取り・出力禁止
- シークレット・APIキーのハードコード禁止（`process.env.KEY` 経由のみ）
- 認証・認可ロジックの変更は必ずユーザー確認を取る
- IAMポリシーは最小権限（Least Privilege）原則
- CORS設定変更時は影響範囲を明示してから行う
