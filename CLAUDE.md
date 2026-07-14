@AGENTS.md

## Claude Code 固有の運用ルール

- 認証（Cognito）・認可・Bedrock 呼び出し・CORS 設定に触れる変更は、実装前に Plan mode（`Shift+Tab`）でファイルを読み込ませ、影響範囲を確認してから進める
- 新しいレシピ系エンドポイントの追加/変更は `/add-recipe-endpoint` スキルの手順に従う（`recipeService.ts` / `lambda/index.ts` / `cdk-stack.ts` の3箇所同時更新が必須）
- 変更後は `npm run lint` と `npm run build`（`tsc -b && vite build`）を実行し、失敗したら根本原因を直す（エラーを握りつぶさない）
- `cdk/` 配下の変更は `cd cdk && npx cdk diff` で差分を確認してから `cdk deploy` を提案する。`cdk deploy` の実行は必ずユーザーに確認を取る
- 認証・認可ロジックやセキュリティルールに関わる差分は、コミット前に `security-reviewer` サブエージェントでレビューさせる
