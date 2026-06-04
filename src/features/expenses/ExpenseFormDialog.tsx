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
import { EXPENSE_CATEGORIES, EXPENSE_STATUSES } from "@/lib/validation";
import { EXPENSE_CATEGORY_LABELS, EXPENSE_STATUS_LABELS } from "@/lib/labels";
import { createExpenseAction, updateExpenseAction } from "./actions";
import type { ExpenseRow } from "@/types/database.types";

const formSchema = z.object({
  amount_yen: z.coerce.number().int().positive("金額は1円以上にしてください"),
  category: z.enum(EXPENSE_CATEGORIES),
  memo: z.string().trim().max(2000).optional(),
  spent_on: z.string().min(1, "日付は必須です"),
  status: z.enum(EXPENSE_STATUSES),
});

type FormValues = z.input<typeof formSchema>;

export function ExpenseFormDialog({
  open,
  onOpenChange,
  defaultDate,
  row,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  row?: ExpenseRow | null;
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
            category: row.category,
            memo: row.memo ?? "",
            spent_on: row.spent_on,
            status: row.status,
          }
        : {
            amount_yen: 0,
            category: "food",
            memo: "",
            spent_on: defaultDate,
            status: "planned",
          },
    );
  }, [open, row, defaultDate, reset]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      amount_yen: Number(values.amount_yen),
      category: values.category,
      memo: values.memo ? values.memo : null,
      spent_on: values.spent_on,
      status: values.status,
    };
    const result = row
      ? await updateExpenseAction(row.id, input)
      : await createExpenseAction(input);
    if (result.ok) {
      toast.success(row ? "支出を更新しました" : "支出を追加しました");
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
          <DialogTitle>{row ? "支出を編集" : "支出を追加"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field id="ex-amount" label="金額（円）" error={errors.amount_yen?.message}>
            <Input id="ex-amount" type="number" min={1} {...register("amount_yen")} />
          </Field>

          <Field id="ex-category" label="カテゴリ" error={errors.category?.message}>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="ex-category">
                    <SelectValue placeholder="カテゴリを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {EXPENSE_CATEGORY_LABELS[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field id="ex-date" label="支出日" error={errors.spent_on?.message}>
            <Input id="ex-date" type="date" {...register("spent_on")} />
          </Field>

          <Field id="ex-status" label="区分" error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="ex-status">
                    <SelectValue placeholder="区分を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {EXPENSE_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field id="ex-memo" label="メモ（任意）" error={errors.memo?.message}>
            <Textarea id="ex-memo" {...register("memo")} />
          </Field>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
