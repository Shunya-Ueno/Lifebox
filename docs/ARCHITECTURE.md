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

### 採用バージョン（2026-06-04 バックエンド基盤実装時の安定版）

パッケージマネージャーは **npm**（lockfile が無かったため）。

| パッケージ | バージョン | 備考 |
|---|---|---|
| next | ^16.2.7 | App Router / Turbopack |
| react / react-dom | ^19.2.7 | |
| typescript | ^6.0.3 | `baseUrl` は非推奨のため未使用（`paths` のみ） |
| tailwindcss | ^4.3.0 | CSS-first（`@import "tailwindcss"` + `@tailwindcss/postcss`） |
| @supabase/ssr / supabase-js | ^0.10.3 / ^2.107.0 | |
| zod | ^4.4.3 | `z.iso.datetime` / `z.iso.date` |
| react-hook-form / @hookform/resolvers | ^7.77.0 / ^5.4.0 | フォーム（UI フェーズで使用） |
| eslint | ^9.39.4 | **9系に固定**（ESLint 10 は eslint-config-next 16 同梱プラグインと非互換。DECISIONS 参照） |
| vitest | ^4.1.8 | 単体テスト |
| @radix-ui/* | dialog/select/dropdown-menu/tabs/label/slot/alert-dialog | shadcn 互換UIの素 |
| class-variance-authority / clsx / tailwind-merge | — | `cn()` とバリアント |
| lucide-react | ^1.17.0 | アイコン |
| sonner | ^2.0.7 | トースト通知 |

> UI は shadcn/ui の規約に沿って `src/components/ui` に手動ベンダリング（レジストリCLIがネットワーク遮断のため）。詳細は DECISIONS.md。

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

`@supabase/ssr` を用い、用途別にクライアントを分ける。いずれも **anon key のみ** 使用。

```
src/lib/supabase/
  server.ts       # Server Components / Server Actions 用（cookieベース）
  client.ts       # クライアントコンポーネント用
  middleware.ts   # updateSession（root middleware.ts から利用）
```

- ルート `middleware.ts` が `updateSession` を呼び、セッション cookie を更新しつつ
  未認証は `/login`、認証済みが `/login`・`/signup` に来たら `/` へリダイレクト。
- 環境変数は `src/lib/env.ts` が Zod で検証（`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`）。
- **service_role キーはクライアントに絶対に出さない。** MVP のアプリ実行では使用しない（RLS で完結）。

## ディレクトリ構成（実装済み）

feature 単位でデータアクセス・ロジックをまとめる。

```
src/
  app/
    (auth)/login/page.tsx
    (auth)/signup/page.tsx
    (app)/page.tsx              # 保護されたホーム（当月サマリー表示）
    layout.tsx
    globals.css
  features/
    auth/         queries.ts (getUser/Session/requireUser), actions.ts (login/signUp/logout), AuthForm.tsx
    calendar/     calc.ts(+test) / CalendarGrid.tsx / DayDetailSheet.tsx / HomeClient.tsx / types.ts
    events/       queries.ts / mutations.ts / actions.ts / EventFormDialog.tsx
    shifts/       queries.ts / mutations.ts / actions.ts / calc.ts(+calc.test/preview.test) / ShiftFormDialog.tsx
    expenses/     queries.ts / mutations.ts / actions.ts / ExpenseFormDialog.tsx
    incomes/      queries.ts / mutations.ts / actions.ts / IncomeFormDialog.tsx
    profile/      queries.ts / actions.ts / ProfileFormDialog.tsx
    forms/        field.tsx / DeleteConfirm.tsx
    monthly-summary/
                  calc.ts(+calc.test.ts)   # 集計（純粋関数）
                  month-range.ts           # 月範囲ヘルパー
                  queries.ts               # 月データ取得→集計
                  settings.ts              # monthly_settings 取得/upsert
                  actions.ts / SummaryBar.tsx / MonthlySettingFormDialog.tsx
  components/ui/  # shadcn 互換プリミティブ（button/card/dialog/sheet/select/...）
  lib/
    supabase/     server.ts / client.ts / middleware.ts
    validation/   index.ts                 # Zod スキーマ（event/shift/expense/income/setting/credentials）
    env.ts                                  # 環境変数検証
    format.ts                               # 通貨・時間フォーマッタ
  types/
    database.types.ts                       # DB 型（Supabase CLI 生成 or 手書き）
middleware.ts                               # セッション維持・認証ガード
supabase/
  config.toml
  migrations/0001_init.sql                  # テーブル・制約・index・RLS・トリガー
```

> 集計・給与計算は純粋関数（`*/calc.ts`）に隔離し、DB に依存させない（テスト容易）。
> 将来 shadcn/ui のコンポーネントは `src/components/ui` に追加する（UI フェーズ）。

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
