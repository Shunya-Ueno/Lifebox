import { createClient } from "@/lib/supabase/server";
import { monthRange } from "@/features/monthly-summary/month-range";
import type { ExpenseRow } from "@/types/database.types";

/** 指定月（spent_on基準）の支出一覧を取得。 */
export async function listExpensesByMonth(
  year: number,
  month: number,
): Promise<ExpenseRow[]> {
  const supabase = await createClient();
  const { firstDate, lastDate } = monthRange(year, month);

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .gte("spent_on", firstDate)
    .lte("spent_on", lastDate)
    .order("spent_on", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getExpense(id: string): Promise<ExpenseRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
