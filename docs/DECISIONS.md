# DECISIONS.md — 意思決定記録（ADR）

設計上の決定・仮定をここに時系列で記録する。変更時は追記（過去を消さない）。

書式: `YYYY-MM-DD | 種別(Decision/Assumption) | タイトル` ＋ 背景・結論。

---

## 2026-06-04 | Decision | カレンダー中心UI・ダッシュボード非主役
- 背景: 「時間 ＞ お金」の思想。家計簿的な金額一覧を主役にしない。
- 結論: ホームは「サマリー → カレンダー → 選択日詳細 → 追加」の順。カレンダーが主役。

## 2026-06-04 | Decision | monthly_summary を保存しない
- 背景: 集計値を保存すると元データとの不整合が起きる。
- 結論: サマリーは `lib/domain/summary.ts` で都度算出。テーブルを作らない。

## 2026-06-04 | Decision | シフト給与を incomes に複製しない
- 背景: 複製するとシフト編集/削除時に同期漏れ・二重登録が発生。
- 結論: `shifts` を給与予測の唯一の情報源とする。`incomes` は手入力収入のみ。
  月間予測収入 = シフト給与予測 ＋ 手入力収入。

## 2026-06-04 | Decision | public.users を作らず auth.users + profiles
- 背景: Supabase Auth が `auth.users` を持つ。独自ユーザーテーブルは二重管理になる。
- 結論: 正本は `auth.users`。表示用情報は `profiles`（id = auth.users.id）。

## 2026-06-04 | Decision | 全ユーザーデータに RLS を適用
- 結論: `profiles, events, shifts, expenses, incomes, monthly_settings` 全てで RLS 有効。
  `auth.uid() = user_id`（profiles は `= id`）の行のみ操作可能。

## 2026-06-04 | Decision | シフト給与の端数処理は「1円未満切り捨て(floor)・件ごと」
- 背景: 予測値の過大表示を避けたい。確定給与の丸めは事業所差があり MVP では統一が必要。
- 結論: `shift_income = floor(net_minutes / 60 * hourly_wage_yen)` を **シフト1件ごと** に適用し合算。
  実装は整数演算 `Math.floor(net_minutes * hourly_wage_yen / 60)` で誤差回避。

## 2026-06-04 | Decision | 金額は整数の円(JPY)で保持
- 結論: 全金額カラムは `integer`（必要時 `bigint`）。小数を持たない。支出/収入とも正の数で保持し符号は表示で表現。

## 2026-06-04 | Decision | projected_expense は予定支出と確定支出の両方を含む
- 背景: 「予測」を見せるアプリのため、未確定の予定支出も月末予測に織り込むべき。
- 結論: 予測支出合計 = planned + confirmed の合算。確定/予定は表示・フィルタ用の区別として保持。
  （収入側 projected_income も同様に planned + confirmed を含む。）

## 2026-06-04 | Assumption | タイムゾーンは JST 前提・date 基準で月を判定
- 背景: 個人利用前提。timestamptz 変換による月のズレを避けたい。
- 仮定: 日付は `date` 型、時刻は `time` 型で保持。月の所属は `*_date` で判定。
- 将来: 複数TZ/共有が必要になれば `timestamptz` 移行を検討。

## 2026-06-04 | Assumption | 夜勤（日付またぎ）の扱い
- 仮定: `end_time < start_time` のシフトは翌日にまたいだとみなし、`end_time + 24h - start_time` で勤務分を算出。
- 所属月は `shift_date`（開始日）で判定する。
- 将来: 厳密な複数日勤務が必要なら開始/終了を timestamptz 化。

## 2026-06-04 | Assumption | 月初残高は手動設定・未設定は0
- 仮定: `monthly_settings` 未設定の月は `opening_balance_yen = 0`。
- 将来候補: 前月の月末予測残高を翌月へ自動引き継ぎ（MVP外）。

## 2026-06-04 | Assumption | 労働時間は休憩控除後の実働(net_minutes)
- 仮定: サマリーの「労働時間」は給与計算と整合させ、休憩を除いた実働の合計とする。

## 2026-06-04 | Decision | 変更系は Server Actions、取得系は Server Components
- 背景: 不要な REST API を量産しない方針。
- 結論: mutation は Server Actions、query は Server Components から `lib/db` 経由。Route Handlers は原則作らない。

## 2026-06-04 | Assumption | 認証はメール＋パスワードのみ（MVP）
- 仮定: OAuth/マジックリンクは MVP では入れない。必要になれば追加。

---

## バックエンド基盤実装フェーズ（2026-06-04 追記）

## 2026-06-04 | Decision | events / shifts の時刻は date+time ではなく timestamptz の start_at/end_at
- 背景: バックエンド実装着手にあたり、開始/終了を1つの絶対時刻で持つ方が予定・夜勤またぎ・並び替えを単純に扱える。
- 結論: `events.start_at/end_at`、`shifts.start_at/end_at` を `timestamptz` とし、`end_at > start_at` を DB 制約で保証。
  これにより夜勤（日付またぎ）の特別扱いが不要になり、`worked_minutes = (end_at - start_at)` で算出できる。
- 影響: 初版 DATA_MODEL の `event_date/shift_date + start_time/end_time` 案から変更。DATA_MODEL.md を更新済み。

## 2026-06-04 | Decision | カテゴリ・ステータスは CHECK 制約付き text で表現
- events.category: school/work/hobby/date/shopping/other
- shifts.status: planned/completed/cancelled
- expenses.category: food/transport/entertainment/study/medical/shopping/housing/utilities/other
- expenses.status / incomes.status: planned/actual
- 背景: PostgreSQL enum 型はマイグレーションでの値追加が煩雑。MVP では CHECK 制約付き text が拡張容易。
- 結論: text + CHECK で実装し、アプリ側 Zod enum と一致させる。

## 2026-06-04 | Decision | expenses/incomes は amount_yen > 0、status は planned/actual
- 背景: タスク指定に合わせ、金額は正の整数のみ。支出/収入の区別はテーブル種別で表す。
- 結論: `amount_yen > 0` を DB 制約・Zod の双方で保証。`status` は予定(planned)/実績(actual)。
  予測収入・予測支出は planned/actual の両方を合算する（予測値として扱う）。

## 2026-06-04 | Decision | monthly_settings は month_start(date) を月初日に固定し (user_id, month_start) で一意
- 背景: タスク指定。年・月の2カラムより、月初日1カラムの方が範囲計算・upsert が単純。
- 結論: `month_start` に `date_trunc('month', month_start)::date = month_start` の CHECK を付け、月初日のみ許可。
  `unique(user_id, month_start)`。Zod 側も `YYYY-MM-01` を要求。

## 2026-06-04 | Decision | シフト給与の端数処理は floor（1円未満切り捨て）・件ごと（再確認）
- 結論: `shift_income = Math.floor(net_minutes * hourly_wage_yen / 60)`。整数演算で件ごとに floor し合算。
  実装: `src/features/shifts/calc.ts`。テスト: `calc.test.ts`（端数・休憩・cancelled除外を網羅）。

## 2026-06-04 | Assumption | 月範囲の境界は UTC 基準で生成（MVP簡易）
- 背景: timestamptz 採用に伴い、月の所属判定に境界 ISO が必要。
- 仮定: `monthRange()` は `Date.UTC` で月初〜翌月初を生成し、`start_at` を `[startIso, nextStartIso)` で絞る。
  expenses/incomes は date カラムを `[firstDate, lastDate]` で絞る。
- 将来: 厳密な JST 月境界が必要になれば `month-range.ts` を調整（要 DECISIONS 追記）。

## 2026-06-04 | Decision | ディレクトリは src/ + features 単位（タスク指定）
- 結論: `src/app`, `src/features/<domain>`, `src/lib`, `src/types` を採用。
  データアクセスは feature ごとに `queries.ts` / `mutations.ts`。集計は `src/features/monthly-summary`、
  給与計算は `src/features/shifts/calc.ts`。初版 ARCHITECTURE の `/lib/db`・`/lib/domain` 案から更新。

## 2026-06-04 | Decision | ESLint は 9.x に固定（ESLint 10 は Next 16 lint スタックと非互換）
- 背景: ESLint 10 が `context.getFilename` 等の旧 API を削除し、eslint-config-next 16 同梱の eslint-plugin-react が起動時エラー。
- 結論: `eslint@^9.39.4` に固定（eslint-config-next の peer は `>=9`）。他は当環境の安定版（Next 16 / React 19 / TS 6 / Tailwind 4 / Zod 4）を採用。

## 2026-06-04 | Note | ローカル Supabase をネットワーク制約で起動できず（未実行項目）
- 背景: `supabase start` が必要とする Docker イメージ（public.ecr.aws/supabase/* および docker.io）取得が
  本実行環境のネットワークポリシーで 403（Host not in allowlist）。
- 影響: ローカル DB へのマイグレーション適用・`supabase gen types` による型生成・E2E 動作確認は未実行。
- 代替: `database.types.ts` を migration に合わせ手書き。型生成コマンドは SETUP.md に記載。
  ネットワーク許可のある環境／クラウドプロジェクトで `npm run db:reset` → `npm run db:types` を実行すること。

---

## フロントエンド実装フェーズ（2026-06-04 追記）

## 2026-06-04 | Decision | カレンダーは外部ライブラリを使わず自作する
- 比較:
  - 外部ライブラリ（react-day-picker / FullCalendar 等）: 日付選択や月送りは得意だが、
    「日付セルに収入(+)・支出(−)・ラベルを出す」「セルを完全にカスタムUIにする」用途では
    セルレンダリングの上書きやスタイル調整のコストが高く、依存とバンドルも増える。
    FullCalendar は高機能だが MVP には過剰（DnD 不要）。
  - 自作: 必要なのは「月マトリクス生成・前月/翌月/今日・日付選択・日別集計表示」のみで、
    純粋関数 `buildMonthMatrix` + ボタングリッドで十分。セル表示を完全に制御でき、
    「時間＞お金」を表現するカスタムUI（符号付き収支・ラベル）に最適。
- 結論: **自作**。`src/features/calendar/calc.ts`（純粋関数・テスト済）＋ `CalendarGrid.tsx`。
  日付/月の計算は UTC 基準で決定的にし、単体テスト可能にした。

## 2026-06-04 | Decision | shadcn/ui はレジストリCLIではなく規約準拠で手動ベンダリング
- 背景: shadcn のレジストリ（ui.shadcn.com）が本環境のネットワークポリシーで 403。CLI/`init` が使えない。
- 結論: shadcn が依存する素（Radix UI / class-variance-authority / clsx / tailwind-merge / lucide-react / sonner）
  を npm から導入し、`src/components/ui/*` に shadcn New York 規約準拠のコンポーネントを手書きで配置。
  `components.json` も用意し、ネットワーク許可環境では今後 `npx shadcn@latest add <c>` も使える。
- 追加コンポーネント（必要最小限）: button, card, input, textarea, label, badge, select, dialog, sheet,
  alert-dialog, dropdown-menu, tabs, skeleton, sonner(toaster)。
- Tailwind v4 のため、デザイントークンは `globals.css` の `:root` + `@theme inline` で定義。

## 2026-06-04 | Decision | 日時は「壁時計をUTCとして保存・表示」する（MVP・単一ユーザー）
- 背景: timestamptz への保存でタイムゾーン変換を行うと、入力時刻と表示時刻がずれ、
  早朝の予定が前日カレンダーに入る等の off-by-one が起きうる。
- 結論: `<input type="datetime-local">` の壁時計値をそのまま `...Z`（UTC）として保存し（`localInputToIso`）、
  表示も UTC の時分を使う（`formatTimeUtc`）。日付バケットも UTC（`dateKeyFromIso`）。
  これで「入力＝表示＝カレンダー上の日」が常に一致する。既存の月範囲（UTC基準）とも整合。
- トレードオフ: 厳密な絶対時刻ではないが、単一ユーザーの個人利用では問題にならない。
  将来の複数TZ/共有時に `Asia/Tokyo` ローカライズへ移行する（要 DECISIONS 追記）。

## 2026-06-04 | Decision | 状態管理ライブラリは導入しない
- 結論: グローバル状態ライブラリ（Redux/Zustand 等）は使わない。
  サーバ状態は Server Components 取得 ＋ Server Action 後の `revalidatePath('/')` ＋ `router.refresh()`。
  UI 状態（選択日・開いているダイアログ・表示月）は URL searchParams と局所的な useState のみ。

## 2026-06-04 | Decision | 変更系UIは Server Actions を直接呼び、結果で toast / フィールドエラー表示
- 結論: 各 feature に `actions.ts`（"use server"）を追加し、mutation をラップして Zod 検証・`revalidatePath`・
  共通の `ActionState`（ok / error / fieldErrors）を返す。フォーム（RHF+zodResolver）はこれを呼び、
  成功は sonner トースト、失敗はトースト/インラインで表示。削除は AlertDialog で確認。

## 2026-06-04 | Note | lucide-react は当環境レジストリの 1.17.0 を採用
- 当環境の npm では lucide-react@1.17.0 が latest。必要アイコンの named export を確認のうえ採用した。

## 2026-06-04 | Note | E2E は認証不要範囲のみ実施（Supabase未起動のため）
- スモークテスト（`scripts/smoke.mjs`）で「ログイン画面表示」「サインアップ画面表示」
  「未認証で保護画面に入れない（/→/login リダイレクト）」を確認（PASS）。
- 認証後の操作（カレンダー表示・日付選択・各フォーム起動・CRUD）は実 Supabase が必要なため自動E2E未実施。
  ビルド・型・単体テストで担保し、手順は QA_CHECKLIST に記載。
