---
name: add-recipe-endpoint
description: レシピ関連の新しいAPIエンドポイントを追加・変更する。recipeService.ts / lambda/index.ts / cdk-stack.ts の3箇所を同期更新する必要がある時に使う
---

1. `src/types/index.ts` に必要なリクエスト/レスポンス型を追加する（型定義はここに集約する）
2. `cdk/lambda/index.ts` にハンドラーロジックを追加する。全エンドポイント共通の日次利用回数チェックを通す
3. `cdk/lib/cdk-stack.ts` に API Gateway のルートを追加し、Cognito Authorizer を必ず適用する
4. `src/services/recipeService.ts` に対応するクライアント関数を追加する。`api.post` 経由で呼び出し、Authorization ヘッダーを付与する
5. `npm run lint` と `npm run build` を実行し、失敗があれば修正する
6. `cd cdk && npx cdk synth` で CDK 側の構文・スタック定義にエラーがないか確認する
7. 変更差分が3ファイルすべてに揃っているか確認してからコミットする
