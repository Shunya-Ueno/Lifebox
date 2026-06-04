import { describe, it, expect } from "vitest";

import { computeMonthlySummary } from "./calc";
import type { ShiftForCalc } from "@/features/shifts/calc";

function shift(overrides: Partial<ShiftForCalc> = {}): ShiftForCalc {
  return {
    start_at: "2026-06-04T09:00:00.000Z",
    end_at: "2026-06-04T17:00:00.000Z", // 8h
    break_minutes: 0,
    hourly_wage_yen: 1000,
    status: "planned",
    ...overrides,
  };
}

describe("computeMonthlySummary", () => {
  it("シフト給与 + 手入力収入 = 予測収入", () => {
    const s = computeMonthlySummary({
      openingBalanceYen: 0,
      shifts: [shift()], // 8000
      incomes: [{ amount_yen: 2000 }, { amount_yen: 500 }], // 2500
      expenses: [],
    });
    expect(s.shift_income_yen).toBe(8000);
    expect(s.manual_income_yen).toBe(2500);
    expect(s.projected_income_yen).toBe(10500);
  });

  it("月間予測収支 = 予測収入 - 予測支出", () => {
    const s = computeMonthlySummary({
      openingBalanceYen: 0,
      shifts: [shift()], // 8000
      incomes: [],
      expenses: [{ amount_yen: 3000 }, { amount_yen: 1000 }], // 4000
    });
    expect(s.projected_expense_yen).toBe(4000);
    expect(s.projected_net_cashflow_yen).toBe(8000 - 4000);
  });

  it("月末予測残高 = 月初残高 + 予測収入 - 予測支出", () => {
    const s = computeMonthlySummary({
      openingBalanceYen: 50000,
      shifts: [shift()], // 8000
      incomes: [{ amount_yen: 2000 }], // 2000
      expenses: [{ amount_yen: 5000 }], // 5000
    });
    // 50000 + 10000 - 5000 = 55000
    expect(s.projected_month_end_balance_yen).toBe(55000);
  });

  it("月初残高が未設定（null/undefined）の場合は 0 として扱う", () => {
    const fromNull = computeMonthlySummary({
      openingBalanceYen: null,
      shifts: [],
      incomes: [{ amount_yen: 1000 }],
      expenses: [],
    });
    expect(fromNull.opening_balance_yen).toBe(0);
    expect(fromNull.projected_month_end_balance_yen).toBe(1000);

    const fromUndefined = computeMonthlySummary({
      shifts: [],
      incomes: [],
      expenses: [{ amount_yen: 700 }],
    });
    expect(fromUndefined.opening_balance_yen).toBe(0);
    expect(fromUndefined.projected_month_end_balance_yen).toBe(-700);
  });

  it("cancelled シフトは集計（給与・労働時間・回数）から除外される", () => {
    const s = computeMonthlySummary({
      openingBalanceYen: 0,
      shifts: [
        shift(), // counted: 8000, 480min
        shift({ status: "completed", break_minutes: 60 }), // counted: 7000, 420min
        shift({ status: "cancelled", hourly_wage_yen: 99999 }), // excluded
      ],
      incomes: [],
      expenses: [],
    });
    expect(s.shifts_count).toBe(2);
    expect(s.shift_income_yen).toBe(8000 + 7000);
    expect(s.working_minutes).toBe(480 + 420);
  });

  it("各シフトごとに floor してから合算する（端数の二重丸めを避ける）", () => {
    // 10分 × 1000円/h = 166.66… -> 166円。2件で 332円。
    const s10 = shift({
      start_at: "2026-06-04T09:00:00Z",
      end_at: "2026-06-04T09:10:00Z",
      hourly_wage_yen: 1000,
    });
    const s = computeMonthlySummary({
      openingBalanceYen: 0,
      shifts: [s10, s10],
      incomes: [],
      expenses: [],
    });
    expect(s.shift_income_yen).toBe(166 + 166);
  });
});
