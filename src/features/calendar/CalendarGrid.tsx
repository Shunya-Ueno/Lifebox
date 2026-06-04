"use client";

import { cn } from "@/lib/utils";
import { dailyIncomeYen, dailyExpenseYen, type CalendarDay } from "./calc";
import { dateKeyFromIso, formatDateJa } from "@/lib/datetime";
import { isShiftCounted } from "@/features/shifts/calc";
import type {
  EventRow,
  ShiftRow,
  IncomeRow,
  ExpenseRow,
} from "@/types/database.types";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

type DayData = {
  events: EventRow[];
  shifts: ShiftRow[];
  incomes: IncomeRow[];
  expenses: ExpenseRow[];
};

/** その日の代表ラベル（予定優先、なければシフト勤務先）。 */
function dayLabel(dateKey: string, data: DayData): string | null {
  const ev = data.events.find((e) => dateKeyFromIso(e.start_at) === dateKey);
  if (ev) return ev.title;
  const sh = data.shifts.find(
    (s) => dateKeyFromIso(s.start_at) === dateKey && isShiftCounted(s),
  );
  if (sh) return sh.workplace;
  return null;
}

export function CalendarGrid({
  weeks,
  data,
  selectedDate,
  todayKey,
  onSelect,
}: {
  weeks: CalendarDay[][];
  data: DayData;
  selectedDate: string | null;
  todayKey: string;
  onSelect: (dateKey: string) => void;
}) {
  return (
    <div className="w-full">
      <div className="grid grid-cols-7 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map((w, i) => (
          <div
            key={w}
            className={cn(
              "py-1",
              i === 0 && "text-expense",
              i === 6 && "text-primary",
            )}
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px rounded-md bg-border">
        {weeks.flat().map((d) => {
          const income = dailyIncomeYen(d.dateKey, data.shifts, data.incomes);
          const expense = dailyExpenseYen(d.dateKey, data.expenses);
          const label = dayLabel(d.dateKey, data);
          const isToday = d.dateKey === todayKey;
          const isSelected = d.dateKey === selectedDate;

          const aria = `${formatDateJa(d.dateKey)}${
            income ? ` 収入${income.toLocaleString()}円` : ""
          }${expense ? ` 支出${expense.toLocaleString()}円` : ""}`;

          return (
            <button
              key={d.dateKey}
              type="button"
              onClick={() => onSelect(d.dateKey)}
              aria-label={aria}
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-[68px] flex-col items-stretch gap-0.5 bg-background p-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !d.inCurrentMonth && "bg-muted/40 text-muted-foreground",
                isSelected && "ring-2 ring-primary",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-full text-xs",
                  isToday && "bg-primary text-primary-foreground font-bold",
                )}
              >
                {d.day}
              </span>
              {label ? (
                <span className="truncate text-[10px] leading-tight text-foreground/80">
                  {label}
                </span>
              ) : null}
              {income > 0 ? (
                <span className="truncate text-[10px] font-medium text-income">
                  +{income.toLocaleString()}
                </span>
              ) : null}
              {expense > 0 ? (
                <span className="truncate text-[10px] font-medium text-expense">
                  −{expense.toLocaleString()}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
