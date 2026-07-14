# AI-CICD 構成

追加コストなし（Claude サブスク + GitHub 無料枠のみ）で、実装 → AI間レビュー → main への自動マージまでを回す構成。

## 全体像

```
Routine A (Scheduleトリガー)
  → "ai-task" ラベル付きIssueを1件拾い、claude/ブランチで実装
  → npm run lint / npm run build を自分で実行し失敗を直す
  → PR作成（マージはしない）

GitHub Actions: ci.yml (無料枠, PR作成・更新のたびに実行)
  → lint / build / test のみ。AWS認証が要る処理は含めない

Routine B (GitHub trigger: pull_request opened/synchronize)
  → `gh pr checks` でCI結果を確認
  → /code-review と security-reviewer サブエージェントでdiffをレビュー
  → 問題なければ `gh pr merge --squash` でmainへ自動マージ
  → 問題があればPRにレビューコメントを残し、マージしない
```

`cdk deploy`（本番反映）は `CLAUDE.md` のルール通り人の承認必須のまま。**「コードのマージ」と「本番デプロイ」は別物**として扱う。

## なぜこの組み合わせか

| 選択肢 | 課金モデル |
|---|---|
| GitHub Actions の `anthropics/claude-code-action` | `ANTHROPIC_API_KEY` の従量課金必須 → 不採用 |
| Routines（`claude.ai/code/routines`） | Claude サブスクの利用枠を消費。追加課金なし → 採用 |
| GitHub Actions（Claudeを使わない素のCI） | GitHub無料枠のみ → 採用 |

Routines の GitHub トリガーは Pull request / Release イベントのみ対応（Issueイベント非対応）のため、Issue起点の着手はスケジュール実行のRoutine Aで代替する。

## Routine A: 実装担当（プロンプト）

```
リポジトリ yzilk/tabemo-ai を対象に作業する。

1. `gh issue list --label ai-task --state open` で "ai-task" ラベル付きの
   未対応Issueを確認し、最も古いものを1件選ぶ（担当者がアサインされていれば別のものを選ぶ）
2. Issueの内容を読み、実装方針を決める。認証(Cognito)・Bedrock呼び出し・CORS設定に
   関わる変更は特に慎重に、CLAUDE.md / AGENTS.md の制約を守ること
3. `claude/issue-<番号>-<短い説明>` ブランチを作成し実装する
4. `npm run lint` と `npm run build` を実行し、失敗があれば直す
   （cdk/ を触った場合は `npm --prefix cdk run build` と `npm --prefix cdk test` も）
5. 変更内容が分かるコミットメッセージでコミットする
6. `gh pr create` でPRを作成し、本文に対象Issue番号を `Closes #<番号>` の形で含める
7. PRを作成したら終了する。マージは行わない（別のレビュープロセスに任せる）

成功の定義: lint/buildが通った状態のPRが作成されていること。
失敗した場合は、PRを作らずIssueにコメントで状況を報告して終了する。
```

**トリガー**: Schedule（例: 毎日9:00）。手動実行は `/schedule run` または Web UI の「Run now」。

## Routine B: レビュー & マージ担当（プロンプト）

```
このセッションはPRイベントで起動している。対象のPRを確認する。

1. `gh pr checks` でCIステータス(ci.yml)を確認する。失敗していればレビューコメントで
   その旨を伝えて終了する（マージしない）
2. `/code-review` を実行し、現在のdiffの正確性バグをチェックする
3. 認証(Cognito)・Bedrock呼び出し・CORS・IAM権限に関わる変更が含まれる場合は、
   `security-reviewer` サブエージェントでも追加レビューする
4. 指摘が「正確さ・要件・セキュリティに影響するもの」であればPRにレビューコメントを
   残し、マージしない
5. 指摘がなければ `gh pr merge --squash --delete-branch` でmainへマージする

このRoutineはコードのマージまでを担当する。`cdk deploy` など本番環境への反映は
一切行わない（別のプロセスで人が判断する）。
```

**トリガー**: GitHub event → Pull request → `opened`, `synchronize`

## 手動セットアップ手順（Claude Codeセッションからは実行不可）

1. **Claude GitHub App のインストール**: `https://github.com/apps/claude` で `yzilk/tabemo-ai` にインストールする（Contents / Issues / Pull requests への Read & Write 権限を許可）。これがないと Routine B の GitHub トリガー（webhook）が届かない
2. **`gh auth login`**（開発コンテナ内で行う場合）: このセッションから `gh pr merge` 等を試すために必要。ブラウザでのデバイス認証が要るため、ユーザー自身が `! gh auth login` で実行する
3. **Routine A / B の作成**: `claude.ai/code/routines` で上記プロンプトをそのまま貼り付けて作成する。Routine A は Scheduleトリガー、Routine B は GitHub event トリガー（Pull request / opened, synchronize）を設定する
4. **main ブランチの Branch protection**: GitHub の Settings → Branches で、`ci.yml` の各ジョブ（`frontend`, `cdk`）を Required status checks に設定する。**Required reviewers は設定しない**（これを設定するとAIによる自動マージがブロックされてしまう）

## 検証方法

1. `ai-task` ラベル付きのテスト用Issueを1件作成する
2. Routine A を手動実行し、PRが作られることを確認する
3. `ci.yml` がPR上で走り、lint/buildの結果が表示されることを確認する
4. Routine B が pull_request イベントで起動し、レビューコメントまたはマージが行われることを確認する
5. 意図的にlintエラーを含むPRを作り、Routine Bがマージしないことを確認する（ネガティブケース）
