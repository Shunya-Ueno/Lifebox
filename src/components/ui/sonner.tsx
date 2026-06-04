"use client";

import { Toaster as SonnerToaster } from "sonner";

/** トースト通知（操作成功/失敗フィードバック）。layout に1つ配置する。 */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      richColors
      toastOptions={{ duration: 3000 }}
    />
  );
}
