import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/queries";
import { eventInputSchema, type EventInput } from "@/lib/validation";
import type { EventRow } from "@/types/database.types";

/** 予定を作成。user_id は認証済みユーザーから付与（RLS と整合）。 */
export async function createEvent(input: EventInput): Promise<EventRow> {
  const data = eventInputSchema.parse(input);
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("events")
    .insert({ ...data, user_id: user.id })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

/** 予定を更新（自分の行のみ。RLS で保護）。 */
export async function updateEvent(
  id: string,
  input: EventInput,
): Promise<EventRow> {
  const data = eventInputSchema.parse(input);
  await requireUser();
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("events")
    .update(data)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

/** 予定を削除。 */
export async function deleteEvent(id: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) throw error;
}
