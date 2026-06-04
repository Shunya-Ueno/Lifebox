"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/features/forms/field";
import { INCOME_STATUSES } from "@/lib/validation";
import { INCOME_STATUS_LABELS } from "@/lib/labels";
import { createIncomeAction, updateIncomeAction } from "./actions";
import type { IncomeRow } from "@/types/database.types";

const formSchema = z.object({
  amount_yen: z.coerce.number().int().positive("金額は1円以上にしてください"),
  memo: z.string().trim().max(2000).optional(),
  received_on: z.string().min(1, "日付は必須です"),
  status: z.enum(INCOME_STATUSES),
});

type FormValues = z.input<typeof formSchema>;

export function IncomeFormDialog({
  open,
  onOpenChange,
  defaultDate,
  row,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  row?: IncomeRow | null;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

  React.useEffect(() => {
    if (!open) return;
    reset(
      row
        ? {
            amount_yen: row.amount_yen,
            memo: row.memo ?? "",
            received_on: row.received_on,
            status: row.status,
          }
        : {
            amount_yen: 0,
            memo: "",
            received_on: defaultDate,
            status: "planned",
          },
    );
  }, [open, row, defaultDate, reset]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      amount_yen: Number(values.amount_yen),
      memo: values.memo ? values.memo : null,
      received_on: values.received_on,
      status: values.status,
    };
    const result = row
      ? await updateIncomeAction(row.id, input)
      : await createIncomeAction(input);
    if (result.ok) {
      toast.success(row ? "収入を更新しました" : "収入を追加しました");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{row ? "収入を編集" : "収入を追加"}</DialogTitle>
          <DialogDescription>
            手入力収入のみ登録します（シフト給与はシフトから自動計算）。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field id="in-amount" label="金額（円）" error={errors.amount_yen?.message}>
            <Input id="in-amount" type="number" min={1} {...register("amount_yen")} />
          </Field>

          <Field id="in-date" label="受取日" error={errors.received_on?.message}>
            <Input id="in-date" type="date" {...register("received_on")} />
          </Field>

          <Field id="in-status" label="区分" error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="in-status">
                    <SelectValue placeholder="区分を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {INCOME_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {INCOME_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field id="in-memo" label="メモ（任意）" error={errors.memo?.message}>
            <Textarea id="in-memo" {...register("memo")} />
          </Field>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
