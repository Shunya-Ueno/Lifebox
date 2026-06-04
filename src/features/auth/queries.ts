import { createClient } from "@/lib/supabase/server";

/** 現在のセッション（無ければ null）。 */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

/**
 * 認証済みユーザーを取得（検証済み）。
 * getUser は Auth サーバーへ問い合わせてトークンを検証するため、保護判定に使う。
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** 認証必須。未認証なら例外（呼び出し側でリダイレクト等を行う）。 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}
