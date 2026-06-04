"use server";

import { revalidatePath } from "next/cache";

import { upsertMonthlySetting } from "./settings";
import {
  monthlySettingInputSchema,
  type MonthlySettingInput,
} from "@/lib/validation";
import { type ActionState, toActionError } from "@/lib/action-result";

export async function saveMonthlySettingAction(
  input: MonthlySettingInput,
): Promise<ActionState> {
  try {
    const data = monthlySettingInputSchema.parse(input);
    await upsertMonthlySetting(data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
