"use server";

import { revalidatePath } from "next/cache";

import { createIncome, updateIncome, deleteIncome } from "./mutations";
import { incomeInputSchema, type IncomeInput } from "@/lib/validation";
import { type ActionState, toActionError } from "@/lib/action-result";

export async function createIncomeAction(
  input: IncomeInput,
): Promise<ActionState> {
  try {
    const data = incomeInputSchema.parse(input);
    await createIncome(data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateIncomeAction(
  id: string,
  input: IncomeInput,
): Promise<ActionState> {
  try {
    const data = incomeInputSchema.parse(input);
    await updateIncome(id, data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteIncomeAction(id: string): Promise<ActionState> {
  try {
    await deleteIncome(id);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
