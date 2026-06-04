import type {
  EventCategory,
  ShiftStatus,
  ExpenseCategory,
  ExpenseStatus,
  IncomeStatus,
} from "@/types/database.types";

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  school: "学校",
  work: "仕事",
  hobby: "趣味",
  date: "デート",
  shopping: "買い物",
  other: "その他",
};

export const SHIFT_STATUS_LABELS: Record<ShiftStatus, string> = {
  planned: "予定",
  completed: "完了",
  cancelled: "キャンセル",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: "食費",
  transport: "交通",
  entertainment: "娯楽",
  study: "学習",
  medical: "医療",
  shopping: "買い物",
  housing: "住居",
  utilities: "光熱費",
  other: "その他",
};

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  planned: "予定",
  actual: "実績",
};

export const INCOME_STATUS_LABELS: Record<IncomeStatus, string> = {
  planned: "予定",
  actual: "実績",
};
