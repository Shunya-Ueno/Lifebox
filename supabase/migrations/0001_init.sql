-- Lifebox 初期スキーマ
-- 設計の正本: docs/DATA_MODEL.md / CLAUDE.md
--
-- 原則:
--   * ユーザーの正本は auth.users。public.users は作らない。
--   * 全ユーザーデータテーブルで RLS を有効化し、自分の行のみ操作可能にする。
--   * シフト給与は shifts から算出し、incomes へ複製しない（incomes は手入力収入専用）。
--   * monthly_summary テーブルは作らない（集計値は都度算出する）。
--   * 金額はすべて整数の円(JPY)。

-- =====================================================================
-- 0. 共通: updated_at 自動更新トリガー関数
-- =====================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- 1. profiles （auth.users と 1:1。id = auth.users.id）
-- =====================================================================
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- サインアップ時に profiles 行を自動作成
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', null))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- 2. events （予定）
-- =====================================================================
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  description text,
  category    text not null default 'other'
                check (category in ('school','work','hobby','date','shopping','other')),
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint events_time_order check (end_at > start_at)
);

create index if not exists events_user_start_at_idx
  on public.events (user_id, start_at);

create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 3. shifts （シフト。給与予測の唯一の情報源）
-- =====================================================================
create table if not exists public.shifts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  workplace       text not null,
  start_at        timestamptz not null,
  end_at          timestamptz not null,
  break_minutes   integer not null default 0,
  hourly_wage_yen integer not null,
  status          text not null default 'planned'
                    check (status in ('planned','completed','cancelled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint shifts_time_order check (end_at > start_at),
  constraint shifts_break_minutes_nonneg check (break_minutes >= 0),
  constraint shifts_hourly_wage_nonneg check (hourly_wage_yen >= 0)
);

create index if not exists shifts_user_start_at_idx
  on public.shifts (user_id, start_at);

create trigger shifts_set_updated_at
  before update on public.shifts
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 4. expenses （支出）
-- =====================================================================
create table if not exists public.expenses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  amount_yen integer not null,
  category   text not null default 'other'
               check (category in
                 ('food','transport','entertainment','study','medical',
                  'shopping','housing','utilities','other')),
  memo       text,
  spent_on   date not null,
  status     text not null default 'planned'
               check (status in ('planned','actual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expenses_amount_positive check (amount_yen > 0)
);

create index if not exists expenses_user_spent_on_idx
  on public.expenses (user_id, spent_on);

create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 5. incomes （手入力収入専用。シフト給与は保存しない）
-- =====================================================================
create table if not exists public.incomes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  amount_yen  integer not null,
  memo        text,
  received_on date not null,
  status      text not null default 'planned'
                check (status in ('planned','actual')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint incomes_amount_positive check (amount_yen > 0)
);

create index if not exists incomes_user_received_on_idx
  on public.incomes (user_id, received_on);

create trigger incomes_set_updated_at
  before update on public.incomes
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 6. monthly_settings （月初残高。月ごとに一意）
-- =====================================================================
create table if not exists public.monthly_settings (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  month_start         date not null,
  opening_balance_yen integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- month_start は必ず月初日（1日）であること
  constraint monthly_settings_month_start_is_first
    check (date_trunc('month', month_start)::date = month_start),
  constraint monthly_settings_user_month_unique unique (user_id, month_start)
);

create index if not exists monthly_settings_user_month_idx
  on public.monthly_settings (user_id, month_start);

create trigger monthly_settings_set_updated_at
  before update on public.monthly_settings
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 7. RLS（全ユーザーデータテーブルで有効化）
-- =====================================================================
alter table public.profiles         enable row level security;
alter table public.events           enable row level security;
alter table public.shifts           enable row level security;
alter table public.expenses         enable row level security;
alter table public.incomes          enable row level security;
alter table public.monthly_settings enable row level security;

-- profiles （所有判定は id = auth.uid()）
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- events
create policy "events_select_own" on public.events
  for select using (auth.uid() = user_id);
create policy "events_insert_own" on public.events
  for insert with check (auth.uid() = user_id);
create policy "events_update_own" on public.events
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "events_delete_own" on public.events
  for delete using (auth.uid() = user_id);

-- shifts
create policy "shifts_select_own" on public.shifts
  for select using (auth.uid() = user_id);
create policy "shifts_insert_own" on public.shifts
  for insert with check (auth.uid() = user_id);
create policy "shifts_update_own" on public.shifts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "shifts_delete_own" on public.shifts
  for delete using (auth.uid() = user_id);

-- expenses
create policy "expenses_select_own" on public.expenses
  for select using (auth.uid() = user_id);
create policy "expenses_insert_own" on public.expenses
  for insert with check (auth.uid() = user_id);
create policy "expenses_update_own" on public.expenses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "expenses_delete_own" on public.expenses
  for delete using (auth.uid() = user_id);

-- incomes
create policy "incomes_select_own" on public.incomes
  for select using (auth.uid() = user_id);
create policy "incomes_insert_own" on public.incomes
  for insert with check (auth.uid() = user_id);
create policy "incomes_update_own" on public.incomes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "incomes_delete_own" on public.incomes
  for delete using (auth.uid() = user_id);

-- monthly_settings
create policy "monthly_settings_select_own" on public.monthly_settings
  for select using (auth.uid() = user_id);
create policy "monthly_settings_insert_own" on public.monthly_settings
  for insert with check (auth.uid() = user_id);
create policy "monthly_settings_update_own" on public.monthly_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "monthly_settings_delete_own" on public.monthly_settings
  for delete using (auth.uid() = user_id);
