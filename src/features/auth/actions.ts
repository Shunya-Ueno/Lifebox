"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { credentialsSchema } from "@/lib/validation";

export type ActionResult = { ok: true } | { ok: false; error: string };

function parseCredentials(formData: FormData) {
  return credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
}

/** サインアップ。成功時はホームへリダイレクト（useActionState 互換シグネチャ）。 */
export async function signUp(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "入力が不正です" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  redirect("/");
}

/** ログイン。成功時はホームへリダイレクト（useActionState 互換シグネチャ）。 */
export async function login(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "入力が不正です" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  redirect("/");
}

/** ログアウト。ログイン画面へリダイレクト。 */
export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
