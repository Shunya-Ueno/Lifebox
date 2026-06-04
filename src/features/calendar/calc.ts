import {
  isShiftCounted,
  shiftIncomeYen,
  type ShiftForCalc,
} from "@/features/shifts/calc";
import { dateKeyFromIso } from "@/lib/datetime";
import { formatYen, formatSignedYen, formatMinutes } from "@/lib/format";
import type { MonthlySummary } from "@/features/monthly-summary/calc";
import type {
  EventRow,
  ShiftRow,
  ExpenseRow,
  IncomeRow,
} from "@/types/database.types";

/** カレンダー1日分のセル情報。 */
export type CalendarDay = {
  /** 'YYYY-MM-DD'（UTC基準） */
  dateKey: string;
  /** 日（1-31） */
  day: number;
  /** 表示中の月に属するか（前後月のはみ出しは false） */
  inCurrentMonth: boolean;
};

/**
 * 月間カレンダーの行列（日曜始まりの週配列）を作る。UTC 基準。
 * 前月・翌月のはみ出し日を含め、各週7日に揃える。
 */
export function buildMonthMatrix(year: number, month: number): CalendarDay[][] {
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = firstOfMonth.getUTCDay(); // 0=Sun
  // 開始日（カレンダー左上）= 月初の週の日曜
  const start = new Date(firstOfMonth);
  start.setUTCDate(firstOfMonth.getUTCDate() - startWeekday);

  const weeks: CalendarDay[][] = [];
  const cursor = new Date(start);
  // 6週固定（最大ケースを常にカバーし、レイアウトを安定させる）
  for (let w = 0; w < 6; w++) {
    const week: CalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth() + 1;
      const day = cursor.getUTCDate();
      const dateKey = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      week.push({ dateKey, day, inCurrentMonth: m === month && y === year });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

/** その日のシフト給与合計（cancelled 除外）。 */
function shiftIncomeOfDay(dateKey: string, shifts: ShiftForCalc[]): number {
  return shifts
    .filter((s) => isShiftCounted(s) && dateKeyFromIso(s.start_at) === dateKey)
    .reduce((sum, s) => sum + shiftIncomeYen(s), 0);
}

/**
 * 日別収入合計（円）= その日のシフト給与（cancelled除外）+ その日の手入力収入。
 */
export function dailyIncomeYen(
  dateKey: string,
  shifts: Pick<ShiftRow, "start_at" | "end_at" | "break_minutes" | "hourly_wage_yen" | "status">[],
  incomes: Pick<IncomeRow, "received_on" | "amount_yen">[],
): number {
  const fromShifts = shiftIncomeOfDay(dateKey, shifts);
  const fromManual = incomes
    .filter((i) => i.received_on === dateKey)
    .reduce((sum, i) => sum + i.amount_yen, 0);
  return fromShifts + fromManual;
}

/** 日別支出合計（円）。 */
export function dailyExpenseYen(
  dateKey: string,
  expenses: Pick<ExpenseRow, "spent_on" | "amount_yen">[],
): number {
  return expenses
    .filter((e) => e.spent_on === dateKey)
    .reduce((sum, e) => sum + e.amount_yen, 0);
}

/** 指定日に属する各種レコードを抽出（詳細パネル用）。 */
export function itemsOfDay(
  dateKey: string,
  data: {
    events: EventRow[];
    shifts: ShiftRow[];
    incomes: IncomeRow[];
    expenses: ExpenseRow[];
  },
) {
  return {
    events: data.events.filter((e) => dateKeyFromIso(e.start_at) === dateKey),
    shifts: data.shifts.filter((s) => dateKeyFromIso(s.start_at) === dateKey),
    incomes: data.incomes.filter((i) => i.received_on === dateKey),
    expenses: data.expenses.filter((e) => e.spent_on === dateKey),
  };
}

/** サマリーバー表示用の整形済みデータ。 */
export type SummaryViewItem = {
  key: string;
  label: string;
  value: string;
  tone: "neutral" | "income" | "expense";
};

/**
 * 月間サマリーを表示用に整形する。
 * 「月末予測残高」を主役に、収支・収入・支出・労働時間を補助指標として並べる。
 */
export function summaryViewModel(summary: MonthlySummary): {
  headline: { label: string; value: string };
  items: SummaryViewItem[];
} {
  return {
    headline: {
      label: "月末予測残高",
      value: formatYen(summary.projected_month_end_balance_yen),
    },
    items: [
      {
        key: "net",
        label: "月間予測収支",
        value: formatSignedYen(summary.projected_net_cashflow_yen),
        tone: summary.projected_net_cashflow_yen >= 0 ? "income" : "expense",
      },
      {
        key: "income",
        label: "予測収入",
        value: formatYen(summary.projected_income_yen),
        tone: "income",
      },
      {
        key: "expense",
        label: "予測支出",
        value: formatYen(summary.projected_expense_yen),
        tone: "expense",
      },
      {
        key: "working",
        label: "労働時間",
        value: formatMinutes(summary.working_minutes),
        tone: "neutral",
      },
    ],
  };
}
