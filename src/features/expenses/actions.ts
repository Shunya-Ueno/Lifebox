"use server";

import { revalidatePath } from "next/cache";

import { createExpense, updateExpense, deleteExpense } from "./mutations";
import { expenseInputSchema, type ExpenseInput } from "@/lib/validation";
import { type ActionState, toActionError } from "@/lib/action-result";

export async function createExpenseAction(
  input: ExpenseInput,
): Promise<ActionState> {
  try {
    const data = expenseInputSchema.parse(input);
    await createExpense(data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateExpenseAction(
  id: string,
  input: ExpenseInput,
): Promise<ActionState> {
  try {
    const data = expenseInputSchema.parse(input);
    await updateExpense(id, data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteExpenseAction(id: string): Promise<ActionState> {
  try {
    await deleteExpense(id);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
