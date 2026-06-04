import { createClient } from "@/lib/supabase/server";
import { monthRange } from "@/features/monthly-summary/month-range";
import type { IncomeRow } from "@/types/database.types";

/** 指定月（received_on基準）の手入力収入一覧を取得。シフト給与は含まない。 */
export async function listIncomesByMonth(
  year: number,
  month: number,
): Promise<IncomeRow[]> {
  const supabase = await createClient();
  const { firstDate, lastDate } = monthRange(year, month);

  const { data, error } = await supabase
    .from("incomes")
    .select("*")
    .gte("received_on", firstDate)
    .lte("received_on", lastDate)
    .order("received_on", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getIncome(id: string): Promise<IncomeRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incomes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
