import { ZodError } from "zod";

/** Server Action の共通戻り値。UI はこれを見てトースト/フィールドエラーを表示する。 */
export type ActionState =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** 例外を ActionState に変換する。認証エラー・Zod エラー・DB エラーを区別。 */
export function toActionError(e: unknown): ActionState {
  if (e instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of e.issues) {
      const key = issue.path.join(".") || "_";
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "入力内容を確認してください", fieldErrors };
  }
  const message = e instanceof Error ? e.message : String(e);
  if (message === "UNAUTHENTICATED") {
    return { ok: false, error: "ログインが必要です。再度ログインしてください。" };
  }
  return { ok: false, error: `保存に失敗しました: ${message}` };
}
