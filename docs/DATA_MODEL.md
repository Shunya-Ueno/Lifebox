# DATA_MODEL.md — データ設計

DBは Supabase PostgreSQL。すべてのユーザーデータテーブルに RLS を適用する。
正本のマイグレーションは `supabase/migrations/0001_init.sql`。本ドキュメントと SQL を常に同期させること。

## 0. 設計原則

- ユーザーの正本は **Supabase Auth の `auth.users`**。`public.users` は作らない。
- プロフィールは `profiles`（`id` = `auth.users.id`）。
- すべてのユーザーデータテーブルに `user_id uuid`（`auth.users.id` 参照, `on delete cascade`）を持たせる。
- **`monthly_summary` テーブルは作らない**（集計値は都度算出。元データとの不整合回避）。
- **シフト給与を `incomes` に複製しない**。シフトは給与予測の唯一の情報源。`incomes` は手入力収入専用。
- 金額は整数の **円（JPY）**。`integer` で保持。小数を持たない。
- `events` / `shifts` の開始・終了は **`timestamptz` の `start_at` / `end_at`**（`end_at > start_at` を CHECK で保証）。
- `expenses` / `incomes` の発生日は **`date`**（`spent_on` / `received_on`）。
- カテゴリ・ステータスは **CHECK 制約付き `text`**（PostgreSQL enum 型は使わない。値追加の容易さを優先）。
- 監査用に各テーブルへ `created_at` / `updated_at`（`timestamptz` default `now()`）。`updated_at` はトリガーで自動更新。

## 1. profiles

`auth.users` と 1:1。`id = auth.users.id`。

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, references auth.users(id) on delete cascade | ユーザーID |
| display_name | text | null可 | 表示名 |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- サインアップ時にトリガー `on_auth_user_created`（`handle_new_user`）で `profiles` を自動作成。

## 2. events（予定）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, FK auth.users(id) cascade | 所有者 |
| title | text | not null | タイトル |
| description | text | null可 | 説明 |
| category | text | not null default 'other', CHECK in (school, work, hobby, date, shopping, other) | 種別 |
| start_at | timestamptz | not null | 開始 |
| end_at | timestamptz | not null | 終了 |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- CHECK: `end_at > start_at`（`events_time_order`）。
- INDEX: `events(user_id, start_at)`。

## 3. shifts（シフト）— 給与予測の唯一の情報源

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, FK auth.users(id) cascade | 所有者 |
| workplace | text | not null | 勤務先 |
| start_at | timestamptz | not null | 開始 |
| end_at | timestamptz | not null | 終了 |
| break_minutes | integer | not null default 0, CHECK >= 0 | 休憩（分） |
| hourly_wage_yen | integer | not null, CHECK >= 0 | 時給（円） |
| status | text | not null default 'planned', CHECK in (planned, completed, cancelled) | 状態 |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- CHECK: `end_at > start_at`、`break_minutes >= 0`、`hourly_wage_yen >= 0`。
- INDEX: `shifts(user_id, start_at)`。
- `shift_income` は **保存しない**。`start_at`/`end_at` から都度算出する。

### worked_minutes / shift_income の算出（`src/features/shifts/calc.ts`）
```
worked_minutes = max(0, floor((end_at - start_at) / 60秒))   # timestamptz 差。夜勤またぎも自然に計算
net_minutes    = max(0, worked_minutes - break_minutes)
shift_income   = floor( net_minutes / 60 * hourly_wage_yen )  # 1円未満切り捨て
```
**端数処理ルール:** floor を **シフト1件ごと** に適用してから合算する。整数演算（`Math.floor(net_minutes * wage / 60)`）で誤差回避。

## 4. expenses（支出）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, FK auth.users(id) cascade | 所有者 |
| amount_yen | integer | not null, CHECK > 0 | 金額（正の円） |
| category | text | not null default 'other', CHECK in (food, transport, entertainment, study, medical, shopping, housing, utilities, other) | カテゴリ |
| memo | text | null可 | メモ |
| spent_on | date | not null | 支出日（集計基準） |
| status | text | not null default 'planned', CHECK in (planned, actual) | 予定/実績 |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- INDEX: `expenses(user_id, spent_on)`。
- `projected_expense` は planned/actual の両方を含む。

## 5. incomes（手入力収入）— シフト給与は含めない

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, FK auth.users(id) cascade | 所有者 |
| amount_yen | integer | not null, CHECK > 0 | 金額（正の円） |
| memo | text | null可 | メモ |
| received_on | date | not null | 収入日（集計基準） |
| status | text | not null default 'planned', CHECK in (planned, actual) | 予定/実績 |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- INDEX: `incomes(user_id, received_on)`。
- **シフト由来の給与をここに入れない。** 手入力収入のみ。

## 6. monthly_settings（月間設定）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, FK auth.users(id) cascade | 所有者 |
| month_start | date | not null, CHECK date_trunc('month', month_start)=month_start | 対象月（月初日 YYYY-MM-01） |
| opening_balance_yen | integer | not null default 0 | 月初残高（円） |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

- UNIQUE: `(user_id, month_start)`。
- INDEX: `monthly_settings(user_id, month_start)`。
- 未設定の月は `opening_balance_yen = 0` とみなす。

## 7. 集計（保存しない・算出のみ）

`src/features/monthly-summary/calc.ts`（純粋関数）＋ `queries.ts`（月データ取得→算出）。

```
# 対象月に属する行を抽出（events/shifts は start_at、expenses は spent_on、incomes は received_on 基準）
# cancelled シフトは除外する

shift_income_yen            = Σ floor(net_minutes_i / 60 * hourly_wage_i)   # cancelled除外・件ごとfloor
manual_income_yen           = Σ incomes.amount_yen                          # 手入力収入のみ
projected_income_yen        = shift_income_yen + manual_income_yen
projected_expense_yen       = Σ expenses.amount_yen
projected_net_cashflow_yen  = projected_income_yen - projected_expense_yen
opening_balance_yen         = monthly_settings.opening_balance_yen (なければ 0)
projected_month_end_balance_yen
                            = opening_balance_yen + projected_income_yen - projected_expense_yen

working_minutes             = Σ net_minutes_i        # cancelled除外・休憩控除後の実働
shifts_count                = cancelled を除いたシフト件数
```

> 月範囲の境界生成は `src/features/monthly-summary/month-range.ts`（MVP では UTC 基準）。

## 8. RLSポリシー（全テーブル共通）

各テーブルで RLS を有効化し、所有者のみ操作可能（`supabase/migrations/0001_init.sql` に実装）。

```sql
alter table <table> enable row level security;
-- select / insert / update / delete それぞれに auth.uid() = user_id を要求
```

- `profiles` のみ `auth.uid() = id`（user_id ではなく id）。
- service_role キーはブラウザへ公開しない（アプリは anon key のみ。RLS で完結）。

## 9. ER概要

```
auth.users (Supabase Auth)
   │ 1
   ├── 1 profiles            (id = auth.users.id)
   ├── N events              (user_id)  start_at/end_at timestamptz
   ├── N shifts              (user_id)  ← 給与予測の唯一の情報源
   ├── N expenses            (user_id)  spent_on date
   ├── N incomes             (user_id)  ← 手入力収入のみ / received_on date
   └── N monthly_settings    (user_id, unique per month_start)
```
