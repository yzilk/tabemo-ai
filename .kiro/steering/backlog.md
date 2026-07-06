---
inclusion: manual
---

# バックログ

## MCP 導入時の注意

Agent Toolkit for AWS（AWS MCP Server）を導入する場合：
- `autoApprove` には読み取り系のみ（`aws___search_documentation`, `aws___read_documentation` 等）
- `aws___call_aws`（AWS API呼び出し）は autoApprove に入れない → 毎回承認
- `permissions.yaml` に `mcp` の deny ルールを追加してdeployやdestroyをブロック
- `chmod 600 .kiro/settings/mcp.json` でファイルアクセス制限

## Hooks 追加候補

- CDKファイル変更時に `cdk diff` を自動実行（`cdk/lib/`・`cdk/lambda/` の PostFileSave）
- Specタスク開始前に依存タスクの完了確認（PreTaskExec）
- AgentStop時にgit diffを見てシークレット混入の最終確認

## コード品質

- `src/types/index.ts` の `RecipeState` インターフェース重複を解消
- `cdk/package.json` のv1/v2 CDK混在を整理
- `useWeeklyPlan.ts` の `as any` を型付きに修正
- テスト追加（`cdk/test/cdk.test.ts` のコメントアウト解除・フロント側テスト環境整備）
