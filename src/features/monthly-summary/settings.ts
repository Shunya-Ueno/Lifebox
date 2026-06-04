import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import {
  monthlySettingInputSchema,
  type MonthlySettingInput,
} from "@/lib/validation";
import type { MonthlySettingRow } from "@/types/database.types";

/** 指定月の月初残高設定を取得（未設定なら null）。 */
export async function getMonthlySetting(
  monthStart: string,
): Promise<MonthlySettingRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monthly_settings")
    .select("*")
    .eq("month_start", monthStart)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * 月初残高を設定（upsert）。(user_id, month_start) で一意。
 */
export async function upsertMonthlySetting(
  input: MonthlySettingInput,
): Promise<MonthlySettingRow> {
  const data = monthlySettingInputSchema.parse(input);
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("monthly_settings")
    .upsert(
      { ...data, user_id: user.id },
      { onConflict: "user_id,month_start" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return row;
}
