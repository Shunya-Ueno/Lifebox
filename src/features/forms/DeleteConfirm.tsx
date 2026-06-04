"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import type { ActionState } from "@/lib/action-result";

/** 削除前に確認ダイアログを出すボタン。 */
export function DeleteConfirm({
  onDelete,
  itemName,
  successMessage,
}: {
  onDelete: () => Promise<ActionState>;
  itemName: string;
  successMessage: string;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const handle = async () => {
    setPending(true);
    const result = await onDelete();
    setPending(false);
    if (result.ok) {
      toast.success(successMessage);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger
        className="inline-flex items-center gap-1 rounded-md p-1.5 text-destructive hover:bg-destructive/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`${itemName}を削除`}
      >
        <Trash2 className="size-4" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{itemName}を削除しますか？</AlertDialogTitle>
          <AlertDialogDescription>
            この操作は取り消せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>キャンセル</AlertDialogCancel>
          <AlertDialogAction onClick={handle} disabled={pending}>
            {pending ? "削除中…" : "削除する"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
