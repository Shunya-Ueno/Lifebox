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
