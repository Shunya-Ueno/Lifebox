import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import { shiftInputSchema, type ShiftInput } from "@/lib/validation";
import type { ShiftRow } from "@/types/database.types";

/**
 * シフトを作成。
 * 注意: シフト給与は incomes に複製しない。給与は shifts から都度算出する。
 */
export async function createShift(input: ShiftInput): Promise<ShiftRow> {
  const data = shiftInputSchema.parse(input);
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("shifts")
    .insert({ ...data, user_id: user.id })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function updateShift(
  id: string,
  input: ShiftInput,
): Promise<ShiftRow> {
  const data = shiftInputSchema.parse(input);
  await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("shifts")
    .update(data)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function deleteShift(id: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("shifts").delete().eq("id", id);
  if (error) throw error;
}
