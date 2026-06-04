# SETUP.md — セットアップ手順

> このドキュメントは、開発環境の立ち上げ手順。バックエンド基盤＋フロントエンド MVP は実装済み。
> ローカル DB 起動には Docker（Supabase CLI）が必要。デプロイは `docs/DEPLOY.md`。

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

プロジェクトは **初期化済み**（バックエンド基盤フェーズで構築）。依存をインストールするだけ:

```bash
npm install
```

> shadcn/ui は規約準拠で `src/components/ui` に手動ベンダリング済み（レジストリCLIがネットワーク遮断のため）。
> ネットワーク許可環境では `npx shadcn@latest add <component>` で追加も可能（`components.json` 設定済み）。

## 4. Supabase セットアップ（Phase 1）

スキーマの正本は `supabase/migrations/0001_init.sql`（テーブル・制約・index・RLS・トリガー）。

### A. ローカル（Docker + Supabase CLI）

```bash
npm run db:start          # = npx supabase start（ローカル Supabase 一式を起動）
npm run db:reset          # migrations を空DBへ適用（やり直し）
npm run db:types          # = npx supabase gen types typescript --local > src/types/database.types.ts
```

`supabase start` の出力に表示される `API URL` と `anon key` を `.env.local` に設定する。

> ⚠️ 本リポジトリを構築した実行環境では、Docker イメージレジストリ
> （`public.ecr.aws/supabase/*` および `docker.io`）がネットワークポリシーで遮断されており
> （403 Host not in allowlist）、`supabase start` を完了できなかった。
> そのため `src/types/database.types.ts` は migration に合わせて **手書き** している。
> Docker レジストリにアクセスできる環境では上記コマンドで型を再生成し、手書き分と差し替えること。

### B. クラウド（Supabase プロジェクト）

1. Supabase プロジェクトを作成し、Project URL と anon key を取得 → `.env.local` へ。
2. マイグレーションを適用:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
3. 型生成（リモート）:
   ```bash
   npx supabase gen types typescript --project-id <ref> > src/types/database.types.ts
   ```
4. RLS が全テーブルで有効・自分の行のみ操作可能であることをダッシュボードで確認。

## 5. 開発サーバー

```bash
npm run dev
# http://localhost:3000
```

## 6. 検証コマンド（コミット前に必ず）

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run build       # 本番ビルド（NEXT_PUBLIC_SUPABASE_* が必要）
npm test            # vitest（単体テスト）
```

> `build` は `src/lib/env.ts` が公開環境変数を検証するため、`.env.local` に
> `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` が必要。

詳細は `QA_CHECKLIST.md`。

## 7. デプロイ（Phase 9）

1. Vercel にリポジトリを接続。
2. 環境変数（`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`）を設定。
3. 本番 Supabase へマイグレーション適用。
4. デプロイ後、コア体験（ログイン→カレンダー→入力→サマリー）を確認。

## 8. 困ったとき

- 認証情報（Supabase/Vercel）が無い → 止めてユーザーに依頼。
- 仕様が曖昧 → MVP として妥当な仮定を置いて前進し、`DECISIONS.md` に記録。

## 9. シード / スモークテスト（フロントエンドフェーズ追記）

- **seed**: `supabase/seed.sql` がローカル `db:reset` 時に自動適用され、demo ユーザー
  （`demo@example.com` / `password123`）と当月サンプルデータを投入する（local 専用・本番では使わない）。
- **スモークテスト**（認証情報不要の範囲）:
  ```bash
  npm run build
  PORT=3100 npm run start &     # 本番サーバ起動
  npm run smoke                 # /login・/signup 表示と、未認証 /→/login リダイレクトを検証
  ```
