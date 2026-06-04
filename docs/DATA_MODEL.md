# DATA_MODEL.md — データ設計

DBは Supabase PostgreSQL。すべてのユーザーデータテーブルに RLS を適用する。

## 0. 設計原則

- ユーザーの正本は **Supabase Auth の `auth.users`**。`public.users` は作らない。
- プロフィールは `profiles`（`id` = `auth.users.id`）。
- すべてのユーザーデータテーブルに `user_id uuid`（`auth.users.id` 参照）を持たせる。
- **`monthly_summary` テーブルは作らない**（集計値は都度算出。元データとの不整合回避）。
- **シフト給与を `incomes` に複製しない**。シフトは給与予測の唯一の情報源。
- 金額は整数の **円（JPY）**。`integer`（必要なら `bigint`）で保持。小数を持たない。
- 時刻はタイムゾーンの扱いを単純化するため、MVPでは「日付＋ローカル時刻」を基本とする（後述）。
- 監査用に各テーブルへ `created_at` / `updated_at`（`timestamptz`, default `now()`）。

### タイムゾーン方針（MVP）
- アプリは単一ユーザーの個人利用前提。日本時間（JST）を想定。
- `events` / `shifts` の「日付」は `date` 型で保持し、集計（月の所属判定）は **この `date`** を基準にする。
- 時刻（開始/終了）は `time`（タイムゾーンなし）で保持。日付をまたぐ夜勤は「終了 < 開始」で翌日にまたいだとみなして勤務分を計算する（`DECISIONS.md` 参照）。
- これによりタイムゾーン変換による「月のズレ」を避ける。将来 `timestamptz` へ移行可能な構造に留める。

## 1. profiles

ユーザーの表示用プロフィール。`auth.users` と1対1。

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, references auth.users(id) on delete cascade | ユーザーID（= auth.users.id） |
| display_name | text | null可 | 表示名 |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- サインアップ時にトリガー（`auth.users` への insert）で `profiles` 行を自動作成することを推奨（`DECISIONS.md`/`SETUP.md`）。

## 2. events（予定）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, references auth.users(id) on delete cascade | 所有者 |
| title | text | not null | 予定タイトル |
| event_date | date | not null | 予定日（集計の基準） |
| start_time | time | null可 | 開始時刻 |
| end_time | time | null可 | 終了時刻 |
| note | text | null可 | メモ |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- 予定は金額に影響しない（時間のみ）。インデックス: `(user_id, event_date)`。

## 3. shifts（シフト）— 給与予測の唯一の情報源

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, references auth.users(id) on delete cascade | 所有者 |
| workplace_name | text | null可 | 勤務先名 |
| shift_date | date | not null | 勤務日（集計の基準） |
| start_time | time | not null | 開始時刻 |
| end_time | time | not null | 終了時刻 |
| break_minutes | integer | not null, default 0, check >= 0 | 休憩（分） |
| hourly_wage_yen | integer | not null, check >= 0 | 時給（円） |
| note | text | null可 | メモ |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- `shift_income` は **保存しない**。`worked_minutes` も保存せず、`start_time`/`end_time` から算出する。
- インデックス: `(user_id, shift_date)`。

### worked_minutes の算出
```
worked_minutes =
  end_time >= start_time
    ? (end_time - start_time) を分換算
    : (end_time + 24:00 - start_time) を分換算   # 日付またぎ（夜勤）
```

### shift_income の算出（端数処理ルール）
```
net_minutes  = max(0, worked_minutes - break_minutes)
shift_income = floor( (net_minutes / 60) * hourly_wage_yen )   # 1円未満切り捨て
```
- 切り捨ては **シフト1件ごと** に適用してから合算する。
- 浮動小数誤差を避けるため、実装では分・時給とも整数で扱い、最後に floor する
  （例: `Math.floor(net_minutes * hourly_wage_yen / 60)`）。

## 4. expenses（支出）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, references auth.users(id) on delete cascade | 所有者 |
| title | text | not null | 内容 |
| expense_date | date | not null | 支出日（集計の基準） |
| amount_yen | integer | not null, check >= 0 | 金額（円・正の数で保持） |
| status | text | not null, check in ('planned','confirmed'), default 'planned' | 予定支出 / 確定支出 |
| category | text | null可 | カテゴリ（MVPは自由入力 or 簡易固定） |
| note | text | null可 | メモ |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- 金額は正の数で保持し、支出であることは「テーブル種別」と表示時の符号で表す。
- `projected_expense` は予定・確定の両方を含む（MVP方針）。
- インデックス: `(user_id, expense_date)`。

## 5. incomes（手入力収入）— シフト給与は含めない

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, references auth.users(id) on delete cascade | 所有者 |
| title | text | not null | 内容 |
| income_date | date | not null | 収入日（集計の基準） |
| amount_yen | integer | not null, check >= 0 | 金額（円） |
| status | text | not null, check in ('planned','confirmed'), default 'planned' | 予定収入 / 確定収入 |
| note | text | null可 | メモ |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- **シフト由来の給与をここに入れない。** 手入力収入のみ。
- インデックス: `(user_id, income_date)`。

## 6. monthly_settings（月間設定）

| カラム | 型 | 制約 / 既定 | 説明 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | |
| user_id | uuid | not null, references auth.users(id) on delete cascade | 所有者 |
| year | integer | not null | 対象年（例: 2026） |
| month | integer | not null, check between 1 and 12 | 対象月 |
| opening_balance_yen | integer | not null, default 0 | 月初残高（円） |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

- 一意制約: `unique(user_id, year, month)`。
- 未設定の月は `opening_balance_yen = 0` とみなす。
- 将来「前月の月末予測残高を翌月の月初残高に引き継ぐ」拡張余地があるが、MVPでは手動設定のみ。

## 7. 集計（保存しない・算出のみ）

対象月 `(year, month)` の集計（`lib/domain` に実装）:

```
# 対象月に属する行を date 基準で抽出

shift_income_total   = Σ floor(net_minutes_i / 60 * hourly_wage_i)        # 各シフト
manual_income_total  = Σ incomes.amount_yen                                # 当月の手入力収入
projected_income     = shift_income_total + manual_income_total
projected_expense    = Σ expenses.amount_yen                               # 当月（planned+confirmed）
projected_net_cashflow      = projected_income - projected_expense
opening_balance      = monthly_settings.opening_balance_yen (なければ 0)
projected_month_end_balance = opening_balance + projected_income - projected_expense

shift_count          = 当月の shifts 件数
worked_minutes_total = Σ max(0, worked_minutes_i - break_minutes_i)        # 労働時間（分）
worked_hours_display = worked_minutes_total / 60                            # 表示用（時間）
```

> 「労働時間」は休憩を除いた実働（`net_minutes` の合計）を採用する（給与計算と整合）。
> 表示は `H時間M分` 形式を推奨。

## 8. RLSポリシー（全テーブル共通の型）

各テーブルで RLS を有効化し、所有者のみ操作可能にする。

```sql
alter table <table> enable row level security;

create policy "<table>_select_own" on <table>
  for select using (auth.uid() = user_id);
create policy "<table>_insert_own" on <table>
  for insert with check (auth.uid() = user_id);
create policy "<table>_update_own" on <table>
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "<table>_delete_own" on <table>
  for delete using (auth.uid() = user_id);
```

`profiles` は `user_id` の代わりに `id` を使う（`auth.uid() = id`）。

## 9. ER概要

```
auth.users (Supabase Auth)
   │ 1
   ├── 1 profiles            (id = auth.users.id)
   ├── N events              (user_id)
   ├── N shifts              (user_id)   ← 給与予測の唯一の情報源
   ├── N expenses            (user_id)
   ├── N incomes             (user_id)   ← 手入力収入のみ
   └── N monthly_settings    (user_id, unique per year+month)
```
