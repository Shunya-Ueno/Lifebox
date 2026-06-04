import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database.types";

/** 現在のユーザーのプロフィールを取得（未作成なら null）。 */
export async function getProfile(): Promise<ProfileRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
