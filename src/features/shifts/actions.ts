"use server";

import { revalidatePath } from "next/cache";

import { createShift, updateShift, deleteShift } from "./mutations";
import { shiftInputSchema, type ShiftInput } from "@/lib/validation";
import { type ActionState, toActionError } from "@/lib/action-result";

export async function createShiftAction(input: ShiftInput): Promise<ActionState> {
  try {
    const data = shiftInputSchema.parse(input);
    await createShift(data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateShiftAction(
  id: string,
  input: ShiftInput,
): Promise<ActionState> {
  try {
    const data = shiftInputSchema.parse(input);
    await updateShift(id, data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteShiftAction(id: string): Promise<ActionState> {
  try {
    await deleteShift(id);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
