# SETUP.md — セットアップ手順

> このドキュメントは、開発環境の立ち上げ手順。Phase 0〜1（`IMPLEMENTATION_PLAN.md`）で確定・更新する。
> 現状リポジトリにはアプリケーションコードがまだ無いため、コマンドは着手時に安定版を確認して実行すること。

## 1. 前提

- Node.js（LTS の現行版）
- パッケージマネージャー: 既存 lockfile があればそれに従う。無ければ着手時に決定し `DECISIONS.md` に記録（既定候補: npm）。
- Supabase アカウント / プロジェクト
- Vercel アカウント（デプロイ時）

## 2. 環境変数

`.env.local`（コミットしない）に設定。`.env.example` をリポジトリに用意する。

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
# service role キーは原則不要（RLSで完結）。使う場合のみサーバー専用で厳重管理。
```

> **重要:** これら Supabase の認証情報は外部サービスのシークレット。
> 値が未提供で先に進めない場合は、推測せず **作業を止めてユーザーに明確に依頼する**（`CLAUDE.md` §12）。

## 3. プロジェクト初期化（Phase 0 / 新規時）

着手時に各ツールの最新安定版・推奨手順を確認したうえで実施する。概略:

```bash
# Next.js (App Router, TypeScript, Tailwind) で作成
# 例: npx create-next-app@latest lifebox --ts --tailwind --app --eslint --src-dir=false
# shadcn/ui 初期化
# 例: npx shadcn@latest init
# 必要パッケージ
# 例: npm i @supabase/supabase-js @supabase/ssr zod react-hook-form @hookform/resolvers
```

> 実際のフラグ・コマンド名はバージョンで変わるため、公式の現行手順を確認すること。

## 4. Supabase セットアップ（Phase 1）

1. Supabase プロジェクトを作成し、URL と anon key を取得 → `.env.local` へ。
2. マイグレーションを適用（`/supabase/migrations`）。
   - テーブル: profiles, events, shifts, expenses, incomes, monthly_settings
   - 全テーブルに RLS ポリシー（`DATA_MODEL.md §8`）
   - `auth.users` → `profiles` 自動作成トリガー
3. Supabase CLI を使う場合の例:
   ```bash
   # npx supabase link --project-ref <ref>
   # npx supabase db push
   ```
4. RLS が有効であることをダッシュボードで確認。

## 5. 開発サーバー

```bash
npm run dev
# http://localhost:3000
```

## 6. 検証コマンド（コミット前に必ず）

```bash
npm run lint
npm run typecheck   # 無ければ npx tsc --noEmit
npm run build
npm test            # テストがある場合
```

詳細は `QA_CHECKLIST.md`。

## 7. デプロイ（Phase 9）

1. Vercel にリポジトリを接続。
2. 環境変数（`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`）を設定。
3. 本番 Supabase へマイグレーション適用。
4. デプロイ後、コア体験（ログイン→カレンダー→入力→サマリー）を確認。

## 8. 困ったとき

- 認証情報（Supabase/Vercel）が無い → 止めてユーザーに依頼。
- 仕様が曖昧 → MVP として妥当な仮定を置いて前進し、`DECISIONS.md` に記録。
