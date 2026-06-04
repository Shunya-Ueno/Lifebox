import Link from "next/link";

import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/AuthForm";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Lifebox に新規登録</h1>
      <AuthForm action={signUp} submitLabel="サインアップ" />
      <p className="text-sm text-gray-600">
        既にアカウントがある場合は{" "}
        <Link href="/login" className="underline">
          ログイン
        </Link>
      </p>
    </main>
  );
}
