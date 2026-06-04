import { createClient } from "@/lib/supabase/server";
import { monthRange } from "@/features/monthly-summary/month-range";
import type { ShiftRow } from "@/types/database.types";

/** 指定月（start_at基準）のシフト一覧を取得。 */
export async function listShiftsByMonth(
  year: number,
  month: number,
): Promise<ShiftRow[]> {
  const supabase = await createClient();
  const { startIso, nextStartIso } = monthRange(year, month);

  const { data, error } = await supabase
    .from("shifts")
    .select("*")
    .gte("start_at", startIso)
    .lt("start_at", nextStartIso)
    .order("start_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getShift(id: string): Promise<ShiftRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shifts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
