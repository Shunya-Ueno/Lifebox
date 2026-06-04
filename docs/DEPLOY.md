# DEPLOY.md — デプロイ手順（Vercel + Supabase）

Lifebox を Vercel（フロント）＋ Supabase（DB/Auth）で公開する手順。
実際の secret はコミットしない。

## 0. 全体像

```
[ブラウザ] ── HTTPS ──> [Vercel: Next.js (App Router / Server Actions)]
                              │  anon key + cookie セッション
                              ▼
                     [Supabase: Auth + PostgreSQL + RLS]
```

- 認可は RLS で行う。アプリは anon key のみ使用し、`service_role` キーは使わない。

## 1. Supabase 側の設定

1. **プロジェクト作成**（region は利用者に近い場所）。
2. **マイグレーション適用**（`supabase/migrations/0001_init.sql`）:
   ```bash
   npx supabase link --project-ref <PROJECT_REF>
   npx supabase db push
   ```
   - 6テーブル・制約・index・RLS・`updated_at` トリガー・プロフィール自動作成トリガーが入る。
3. **RLS 確認**: 全テーブルで RLS が有効、ポリシーが `auth.uid() = user_id`（profiles は `= id`）であること。
4. **Auth 設定**:
   - Email/Password を有効化。
   - 開発初期はメール確認をオフにすると検証が楽（本番は方針に応じて設定）。
   - Site URL / Redirect URLs に本番 Vercel ドメインを登録。
5. **キー取得**: Project Settings → API から
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. **seed（任意）**: 本番に demo データは入れない。`supabase/seed.sql` はローカル専用。

## 2. Vercel 側の設定

1. リポジトリを Vercel に Import。
2. Framework: **Next.js**（自動検出）。Build: `next build`（既定）。
3. **環境変数**（Production / Preview 両方）:
   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
4. Deploy 実行。
5. デプロイ後、Supabase の Auth → URL Configuration に本番ドメインを反映。

## 3. デプロイ前チェック（ローカル）

```bash
npm run lint
npm run typecheck
npm test
npm run build      # .env.local に NEXT_PUBLIC_SUPABASE_* が必要
```

## 4. 型生成（CI/ローカル運用）

スキーマ変更時は型を再生成し、`src/types/database.types.ts` を更新してコミット:

```bash
# ローカル DB から
npm run db:types
# もしくはリモートプロジェクトから
npx supabase gen types typescript --project-id <PROJECT_REF> > src/types/database.types.ts
```

## 5. 人間が用意する必要があるもの（チェックリスト）

- [ ] Supabase プロジェクト（URL / anon key）
- [ ] Supabase で Email/Password 認証を有効化
- [ ] Supabase に migration 適用（`db push`）
- [ ] Vercel プロジェクト作成 + リポジトリ接続
- [ ] Vercel に環境変数 2 つを設定
- [ ] Supabase の Site URL / Redirect URLs に本番ドメインを登録

> これらは外部サービスの認証情報・コンソール操作が必要なため、コード側では完了できない。

## 6. ロールバック / 運用メモ

- マイグレーションは追記方式（`000X_*.sql`）。破壊的変更時は新規ファイルで前進。
- 障害切り分け: まず Vercel のログ → Supabase のログ → RLS ポリシーの順で確認。
