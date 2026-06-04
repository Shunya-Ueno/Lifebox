import { z } from "zod";

/**
 * 公開環境変数（ブラウザに露出してよいもののみ）。
 * service_role キーはここに含めない（サーバー専用で扱う）。
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

function loadPublicEnv() {
  // Next.js は NEXT_PUBLIC_* をビルド時にインライン展開するため、
  // process.env からプロパティを直接参照する。
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(
      `環境変数が不正です。 .env.local を確認してください。\n${issues}`,
    );
  }

  return parsed.data;
}

export const publicEnv = loadPublicEnv();
