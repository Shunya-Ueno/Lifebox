import { getCurrentUser } from "@/features/auth/queries";
import { getProfile } from "@/features/profile/queries";
import { listEventsByMonth } from "@/features/events/queries";
import { listShiftsByMonth } from "@/features/shifts/queries";
import { listIncomesByMonth } from "@/features/incomes/queries";
import { listExpensesByMonth } from "@/features/expenses/queries";
import { getMonthlySetting } from "@/features/monthly-summary/settings";
import { getMonthlySummary } from "@/features/monthly-summary/queries";
import { monthRange } from "@/features/monthly-summary/month-range";
import { HomeClient } from "@/features/calendar/HomeClient";

/** 表示する年月を searchParams から決定（無効なら当月）。 */
function resolveYearMonth(y?: string, m?: string) {
  const now = new Date();
  const year = Number(y);
  const month = Number(m);
  const validYear = Number.isInteger(year) && year >= 2000 && year <= 2100;
  const validMonth = Number.isInteger(month) && month >= 1 && month <= 12;
  return {
    year: validYear ? year : now.getFullYear(),
    month: validMonth ? month : now.getMonth() + 1,
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const sp = await searchParams;
  const { year, month } = resolveYearMonth(sp.y, sp.m);
  const { monthStart } = monthRange(year, month);

  const user = await getCurrentUser();

  const [profile, events, shifts, incomes, expenses, setting, summary] =
    await Promise.all([
      getProfile(),
      listEventsByMonth(year, month),
      listShiftsByMonth(year, month),
      listIncomesByMonth(year, month),
      listExpensesByMonth(year, month),
      getMonthlySetting(monthStart),
      getMonthlySummary(year, month),
    ]);

  return (
    <HomeClient
      year={year}
      month={month}
      summary={summary}
      events={events}
      shifts={shifts}
      incomes={incomes}
      expenses={expenses}
      monthStart={monthStart}
      openingBalanceYen={setting?.opening_balance_yen ?? 0}
      userEmail={user?.email ?? null}
      displayName={profile?.display_name ?? null}
    />
  );
}
