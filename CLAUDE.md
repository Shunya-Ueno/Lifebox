# CLAUDE.md

このファイルは、今後のすべての Claude Code セッションが最初に参照する正本（Source of Truth）です。
迷ったら、このファイルと `docs/` 配下のドキュメントに従ってください。

---

## 1. プロダクト思想

**Lifebox** は、人生における「時間」と「お金」を一元管理する生活管理アプリです。

最重要思想:

> **時間 ＞ お金**

- お金は、労働に使った「時間」から生まれる。
- 予定は、将来使う「時間」である。
- 支出は、過去または未来の労働時間を消費する行為である。

したがって、一般的な家計簿のように「金額一覧」を中心に置かず、
**カレンダーを中心としたUI**を構築する。

生活は次のように連続している。この連続性をカレンダー上で表現する。

```
予定 → 時間消費 → 労働 → 収入 → 支出 → 生活
```

詳細は `docs/PRODUCT.md` を参照。

---

## 2. MVPの範囲

MVPで実装するもの:

- 認証（Sign up / Login / Logout）
- カレンダー（月表示 / 前月・翌月移動 / 今日へ戻る / 日付選択 / 日別簡易表示）
- 予定（events）の CRUD
- シフト（shifts）の CRUD ＋ 給与の自動計算
- 支出（expenses）の CRUD（予定支出／確定支出の区別）
- 手入力収入（incomes）の CRUD（予定収入／確定収入の区別）
- 月間設定（monthly_settings：月初残高）
- 月間サマリー（集計値として算出。保存しない）

詳細は `docs/MVP_SCOPE.md` を参照。

---

## 3. MVPで実装しない項目（厳守）

以下は **絶対に実装しない**:

- 家族共有 / カップル共有
- Google Calendar 同期 / TimeTree 同期
- 銀行口座連携 / クレジットカード連携
- AI機能 / チャット機能 / 通知機能
- 複雑な統計分析 / 資産運用管理 / サブスク自動検出

将来拡張の「候補」は `docs/MVP_SCOPE.md` に記載。MVPでは作り込まないが、拡張しやすい構造にする。

---

## 4. 技術スタック

- Next.js（App Router）
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase Auth
- Supabase PostgreSQL
- Supabase Row Level Security（RLS）
- Zod（バリデーション）
- React Hook Form（フォーム）
- Vercel（デプロイ）

> 新規実装に着手する際は、各パッケージの **現在の安定版** を確認してから採用すること。
> 既存の `package.json` / lockfile / 設定がある場合は、理由なくパッケージマネージャーや依存関係を変更しないこと。

詳細は `docs/ARCHITECTURE.md` と `docs/SETUP.md` を参照。

---

## 5. ディレクトリ方針

`src/` 配下に置き、データアクセス・ロジックは **feature 単位** でまとめる。

```
src/
  app/                  # Next.js App Router（(auth) / (app) / layout / globals.css）
  features/             # 機能単位（auth / events / shifts / expenses / incomes / monthly-summary）
    <feature>/          #   queries.ts（取得） / mutations.ts（変更） / calc.ts（純粋関数）
  lib/
    supabase/           # クライアント（server / client / middleware）
    validation/         # Zod スキーマ
    env.ts              # 環境変数検証 / format.ts
  types/                # 共有型（database.types.ts）
middleware.ts           # セッション維持・認証ガード
supabase/migrations/    # マイグレーション・RLS・トリガー（SQL）
docs/                   # 本ドキュメント群
```

**UIコンポーネントから直接、複雑なDBアクセスを書かない。**
データ取得は各 feature の `queries.ts` / `mutations.ts`、集計・給与計算は `calc.ts`（純粋関数）に分離する。

詳細は `docs/ARCHITECTURE.md` を参照。

---

## 6. DB設計の原則

- テーブル: `profiles`, `events`, `shifts`, `expenses`, `incomes`, `monthly_settings`
- `public.users` のような独自ユーザーテーブルは **作らない**。
  ユーザーの正本は Supabase Auth の `auth.users`。プロフィール情報は `profiles`（`auth.users.id` を主キー参照）。
- `monthly_summary` は **保存しない**。元データから集計値として都度算出する（元データとの不整合を避けるため）。

詳細は `docs/DATA_MODEL.md` を参照。

---

## 7. RLS（Row Level Security）ルール — 厳守

- **すべてのユーザーデータテーブル**（`profiles`, `events`, `shifts`, `expenses`, `incomes`, `monthly_settings`）に RLS を有効化する。
- 各テーブルに `user_id`（`auth.users.id` 参照）を持たせ、`auth.uid() = user_id` を満たす行のみ select / insert / update / delete を許可する。
- RLSを無効化したまま機能を追加しない。新規テーブルを作る場合は必ず RLS ポリシーをセットで定義する。

---

## 8. シフト給与をincomesへ複製しないルール — 厳守

- シフトから算出した給与を `incomes` テーブルへ **複製・保存しない**。
- 理由: シフトを編集・削除した際に、給与情報との同期漏れや二重登録が発生するため。
- **シフトは、シフト給与予測の唯一の情報源（Single Source of Truth）** とする。
- `incomes` には **手入力収入のみ** を保存する。
- 月間予測収入 = `shifts` から計算した給与予測 ＋ `incomes` に登録された手入力収入。

---

## 9. 計算式（正本）

### シフト給与（shift_income）

```
net_minutes  = max(0, worked_minutes - break_minutes)
shift_income = floor( (net_minutes / 60) * hourly_wage_yen )
```

**端数処理ルール:**
- 計算は浮動小数で行い、**最終結果を 1円未満切り捨て（floor）** して整数円にする。
- 切り捨ては「給与1件ごと」に適用する（合算前に各シフトを整数円化してから合計する）。
- 理由: 予測値として過大表示を避ける保守的な丸め。確定給与の端数規則は事業所ごとに異なるため、MVPでは予測の一貫性を優先し floor で統一する。

### 月間予測収入（projected_income）

```
projected_income = Σ(各シフトの shift_income) + Σ(incomes の手入力収入額)
```

### 月間予測支出（projected_expense）

```
projected_expense = Σ(expenses の支出額)   # 予定支出・確定支出の両方を含む
```

### 月間予測収支（projected_net_cashflow）

```
projected_net_cashflow = projected_income - projected_expense
```

### 月末予測残高（projected_month_end_balance）

```
projected_month_end_balance = opening_balance + projected_income - projected_expense
```

- `opening_balance`（月初残高）は `monthly_settings` から取得。未設定なら 0 とみなす。

計算式の詳細・前提は `docs/DATA_MODEL.md` を参照。

---

## 10. 実装後に必ず実行する検証コマンド

アプリケーションコードを変更したら、コミット前に以下を実行し、すべて通すこと:

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit（無ければ npx tsc --noEmit）
npm run build       # 本番ビルドが通ること
npm test            # テストが存在する場合
```

> パッケージマネージャーが `pnpm` / `yarn` の場合は lockfile に合わせて読み替える。
> スクリプトが未定義の場合は、対応する CLI を直接実行する（例: `npx tsc --noEmit`）。
> 詳細は `docs/QA_CHECKLIST.md` を参照。

---

## 11. ドキュメント更新ルール

- 設計上の意思決定を変更・追加したら、`docs/DECISIONS.md` に追記する（日付・背景・結論）。
- データモデルを変更したら `docs/DATA_MODEL.md` と該当マイグレーションを更新する。
- スコープを変更したら `docs/MVP_SCOPE.md` と本ファイルの該当箇所を更新する。
- ドキュメントとコードが矛盾した場合は、まずドキュメントを正とし、必要なら相談のうえドキュメントを更新する。

---

## 12. 不明点があっても前進するルール

- 仕様に曖昧さがあっても、**MVPとして妥当な仮定を置いて前進する**。
- 置いた仮定は `docs/DECISIONS.md` に「仮定（Assumption）」として明記する。
- ただし次の場合は **作業を止めて明確に報告する**:
  - **外部サービスの認証情報（Supabase の URL / キー、Vercel トークン等）が必要なとき**。
  - データを破壊する恐れのある不可逆操作が必要なとき。

---

## 13. 現状

- **バックエンド基盤 ＋ フロントエンド（MVP）を実装済み**（2026-06-04）。
  - Next.js 16 / React 19 / TS 6 / Tailwind 4 / Zod 4 / RHF（pm: npm、ESLint は 9系に固定）。
  - DB マイグレーション `supabase/migrations/0001_init.sql`（6テーブル・制約・index・RLS・トリガー）＋ ローカル用 `supabase/seed.sql`。
  - Supabase クライアント（server/client/middleware）・認証（signUp/login/logout・ルート保護）・環境変数検証。
  - feature 単位のデータアクセス層 ＋ Server Actions、Zod バリデーション、給与計算・月間サマリー集計（純粋関数）。
  - **フロントエンド**: ログイン後ホーム＝月間カレンダー（自作）。コンパクト月間サマリー、日別詳細（Bottom Sheet/サイドパネル）、
    予定/シフト/支出/収入の CRUD フォーム（シフトはリアルタイム給与プレビュー）、月初残高設定、表示名変更、FAB 追加メニュー。
    shadcn/ui 互換コンポーネントを `src/components/ui` に手動ベンダリング（Radix + Tailwind v4 トークン）。トースト/Skeleton/空状態/削除確認あり。
  - 単体テスト 32件。`lint` / `typecheck` / `test` / `build` 通過。スモークテスト（`scripts/smoke.mjs`）で認証ガードを確認。
- **未実行**: ローカル Supabase 起動・migration 適用・型自動生成・認証後の E2E（Docker レジストリがネットワーク遮断のため）。
  Docker 可能な環境で `npm run db:start` → `npm run db:reset` → `npm run db:types` を実行すること（`docs/SETUP.md`）。
- デプロイ手順は `docs/DEPLOY.md`。次の拡張候補は `docs/IMPLEMENTATION_PLAN.md` 末尾を参照。
