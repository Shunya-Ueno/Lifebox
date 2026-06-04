import Link from "next/link";

import { login } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/AuthForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Lifebox にログイン</h1>
      <AuthForm action={login} submitLabel="ログイン" />
      <p className="text-sm text-gray-600">
        アカウントが無い場合は{" "}
        <Link href="/signup" className="underline">
          サインアップ
        </Link>
      </p>
    </main>
  );
}
