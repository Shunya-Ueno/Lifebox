# Lifebox

時間とお金を **カレンダー中心** で一元管理する生活管理アプリ（MVP）。

> 思想: **時間 ＞ お金**。お金は労働時間から生まれ、支出は労働時間の消費である。
> だから家計簿のような金額一覧ではなく、カレンダーを主役にする。
> 詳細は [`docs/PRODUCT.md`](docs/PRODUCT.md)。

## 主な機能（MVP）

- 認証（サインアップ / ログイン / ログアウト）
- 月間カレンダー（前月・翌月・今日へ戻る・日付選択・日別の収入/支出/ラベル表示）
- 選択日の詳細（予定・シフト・手入力収入・支出の一覧 / 追加 / 編集 / 削除）
- シフト給与の自動計算（入力中にリアルタイムプレビュー）
- コンパクトな月間サマリー（月末予測残高を主役に、収支・収入・支出・労働時間）
- 月初残高の設定 / 表示名の変更

## 技術スタック

Next.js 16 (App Router) / React 19 / TypeScript / Tailwind CSS v4 / shadcn/ui 互換コンポーネント
/ Supabase (Auth・PostgreSQL・RLS) / Zod / React Hook Form / Vitest。

アーキテクチャは [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)、データ設計は [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)。

## セットアップ（ローカル）

```bash
# 1. 依存をインストール
npm install

# 2. 環境変数
cp .env.example .env.local
#   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY を設定

# 3. ローカル Supabase（要 Docker）
npm run db:start     # ローカル Supabase 起動（出力の API URL / anon key を .env.local へ）
npm run db:reset     # マイグレーション適用 + seed 投入
npm run db:types     # DB スキーマから型生成（src/types/database.types.ts）

# 4. 開発サーバ
npm run dev          # http://localhost:3000
```

ローカル Supabase の seed には demo ユーザー（`demo@example.com` / `password123`）と当月のサンプルデータが入る。

> 詳細・トラブルシュートは [`docs/SETUP.md`](docs/SETUP.md)。デプロイは [`docs/DEPLOY.md`](docs/DEPLOY.md)。

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番サーバ |
| `npm run lint` | ESLint |
| `npm run typecheck` | 型チェック（`tsc --noEmit`） |
| `npm test` | 単体テスト（Vitest） |
| `npm run smoke` | スモークテスト（要: 別途サーバ起動。`docs/QA_CHECKLIST.md`） |
| `npm run db:start` / `db:reset` / `db:types` | ローカル Supabase 操作 |

## 必要な環境変数

| 変数 | 用途 | 公開 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase プロジェクト URL | ブラウザに公開（RLSで保護） |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon 公開キー | ブラウザに公開（RLSで保護） |

`service_role` キーはブラウザへ公開しない（MVP のアプリ実行では不要）。実際の値は `.env.local` に置きコミットしない。

## ドキュメント

- 製品思想 [`docs/PRODUCT.md`](docs/PRODUCT.md) ／ スコープ [`docs/MVP_SCOPE.md`](docs/MVP_SCOPE.md)
- UI/UX [`docs/UX_SPEC.md`](docs/UX_SPEC.md) ／ データ [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)
- アーキテクチャ [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) ／ 実装計画 [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)
- 意思決定 [`docs/DECISIONS.md`](docs/DECISIONS.md) ／ セットアップ [`docs/SETUP.md`](docs/SETUP.md)
- デプロイ [`docs/DEPLOY.md`](docs/DEPLOY.md) ／ 検証 [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md)
- セッション正本 [`CLAUDE.md`](CLAUDE.md)

## ライセンス

MIT
