import { listShiftsByMonth } from "@/features/shifts/queries";
import { listIncomesByMonth } from "@/features/incomes/queries";
import { listExpensesByMonth } from "@/features/expenses/queries";
import { getMonthlySetting } from "@/features/monthly-summary/settings";
import { monthRange } from "@/features/monthly-summary/month-range";
import {
  computeMonthlySummary,
  type MonthlySummary,
} from "@/features/monthly-summary/calc";

/**
 * 指定月の月間サマリーを算出して返す（保存しない・都度算出）。
 * シフト給与は shifts から算出し、incomes（手入力）と合算する。
 */
export async function getMonthlySummary(
  year: number,
  month: number,
): Promise<MonthlySummary> {
  const { monthStart } = monthRange(year, month);

  const [shifts, incomes, expenses, setting] = await Promise.all([
    listShiftsByMonth(year, month),
    listIncomesByMonth(year, month),
    listExpensesByMonth(year, month),
    getMonthlySetting(monthStart),
  ]);

  return computeMonthlySummary({
    openingBalanceYen: setting?.opening_balance_yen ?? null,
    shifts,
    incomes,
    expenses,
  });
}
