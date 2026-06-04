import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import { expenseInputSchema, type ExpenseInput } from "@/lib/validation";
import type { ExpenseRow } from "@/types/database.types";

export async function createExpense(input: ExpenseInput): Promise<ExpenseRow> {
  const data = expenseInputSchema.parse(input);
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("expenses")
    .insert({ ...data, user_id: user.id })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function updateExpense(
  id: string,
  input: ExpenseInput,
): Promise<ExpenseRow> {
  const data = expenseInputSchema.parse(input);
  await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("expenses")
    .update(data)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function deleteExpense(id: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) throw error;
}
