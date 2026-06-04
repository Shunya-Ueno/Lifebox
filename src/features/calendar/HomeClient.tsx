"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Briefcase,
  Wallet,
  TrendingUp,
  Settings2,
  UserCircle2,
  CalendarClock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { SummaryBar } from "@/features/monthly-summary/SummaryBar";
import { CalendarGrid } from "./CalendarGrid";
import { DayDetailSheet } from "./DayDetailSheet";
import { buildMonthMatrix, itemsOfDay } from "./calc";
import type { FormKind } from "./types";
import { todayKey } from "@/lib/datetime";
import { logout } from "@/features/auth/actions";

import { EventFormDialog } from "@/features/events/EventFormDialog";
import { ShiftFormDialog } from "@/features/shifts/ShiftFormDialog";
import { ExpenseFormDialog } from "@/features/expenses/ExpenseFormDialog";
import { IncomeFormDialog } from "@/features/incomes/IncomeFormDialog";
import { MonthlySettingFormDialog } from "@/features/monthly-summary/MonthlySettingFormDialog";
import { ProfileFormDialog } from "@/features/profile/ProfileFormDialog";

import type { MonthlySummary } from "@/features/monthly-summary/calc";
import type {
  EventRow,
  ShiftRow,
  ExpenseRow,
  IncomeRow,
} from "@/types/database.types";

type AnyRow = EventRow | ShiftRow | ExpenseRow | IncomeRow;

export function HomeClient({
  year,
  month,
  summary,
  events,
  shifts,
  incomes,
  expenses,
  monthStart,
  openingBalanceYen,
  userEmail,
  displayName,
}: {
  year: number;
  month: number;
  summary: MonthlySummary;
  events: EventRow[];
  shifts: ShiftRow[];
  incomes: IncomeRow[];
  expenses: ExpenseRow[];
  monthStart: string;
  openingBalanceYen: number;
  userEmail: string | null;
  displayName: string | null;
}) {
  const router = useRouter();
  const weeks = React.useMemo(
    () => buildMonthMatrix(year, month),
    [year, month],
  );
  const data = React.useMemo(
    () => ({ events, shifts, incomes, expenses }),
    [events, shifts, incomes, expenses],
  );

  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [activeForm, setActiveForm] = React.useState<{
    kind: FormKind;
    row?: AnyRow;
  } | null>(null);
  const [settingOpen, setSettingOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  const monthFirst = `${monthStart}`;
  const tKey = todayKey();
  const formDefaultDate =
    selectedDate ?? (tKey.startsWith(monthStart.slice(0, 7)) ? tKey : monthFirst);

  const goMonth = (deltaMonths: number) => {
    const base = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
    router.push(`/?y=${base.getUTCFullYear()}&m=${base.getUTCMonth() + 1}`);
  };

  const goToday = () => {
    const now = new Date();
    router.push(`/?y=${now.getFullYear()}&m=${now.getMonth() + 1}`);
    setSelectedDate(now.toISOString().slice(0, 10));
    setDetailOpen(true);
  };

  const selectDay = (dateKey: string) => {
    setSelectedDate(dateKey);
    setDetailOpen(true);
  };

  const openAdd = (kind: FormKind) => {
    setDetailOpen(false);
    setActiveForm({ kind });
  };

  const openEdit = (kind: FormKind, row: AnyRow) => {
    setDetailOpen(false);
    setActiveForm({ kind, row });
  };

  const dayItems = selectedDate
    ? itemsOfDay(selectedDate, data)
    : { events: [], shifts: [], incomes: [], expenses: [] };

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-3 p-3 pb-24">
      {/* 1. ヘッダー */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-5 text-primary" aria-hidden="true" />
          <h1 className="text-lg font-bold">Lifebox</h1>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="前の月"
            onClick={() => goMonth(-1)}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-[5.5rem] text-center text-sm font-semibold tabular-nums">
            {year}年{month}月
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="次の月"
            onClick={() => goMonth(1)}
          >
            <ChevronRight />
          </Button>
          <Button variant="outline" size="sm" onClick={goToday}>
            今日
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="ユーザーメニュー">
                <UserCircle2 />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="truncate">
                {displayName || userEmail || "ユーザー"}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
                <UserCircle2 /> 表示名を変更
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setSettingOpen(true)}>
                <Settings2 /> 月初残高を設定
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <form action={logout} className="w-full">
                  <button type="submit" className="w-full text-left">
                    ログアウト
                  </button>
                </form>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* 2. コンパクトな月間サマリー */}
      <SummaryBar summary={summary} />

      {/* 3. 月間カレンダー（主役） */}
      <CalendarGrid
        weeks={weeks}
        data={data}
        selectedDate={selectedDate}
        todayKey={tKey}
        onSelect={selectDay}
      />

      <p className="text-center text-xs text-muted-foreground">
        日付をタップすると、その日の予定・シフト・収入・支出を確認・編集できます。
      </p>

      {/* 4. 選択日の詳細 */}
      <DayDetailSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        dateKey={selectedDate}
        items={dayItems}
        onEdit={openEdit}
      />

      {/* 5. 追加ボタン（FAB） */}
      <div className="fixed bottom-5 right-5 z-40">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="size-14 rounded-full shadow-lg" aria-label="追加">
              <Plus className="size-6" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end">
            <DropdownMenuItem onSelect={() => openAdd("event")}>
              <CalendarDays /> 予定を追加
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openAdd("shift")}>
              <Briefcase /> シフトを追加
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openAdd("expense")}>
              <Wallet /> 支出を追加
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openAdd("income")}>
              <TrendingUp /> 収入を追加
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setSettingOpen(true)}>
              <Settings2 /> 月初残高を設定
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* フォームダイアログ群 */}
      <EventFormDialog
        open={activeForm?.kind === "event"}
        onOpenChange={(o) => !o && setActiveForm(null)}
        defaultDate={formDefaultDate}
        row={activeForm?.kind === "event" ? (activeForm.row as EventRow) : null}
      />
      <ShiftFormDialog
        open={activeForm?.kind === "shift"}
        onOpenChange={(o) => !o && setActiveForm(null)}
        defaultDate={formDefaultDate}
        row={activeForm?.kind === "shift" ? (activeForm.row as ShiftRow) : null}
      />
      <ExpenseFormDialog
        open={activeForm?.kind === "expense"}
        onOpenChange={(o) => !o && setActiveForm(null)}
        defaultDate={formDefaultDate}
        row={activeForm?.kind === "expense" ? (activeForm.row as ExpenseRow) : null}
      />
      <IncomeFormDialog
        open={activeForm?.kind === "income"}
        onOpenChange={(o) => !o && setActiveForm(null)}
        defaultDate={formDefaultDate}
        row={activeForm?.kind === "income" ? (activeForm.row as IncomeRow) : null}
      />
      <MonthlySettingFormDialog
        open={settingOpen}
        onOpenChange={setSettingOpen}
        monthStart={monthStart}
        currentBalanceYen={openingBalanceYen}
      />
      <ProfileFormDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        currentDisplayName={displayName}
      />
    </main>
  );
}
