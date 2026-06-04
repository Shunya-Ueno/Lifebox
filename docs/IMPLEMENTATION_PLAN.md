# IMPLEMENTATION_PLAN.md — 実装順序

各 Phase は「動く状態」を保ちながら積み上げる。Phase 完了ごとに `CLAUDE.md` の検証コマンド（lint / typecheck / build）を通す。

## Phase 0: プロジェクト基盤（足場）
- Next.js（App Router）＋ TypeScript（strict）プロジェクト作成。
- Tailwind CSS 導入、shadcn/ui 初期化。
- ESLint / Prettier / `typecheck` スクリプト整備。
- 環境変数のひな形（`.env.example`）作成（`SETUP.md` 参照）。
- ディレクトリ骨格（`lib/`, `components/`, `types/`, `supabase/`）作成。
- **完了条件:** `npm run lint` / `typecheck` / `build` が通る空アプリ。

## Phase 1: Supabase 接続とスキーマ
- Supabase クライアント（server/client/middleware）実装。
- マイグレーション作成: `profiles, events, shifts, expenses, incomes, monthly_settings`。
- 全テーブルに RLS ポリシー適用（`DATA_MODEL.md` 準拠）。
- `auth.users` → `profiles` 自動作成トリガー。
- 共有型（DB行型）を `types/` に定義。
- **完了条件:** ローカル/リモートでマイグレーション適用でき、RLSが有効。

## Phase 2: 認証
- `/signup`, `/login`, ログアウト。
- `middleware.ts` で未認証を `/login` へリダイレクト。
- 認証後に空のホーム（`/`）を表示。
- **完了条件:** サインアップ→ログイン→ログアウトが一通り動く。

## Phase 3: ドメインロジック（先に純粋関数）
- `lib/domain/payroll.ts`: `worked_minutes`, `shift_income`（floor 端数処理）。
- `lib/domain/summary.ts`: 月間サマリー集計（`DATA_MODEL.md §7`）。
- `lib/domain/date.ts`: 月の範囲・日付ユーティリティ。
- `lib/validation/*`: Zod スキーマ（event/shift/expense/income/settings）。
- 単体テストを付ける（端数・夜勤またぎ・空データ等）。
- **完了条件:** 計算ロジックがテストで保証される（DB不要）。

## Phase 4: データアクセス層
- `lib/db/queries.ts`: 月単位で events/shifts/expenses/incomes/monthly_settings を取得。
- `lib/db/mutations.ts`: 各エンティティの create/update/delete（Server Actions から利用）。
- すべて user スコープ（RLS前提）。
- **完了条件:** UIなしでも取得・変更ができる関数が揃う。

## Phase 5: カレンダー（主役）＋ 月間サマリー（読み取り）
- ホーム `/`: コンパクト月間サマリー → 月間カレンダー → 選択日詳細の骨格。
- 月表示 / 前月・翌月 / 今日へ戻る / 日付選択。
- 日付セルの簡易表示（予定ラベル・収入合計・支出合計）。
- サマリー上部表示（`summary.ts` を使用）。
- **完了条件:** 既存データが月カレンダーとサマリーに正しく反映される。

## Phase 6: 入力機能（CRUD）
順に実装（各種フォーム＋ Server Action ＋ 一覧/編集/削除）:
1. シフト（給与プレビュー付き）
2. 支出（予定/確定）
3. 手入力収入（予定/確定）
4. 予定（events）
- 選択日詳細からの追加・編集・削除、FAB からの追加。
- 保存後 `revalidatePath('/')` で再集計。
- **完了条件:** 4種すべてが作成・編集・削除でき、サマリーへ即反映。

## Phase 7: 月間設定（月初残高）
- `monthly_settings` の設定UI（月ごとの `opening_balance_yen`）。
- 月末予測残高がこれを反映。
- **完了条件:** 月初残高を変えると月末予測残高が変わる。

## Phase 8: 仕上げ
- 空状態 / ローディング / エラー表示。
- モバイル UI 最終調整（Bottom Sheet、FAB、タップ領域）。
- 通貨・時間フォーマット統一。
- `QA_CHECKLIST.md` を一通り実施。
- **完了条件:** チェックリストが全て満たされる。

## Phase 9: デプロイ
- Vercel プロジェクト接続、環境変数設定。
- 本番 Supabase へマイグレーション適用。
- 動作確認。
- **完了条件:** 本番URLで MVP コア体験が動く。

---

## 実装上の鉄則（再掲）
- シフト給与を `incomes` に複製しない。
- `monthly_summary` を保存しない（都度算出）。
- 全ユーザーデータに RLS。
- UIから直接DBアクセス/集計を書かない（`lib/` 経由）。
- 各 Phase 後に lint / typecheck / build を通す。

---

## 進捗（2026-06-04）

- ✅ Phase 0 足場 / Phase 1 Supabase接続+スキーマ+RLS / Phase 2 認証 / Phase 3 ドメインロジック /
  Phase 4 データアクセス層 … 実装済み（バックエンド基盤フェーズ）。
- ✅ Phase 5 カレンダー+サマリー（読み取り） / Phase 6 CRUD（シフト・支出・収入・予定） /
  Phase 7 月初残高設定 / Phase 8 仕上げ（空/ローディング/エラー/モバイル/トースト） … 実装済み（フロントエンドフェーズ）。
- ⏳ Phase 9 デプロイ … 手順は `docs/DEPLOY.md`。実デプロイは外部サービス設定（Supabase/Vercel 認証情報）が必要なため人間が実施。
- ⏳ ローカル DB 実行・型自動生成・認証後 E2E … Docker レジストリ遮断のため本環境では未実行（許可環境で実施）。

## MVP の次（拡張候補）
- JST ローカライズ（壁時計UTC方針からの移行）
- 前月の月末予測残高を翌月の月初残高へ引き継ぐ
- 固定費・習慣・タスク等の feature 追加（`features/` に同パターンで増設）
- 認証後フローの E2E（Playwright）
