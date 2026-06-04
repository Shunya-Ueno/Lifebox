import { createClient } from "@/lib/supabase/server";
import { monthRange } from "@/features/monthly-summary/month-range";
import type { EventRow } from "@/types/database.types";

/** 指定月（start_at基準）の予定一覧を取得。 */
export async function listEventsByMonth(
  year: number,
  month: number,
): Promise<EventRow[]> {
  const supabase = await createClient();
  const { startIso, nextStartIso } = monthRange(year, month);

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .gte("start_at", startIso)
    .lt("start_at", nextStartIso)
    .order("start_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

/** 単一予定を取得（RLS により自分の行のみ）。 */
export async function getEvent(id: string): Promise<EventRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
