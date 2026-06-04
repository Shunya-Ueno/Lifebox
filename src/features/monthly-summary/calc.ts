import {
  isShiftCounted,
  netMinutes,
  shiftIncomeYen,
  type ShiftForCalc,
} from "@/features/shifts/calc";

/**
 * 月間サマリー集計（純粋関数）。
 *
 * 計算式（CLAUDE.md §9 / docs/DATA_MODEL.md §7）:
 *   projected_income_yen        = shift_income_yen + manual_income_yen
 *   projected_net_cashflow_yen  = projected_income_yen - projected_expense_yen
 *   projected_month_end_balance_yen
 *                               = opening_balance_yen + projected_income_yen - projected_expense_yen
 *
 * - cancelled シフトは集計から除外する。
 * - opening_balance が未設定（null/undefined）の月は 0 とみなす。
 * - 入力配列は「対象月に属する行」に絞り込んだ状態で渡すこと（絞り込みは db 層の責務）。
 */

export type MonthlySummary = {
  opening_balance_yen: number;
  shift_income_yen: number;
  manual_income_yen: number;
  projected_income_yen: number;
  projected_expense_yen: number;
  projected_net_cashflow_yen: number;
  projected_month_end_balance_yen: number;
  working_minutes: number;
  shifts_count: number;
};

export type MonthlySummaryInput = {
  openingBalanceYen?: number | null;
  shifts: ShiftForCalc[];
  /** 手入力収入のみ（シフト給与は含めない）。 */
  incomes: { amount_yen: number }[];
  expenses: { amount_yen: number }[];
};

export function computeMonthlySummary(
  input: MonthlySummaryInput,
): MonthlySummary {
  const openingBalanceYen = input.openingBalanceYen ?? 0;

  const countedShifts = input.shifts.filter(isShiftCounted);

  const shiftIncomeTotalYen = countedShifts.reduce(
    (sum, shift) => sum + shiftIncomeYen(shift),
    0,
  );
  const workingMinutes = countedShifts.reduce(
    (sum, shift) => sum + netMinutes(shift),
    0,
  );

  const manualIncomeYen = input.incomes.reduce(
    (sum, i) => sum + i.amount_yen,
    0,
  );
  const projectedExpenseYen = input.expenses.reduce(
    (sum, e) => sum + e.amount_yen,
    0,
  );

  const projectedIncomeYen = shiftIncomeTotalYen + manualIncomeYen;
  const projectedNetCashflowYen = projectedIncomeYen - projectedExpenseYen;
  const projectedMonthEndBalanceYen =
    openingBalanceYen + projectedIncomeYen - projectedExpenseYen;

  return {
    opening_balance_yen: openingBalanceYen,
    shift_income_yen: shiftIncomeTotalYen,
    manual_income_yen: manualIncomeYen,
    projected_income_yen: projectedIncomeYen,
    projected_expense_yen: projectedExpenseYen,
    projected_net_cashflow_yen: projectedNetCashflowYen,
    projected_month_end_balance_yen: projectedMonthEndBalanceYen,
    working_minutes: workingMinutes,
    shifts_count: countedShifts.length,
  };
}
