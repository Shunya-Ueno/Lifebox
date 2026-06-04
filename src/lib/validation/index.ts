import { z } from "zod";

/**
 * 入力バリデーション（Zod）。
 * DB 制約（supabase/migrations/0001_init.sql）と矛盾しないよう定義する。
 * - 金額は正の整数（円）
 * - end_at > start_at
 * - break_minutes >= 0, hourly_wage_yen >= 0
 * - month_start は月初日
 */

const isoDateTime = z.iso.datetime({ offset: true });
const isoDate = z.iso.date();

export const EVENT_CATEGORIES = [
  "school",
  "work",
  "hobby",
  "date",
  "shopping",
  "other",
] as const;

export const SHIFT_STATUSES = ["planned", "completed", "cancelled"] as const;

export const EXPENSE_CATEGORIES = [
  "food",
  "transport",
  "entertainment",
  "study",
  "medical",
  "shopping",
  "housing",
  "utilities",
  "other",
] as const;

export const EXPENSE_STATUSES = ["planned", "actual"] as const;
export const INCOME_STATUSES = ["planned", "actual"] as const;

// ---- event ----
export const eventInputSchema = z
  .object({
    title: z.string().trim().min(1, "タイトルは必須です").max(200),
    description: z.string().trim().max(2000).nullish(),
    category: z.enum(EVENT_CATEGORIES).default("other"),
    start_at: isoDateTime,
    end_at: isoDateTime,
  })
  .refine((v) => new Date(v.end_at) > new Date(v.start_at), {
    message: "終了時刻は開始時刻より後にしてください",
    path: ["end_at"],
  });
export type EventInput = z.infer<typeof eventInputSchema>;

// ---- shift ----
export const shiftInputSchema = z
  .object({
    workplace: z.string().trim().min(1, "勤務先は必須です").max(200),
    start_at: isoDateTime,
    end_at: isoDateTime,
    break_minutes: z.coerce
      .number()
      .int("分単位の整数で入力してください")
      .min(0, "休憩時間は0以上にしてください")
      .default(0),
    hourly_wage_yen: z.coerce
      .number()
      .int("円単位の整数で入力してください")
      .min(0, "時給は0以上にしてください"),
    status: z.enum(SHIFT_STATUSES).default("planned"),
  })
  .refine((v) => new Date(v.end_at) > new Date(v.start_at), {
    message: "終了時刻は開始時刻より後にしてください",
    path: ["end_at"],
  });
export type ShiftInput = z.infer<typeof shiftInputSchema>;

// ---- expense ----
export const expenseInputSchema = z.object({
  amount_yen: z.coerce
    .number()
    .int("円単位の整数で入力してください")
    .positive("金額は1円以上にしてください"),
  category: z.enum(EXPENSE_CATEGORIES).default("other"),
  memo: z.string().trim().max(2000).nullish(),
  spent_on: isoDate,
  status: z.enum(EXPENSE_STATUSES).default("planned"),
});
export type ExpenseInput = z.infer<typeof expenseInputSchema>;

// ---- income （手入力収入のみ。シフト給与は含めない）----
export const incomeInputSchema = z.object({
  amount_yen: z.coerce
    .number()
    .int("円単位の整数で入力してください")
    .positive("金額は1円以上にしてください"),
  memo: z.string().trim().max(2000).nullish(),
  received_on: isoDate,
  status: z.enum(INCOME_STATUSES).default("planned"),
});
export type IncomeInput = z.infer<typeof incomeInputSchema>;

// ---- monthly setting ----
export const monthlySettingInputSchema = z.object({
  month_start: isoDate.refine(
    (d) => /^\d{4}-\d{2}-01$/.test(d),
    "月初日（YYYY-MM-01）を指定してください",
  ),
  opening_balance_yen: z.coerce
    .number()
    .int("円単位の整数で入力してください")
    .default(0),
});
export type MonthlySettingInput = z.infer<typeof monthlySettingInputSchema>;

// ---- auth ----
export const credentialsSchema = z.object({
  email: z.email("メールアドレスの形式が正しくありません"),
  password: z.string().min(8, "パスワードは8文字以上にしてください").max(72),
});
export type Credentials = z.infer<typeof credentialsSchema>;
