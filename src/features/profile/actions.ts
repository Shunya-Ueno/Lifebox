"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import { type ActionState, toActionError } from "@/lib/action-result";

const displayNameSchema = z.object({
  display_name: z.string().trim().max(100).nullish(),
});

/** 表示名を更新する。 */
export async function updateDisplayNameAction(
  displayName: string,
): Promise<ActionState> {
  try {
    const { display_name } = displayNameSchema.parse({
      display_name: displayName,
    });
    const user = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: display_name || null })
      .eq("id", user.id);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
