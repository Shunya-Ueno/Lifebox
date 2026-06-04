import { getCurrentUser } from "@/features/auth/queries";
import { logout } from "@/features/auth/actions";
import { getMonthlySummary } from "@/features/monthly-summary/queries";
import { formatYen, formatSignedYen, formatMinutes } from "@/lib/format";

/**
 * ホーム（MVP バックエンド段階の最小表示）。
 * 本来は「サマリー → カレンダー → 選択日詳細 → 追加」の構成（docs/UX_SPEC.md）。
 * フロントエンドの本実装は次フェーズで行う。ここでは集計の動作確認用に
 * 当月の月間サマリーを表示する。
 */
export default async function HomePage() {
  const user = await getCurrentUser();

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const summary = await getMonthlySummary(year, month);

  const rows: { label: string; value: string }[] = [
    { label: "月初残高", value: formatYen(summary.opening_balance_yen) },
    { label: "シフト給与予測", value: formatYen(summary.shift_income_yen) },
    { label: "手入力収入", value: formatYen(summary.manual_income_yen) },
    { label: "予測収入合計", value: formatYen(summary.projected_income_yen) },
    { label: "予測支出合計", value: formatYen(summary.projected_expense_yen) },
    {
      label: "月間予測収支",
      value: formatSignedYen(summary.projected_net_cashflow_yen),
    },
    { label: "シフト回数", value: `${summary.shifts_count} 回` },
    { label: "労働時間", value: formatMinutes(summary.working_minutes) },
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 p-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Lifebox</h1>
          <p className="text-xs text-gray-500">{user?.email}</p>
        </div>
        <form action={logout}>
          <button type="submit" className="text-sm underline">
            ログアウト
          </button>
        </form>
      </header>

      <section className="rounded-lg border border-gray-200 p-4">
        <p className="text-sm text-gray-500">
          {year}年{month}月 月末予測残高
        </p>
        <p className="text-3xl font-bold">
          {formatYen(summary.projected_month_end_balance_yen)}
        </p>
      </section>

      <section className="rounded-lg border border-gray-200">
        <dl className="divide-y divide-gray-100">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between px-4 py-2 text-sm">
              <dt className="text-gray-600">{r.label}</dt>
              <dd className="font-medium">{r.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-xs text-gray-400">
        ※ カレンダー・日別詳細・各種フォームは次フェーズで実装します。
      </p>
    </main>
  );
}
