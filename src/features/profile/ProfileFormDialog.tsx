"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/features/forms/field";
import { updateDisplayNameAction } from "./actions";

export function ProfileFormDialog({
  open,
  onOpenChange,
  currentDisplayName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDisplayName: string | null;
}) {
  const router = useRouter();
  const { register, handleSubmit, reset, formState } = useForm<{
    display_name: string;
  }>();

  React.useEffect(() => {
    if (open) reset({ display_name: currentDisplayName ?? "" });
  }, [open, currentDisplayName, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const result = await updateDisplayNameAction(values.display_name);
    if (result.ok) {
      toast.success("表示名を更新しました");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>表示名を変更</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <Field id="pf-name" label="表示名">
            <Input
              id="pf-name"
              placeholder="例: しゅん"
              {...register("display_name")}
            />
          </Field>
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
