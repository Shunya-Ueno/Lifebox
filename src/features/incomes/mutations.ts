import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import { incomeInputSchema, type IncomeInput } from "@/lib/validation";
import type { IncomeRow } from "@/types/database.types";

/** 手入力収入を作成（シフト給与は保存しない。incomes は手入力専用）。 */
export async function createIncome(input: IncomeInput): Promise<IncomeRow> {
  const data = incomeInputSchema.parse(input);
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("incomes")
    .insert({ ...data, user_id: user.id })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function updateIncome(
  id: string,
  input: IncomeInput,
): Promise<IncomeRow> {
  const data = incomeInputSchema.parse(input);
  await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("incomes")
    .update(data)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function deleteIncome(id: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("incomes").delete().eq("id", id);
  if (error) throw error;
}
