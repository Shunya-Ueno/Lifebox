# ARCHITECTURE.md — アーキテクチャ

## 技術スタック

| 領域 | 採用 | 備考 |
|---|---|---|
| フレームワーク | Next.js（App Router） | 着手時に安定版を確認 |
| 言語 | TypeScript | strict 有効 |
| スタイル | Tailwind CSS | |
| UIコンポーネント | shadcn/ui | 必要なコンポーネントのみ追加 |
| 認証 | Supabase Auth | メール＋パスワード |
| DB | Supabase PostgreSQL | RLS 必須 |
| 認可 | Supabase Row Level Security | 全ユーザーデータに適用 |
| バリデーション | Zod | 入力・Server Action 境界 |
| フォーム | React Hook Form | Zod resolver |
| デプロイ | Vercel | |

> 着手時に各パッケージの現在の安定版を確認すること。既存 `package.json`/lockfile がある場合はそれに従い、理由なく依存やパッケージマネージャーを変更しない。

## レイヤリング方針

UIから直接、複雑なDBアクセスや集計を書かない。3層に分離する。

```
┌──────────────────────────────────────────────┐
│ UI層 (app/, components/)                       │
│  - 表示とユーザー操作のみ                         │
│  - Server Components でデータ取得関数を呼ぶ        │
│  - フォームは RHF + Zod、送信は Server Actions    │
└───────────────┬──────────────────────────────┘
                │ 呼び出し
┌───────────────▼──────────────────────────────┐
│ ドメイン/アプリ層 (lib/domain, lib/validation)    │
│  - 給与計算・月間サマリー集計（純粋関数）           │
│  - Zod スキーマ（入力検証）                        │
│  - DBに依存しない（テスト容易）                     │
└───────────────┬──────────────────────────────┘
                │ 呼び出し
┌───────────────▼──────────────────────────────┐
│ データアクセス層 (lib/db, lib/supabase)           │
│  - Supabase クライアント生成（server/client）      │
│  - queries（取得） / mutations（作成・更新・削除）  │
│  - RLS 前提で user スコープのデータのみ扱う          │
└──────────────────────────────────────────────┘
```

### 各層の責務

- **集計・給与計算は `lib/domain` の純粋関数**にまとめ、UIやDBから独立させる
  （単体テスト対象。`shift_income`・月間サマリーはここ）。
- **データ取得・変更は `lib/db`** に集約。Server Components / Server Actions からのみ呼ぶ。
- **検証は `lib/validation`** の Zod スキーマで一元化。フォームとサーバー双方で再利用。

## API方針

- 不要な REST API を量産しない。
- 変更系（作成/編集/削除）は **Server Actions** を基本とする。
- 取得系は Server Components で `lib/db` の query を直接呼ぶ。
- Route Handlers は本当に必要な場合のみ最小限で作る（MVPでは原則不要）。

## Supabaseクライアント構成

`@supabase/ssr` を用い、用途別にクライアントを分ける（着手時に最新の推奨APIを確認）。

```
lib/supabase/
  server.ts       # Server Components / Server Actions 用（cookieベース）
  client.ts       # クライアントコンポーネント用（必要な場合のみ）
  middleware.ts   # セッション更新用ヘルパー（middleware.ts から利用）
```

- `middleware.ts`（ルート）でセッションを維持し、未認証は `/login` へリダイレクト。
- 環境変数: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`（詳細 `SETUP.md`）。
- service role キーはクライアントに絶対に出さない。MVPでは原則使用しない（RLSで完結）。

## ディレクトリ構成

```
/app
  /(auth)
    /login/page.tsx
    /signup/page.tsx
  /(app)
    /page.tsx                # ホーム（サマリー＋カレンダー＋選択日詳細）
    /settings/page.tsx       # 月初残高など（最小・任意）
  /layout.tsx
  /globals.css
/components
  /ui                        # shadcn/ui
  /calendar                  # カレンダー、日付セル
  /summary                   # 月間サマリー
  /day-detail                # 選択日詳細（Bottom Sheet/パネル）
  /forms                     # 予定/シフト/支出/収入フォーム
/lib
  /supabase                  # server.ts / client.ts / middleware.ts
  /db                        # queries.ts / mutations.ts（種別ごとに分割可）
  /domain                    # payroll.ts（給与）/ summary.ts（集計）/ date.ts
  /validation                # zod スキーマ（event/shift/expense/income/settings）
  /utils                     # フォーマッタ（通貨・時間）など
/types                       # 共有型（DB行型・ドメイン型）
/supabase
  /migrations                # SQL マイグレーション
  /policies                  # RLS（migrations に含めてもよい）
/docs                        # 本ドキュメント群
middleware.ts                # セッション維持・認証ガード
```

## 状態管理

- グローバル状態ライブラリは導入しない（MVPでは不要）。
- サーバー状態は Server Components の取得＋ Server Action 後の `revalidatePath` で再取得。
- 選択中の日付・表示中の月などのUI状態は URL クエリ or ローカル state で管理。

## エラーハンドリング

- Server Action は `{ ok: true } | { ok: false, error }` 形式の戻り値を基本とし、UIでトースト/インライン表示。
- Zod 検証エラーはフォームのフィールドエラーへマッピング。

## 拡張性への配慮

- 集計を `lib/domain` に隔離し、将来の指標追加（固定費など）に強くする。
- テーブルを安易に統合せず種別ごとに分け、将来の機能追加（習慣/健康/学習/タスク）に対応しやすくする。
- 所有モデルは MVP では `user_id` 単一。将来の共有に備え、所有判定ロジックを一箇所（RLS＋db層）に集約する。
