import { describe, it, expect } from "vitest";

import {
  buildMonthMatrix,
  dailyIncomeYen,
  dailyExpenseYen,
  itemsOfDay,
  summaryViewModel,
} from "./calc";
import { computeMonthlySummary } from "@/features/monthly-summary/calc";
import type {
  EventRow,
  ShiftRow,
  IncomeRow,
  ExpenseRow,
} from "@/types/database.types";

function shift(p: Partial<ShiftRow> = {}): ShiftRow {
  return {
    id: "s",
    user_id: "u",
    workplace: "店",
    start_at: "2026-06-04T09:00:00Z",
    end_at: "2026-06-04T17:00:00Z",
    break_minutes: 0,
    hourly_wage_yen: 1000,
    status: "planned",
    created_at: "",
    updated_at: "",
    ...p,
  };
}
function income(p: Partial<IncomeRow> = {}): IncomeRow {
  return {
    id: "i",
    user_id: "u",
    amount_yen: 1000,
    memo: null,
    received_on: "2026-06-04",
    status: "planned",
    created_at: "",
    updated_at: "",
    ...p,
  };
}
function expense(p: Partial<ExpenseRow> = {}): ExpenseRow {
  return {
    id: "e",
    user_id: "u",
    amount_yen: 500,
    category: "food",
    memo: null,
    spent_on: "2026-06-04",
    status: "planned",
    created_at: "",
    updated_at: "",
    ...p,
  };
}

describe("buildMonthMatrix", () => {
  it("6週 × 7日 = 42セルを返す", () => {
    const weeks = buildMonthMatrix(2026, 6);
    expect(weeks.length).toBe(6);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("2026年6月1日は月曜（週の2列目）に配置される", () => {
    const weeks = buildMonthMatrix(2026, 6);
    // 6/1 は月曜。日曜始まりなので index 1。
    const firstWeek = weeks[0];
    expect(firstWeek[0].dateKey).toBe("2026-05-31"); // 前月のはみ出し（日）
    expect(firstWeek[0].inCurrentMonth).toBe(false);
    expect(firstWeek[1].dateKey).toBe("2026-06-01");
    expect(firstWeek[1].inCurrentMonth).toBe(true);
  });

  it("当月の日は inCurrentMonth=true", () => {
    const weeks = buildMonthMatrix(2026, 6);
    const all = weeks.flat();
    const june4 = all.find((d) => d.dateKey === "2026-06-04");
    expect(june4?.inCurrentMonth).toBe(true);
  });
});

describe("dailyIncomeYen（日別収入合計）", () => {
  it("その日のシフト給与（cancelled除外）と手入力収入を合算", () => {
    const shifts = [
      shift({ start_at: "2026-06-04T09:00:00Z", end_at: "2026-06-04T17:00:00Z" }), // 8000
      shift({
        start_at: "2026-06-04T18:00:00Z",
        end_at: "2026-06-04T20:00:00Z",
        status: "cancelled",
        hourly_wage_yen: 99999,
      }), // 除外
      shift({ start_at: "2026-06-05T09:00:00Z", end_at: "2026-06-05T17:00:00Z" }), // 別日
    ];
    const incomes = [
      income({ received_on: "2026-06-04", amount_yen: 1500 }),
      income({ received_on: "2026-06-05", amount_yen: 9999 }), // 別日
    ];
    expect(dailyIncomeYen("2026-06-04", shifts, incomes)).toBe(8000 + 1500);
  });

  it("対象日に何もなければ0", () => {
    expect(dailyIncomeYen("2026-06-10", [], [])).toBe(0);
  });
});

describe("dailyExpenseYen（日別支出合計）", () => {
  it("その日の支出のみを合算", () => {
    const expenses = [
      expense({ spent_on: "2026-06-04", amount_yen: 1200 }),
      expense({ spent_on: "2026-06-04", amount_yen: 300 }),
      expense({ spent_on: "2026-06-05", amount_yen: 5000 }),
    ];
    expect(dailyExpenseYen("2026-06-04", expenses)).toBe(1500);
  });
});

describe("itemsOfDay", () => {
  it("指定日のレコードだけを種別ごとに抽出する", () => {
    const ev: EventRow = {
      id: "ev",
      user_id: "u",
      title: "LOVOT",
      description: null,
      category: "hobby",
      start_at: "2026-06-04T10:00:00Z",
      end_at: "2026-06-04T11:00:00Z",
      created_at: "",
      updated_at: "",
    };
    const result = itemsOfDay("2026-06-04", {
      events: [ev, { ...ev, id: "ev2", start_at: "2026-06-05T10:00:00Z", end_at: "2026-06-05T11:00:00Z" }],
      shifts: [shift()],
      incomes: [income()],
      expenses: [expense()],
    });
    expect(result.events.map((e) => e.id)).toEqual(["ev"]);
    expect(result.shifts.length).toBe(1);
    expect(result.incomes.length).toBe(1);
    expect(result.expenses.length).toBe(1);
  });
});

describe("summaryViewModel（表示用整形）", () => {
  it("月末予測残高を headline に、補助指標を items に整形する", () => {
    const summary = computeMonthlySummary({
      openingBalanceYen: 50000,
      shifts: [
        { start_at: "2026-06-04T09:00:00Z", end_at: "2026-06-04T17:00:00Z", break_minutes: 0, hourly_wage_yen: 1000, status: "planned" },
      ], // 8000, 480min
      incomes: [{ amount_yen: 2000 }],
      expenses: [{ amount_yen: 5000 }],
    });
    const vm = summaryViewModel(summary);
    // 50000 + (8000+2000) - 5000 = 55000
    expect(vm.headline.label).toBe("月末予測残高");
    expect(vm.headline.value).toContain("55,000");

    const net = vm.items.find((i) => i.key === "net");
    expect(net?.value).toContain("+"); // 収支プラスは符号付き
    expect(net?.tone).toBe("income");

    const expenseItem = vm.items.find((i) => i.key === "expense");
    expect(expenseItem?.tone).toBe("expense");

    const working = vm.items.find((i) => i.key === "working");
    expect(working?.value).toBe("8時間");
  });

  it("収支がマイナスなら tone は expense", () => {
    const summary = computeMonthlySummary({
      openingBalanceYen: 0,
      shifts: [],
      incomes: [],
      expenses: [{ amount_yen: 3000 }],
    });
    const vm = summaryViewModel(summary);
    expect(vm.items.find((i) => i.key === "net")?.tone).toBe("expense");
  });
});
