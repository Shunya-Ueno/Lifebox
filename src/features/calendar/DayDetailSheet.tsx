"use client";

import { Pencil } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { DeleteConfirm } from "@/features/forms/DeleteConfirm";
import { formatYen } from "@/lib/format";
import { formatDateJa, formatTimeUtc } from "@/lib/datetime";
import {
  EVENT_CATEGORY_LABELS,
  SHIFT_STATUS_LABELS,
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  INCOME_STATUS_LABELS,
} from "@/lib/labels";
import { shiftIncomeYen } from "@/features/shifts/calc";
import { deleteEventAction } from "@/features/events/actions";
import { deleteShiftAction } from "@/features/shifts/actions";
import { deleteExpenseAction } from "@/features/expenses/actions";
import { deleteIncomeAction } from "@/features/incomes/actions";
import type {
  EventRow,
  ShiftRow,
  IncomeRow,
  ExpenseRow,
} from "@/types/database.types";
import type { FormKind } from "./types";

type DayItems = {
  events: EventRow[];
  shifts: ShiftRow[];
  incomes: IncomeRow[];
  expenses: ExpenseRow[];
};

function IconEditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center gap-1 rounded-md p-1.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Pencil className="size-4" />
    </button>
  );
}

function Row({
  children,
  actions,
}: {
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-md border p-2">
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 items-center">{actions}</div>
    </li>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {empty ? (
        <p className="text-xs text-muted-foreground">登録がありません</p>
      ) : (
        <ul className="flex flex-col gap-2">{children}</ul>
      )}
    </div>
  );
}

export function DayDetailSheet({
  open,
  onOpenChange,
  dateKey,
  items,
  onEdit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateKey: string | null;
  items: DayItems;
  onEdit: (kind: FormKind, row: EventRow | ShiftRow | ExpenseRow | IncomeRow) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{dateKey ? formatDateJa(dateKey) : "日別詳細"}</SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-5">
          <Section title="予定" empty={items.events.length === 0}>
            {items.events.map((e) => (
              <Row
                key={e.id}
                actions={
                  <>
                    <IconEditButton label="予定を編集" onClick={() => onEdit("event", e)} />
                    <DeleteConfirm
                      itemName="予定"
                      successMessage="予定を削除しました"
                      onDelete={() => deleteEventAction(e.id)}
                    />
                  </>
                }
              >
                <p className="truncate text-sm font-medium">{e.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatTimeUtc(e.start_at)}–{formatTimeUtc(e.end_at)} ・{" "}
                  {EVENT_CATEGORY_LABELS[e.category]}
                </p>
              </Row>
            ))}
          </Section>

          <Section title="シフト" empty={items.shifts.length === 0}>
            {items.shifts.map((s) => (
              <Row
                key={s.id}
                actions={
                  <>
                    <IconEditButton label="シフトを編集" onClick={() => onEdit("shift", s)} />
                    <DeleteConfirm
                      itemName="シフト"
                      successMessage="シフトを削除しました"
                      onDelete={() => deleteShiftAction(s.id)}
                    />
                  </>
                }
              >
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  {s.workplace}
                  <Badge variant={s.status === "cancelled" ? "default" : "income"}>
                    {SHIFT_STATUS_LABELS[s.status]}
                  </Badge>
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatTimeUtc(s.start_at)}–{formatTimeUtc(s.end_at)} ・ 休憩
                  {s.break_minutes}分 ・ 時給{formatYen(s.hourly_wage_yen)}
                </p>
                <p className="text-xs text-income">
                  予測給与 {formatYen(shiftIncomeYen(s))}
                  {s.status === "cancelled" ? "（集計外）" : ""}
                </p>
              </Row>
            ))}
          </Section>

          <Section title="収入（手入力）" empty={items.incomes.length === 0}>
            {items.incomes.map((i) => (
              <Row
                key={i.id}
                actions={
                  <>
                    <IconEditButton label="収入を編集" onClick={() => onEdit("income", i)} />
                    <DeleteConfirm
                      itemName="収入"
                      successMessage="収入を削除しました"
                      onDelete={() => deleteIncomeAction(i.id)}
                    />
                  </>
                }
              >
                <p className="flex items-center gap-2 text-sm font-medium text-income">
                  +{formatYen(i.amount_yen)}
                  <Badge variant={i.status}>{INCOME_STATUS_LABELS[i.status]}</Badge>
                </p>
                {i.memo ? (
                  <p className="truncate text-xs text-muted-foreground">{i.memo}</p>
                ) : null}
              </Row>
            ))}
          </Section>

          <Section title="支出" empty={items.expenses.length === 0}>
            {items.expenses.map((e) => (
              <Row
                key={e.id}
                actions={
                  <>
                    <IconEditButton label="支出を編集" onClick={() => onEdit("expense", e)} />
                    <DeleteConfirm
                      itemName="支出"
                      successMessage="支出を削除しました"
                      onDelete={() => deleteExpenseAction(e.id)}
                    />
                  </>
                }
              >
                <p className="flex items-center gap-2 text-sm font-medium text-expense">
                  −{formatYen(e.amount_yen)}
                  <Badge variant={e.status}>{EXPENSE_STATUS_LABELS[e.status]}</Badge>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {EXPENSE_CATEGORY_LABELS[e.category]}
                  {e.memo ? ` ・ ${e.memo}` : ""}
                </p>
              </Row>
            ))}
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
