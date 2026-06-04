-- Lifebox ローカル開発用シード（local only / 本番では使わない）
--
-- `supabase db reset` 実行時に自動適用される（config.toml の db.seed）。
-- デモユーザーを1人作成し、当月のサンプルデータを投入する。
-- 認証情報: demo@example.com / password123
--
-- 注: auth.users への直接 INSERT は GoTrue のバージョンで必要カラムが変わり得る。
--     ログインできない場合は Supabase Studio からユーザーを作成し、
--     下記 user_id を差し替えて本ファイルのデータ部分のみ実行すること。

do $$
declare
  demo_id uuid := '00000000-0000-0000-0000-0000000000aa';
  m_start date := date_trunc('month', now())::date;
begin
  -- デモユーザー（既に存在すればスキップ）
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data
  )
  values (
    '00000000-0000-0000-0000-000000000000', demo_id, 'authenticated', 'authenticated',
    'demo@example.com', crypt('password123', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}', '{"display_name":"デモユーザー"}'
  )
  on conflict (id) do nothing;

  -- profiles はトリガーで自動作成される想定だが、念のため担保
  insert into public.profiles (id, display_name)
  values (demo_id, 'デモユーザー')
  on conflict (id) do nothing;

  -- 月初残高
  insert into public.monthly_settings (user_id, month_start, opening_balance_yen)
  values (demo_id, m_start, 120000)
  on conflict (user_id, month_start) do nothing;

  -- 予定
  insert into public.events (user_id, title, description, category, start_at, end_at)
  values
    (demo_id, 'LOVOT 散歩', null, 'hobby', m_start + 3 + time '10:00', m_start + 3 + time '11:00'),
    (demo_id, '大学 講義', null, 'school', m_start + 4 + time '09:00', m_start + 4 + time '12:00');

  -- シフト（給与は shifts から算出。incomes には複製しない）
  insert into public.shifts (user_id, workplace, start_at, end_at, break_minutes, hourly_wage_yen, status)
  values
    (demo_id, 'カフェ', m_start + 3 + time '13:00', m_start + 3 + time '18:00', 30, 1100, 'planned'),
    (demo_id, 'カフェ', m_start + 10 + time '09:00', m_start + 10 + time '17:00', 60, 1100, 'planned');

  -- 手入力収入
  insert into public.incomes (user_id, amount_yen, memo, received_on, status)
  values (demo_id, 30000, 'お小遣い', m_start + 5, 'planned');

  -- 支出
  insert into public.expenses (user_id, amount_yen, category, memo, spent_on, status)
  values
    (demo_id, 1200, 'food', 'ランチ', m_start + 3, 'actual'),
    (demo_id, 9600, 'shopping', '服', m_start + 6, 'planned');
end $$;
