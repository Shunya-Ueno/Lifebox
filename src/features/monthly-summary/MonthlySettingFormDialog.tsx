"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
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
import { Field } from "@/features/forms/field";
import { saveMonthlySettingAction } from "./actions";

const formSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "対象月を選択してください"),
  opening_balance_yen: z.coerce.number().int("整数で入力してください"),
});

type FormValues = z.input<typeof formSchema>;

export function MonthlySettingFormDialog({
  open,
  onOpenChange,
  monthStart,
  currentBalanceYen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 'YYYY-MM-01' */
  monthStart: string;
  currentBalanceYen: number;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

  React.useEffect(() => {
    if (!open) return;
    reset({
      month: monthStart.slice(0, 7),
      opening_balance_yen: currentBalanceYen,
    });
  }, [open, monthStart, currentBalanceYen, reset]);

  const onSubmit = async (values: FormValues) => {
    const result = await saveMonthlySettingAction({
      month_start: `${values.month}-01`,
      opening_balance_yen: Number(values.opening_balance_yen),
    });
    if (result.ok) {
      toast.success("月初残高を設定しました");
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
          <DialogTitle>月初残高を設定</DialogTitle>
          <DialogDescription>
            月末予測残高の計算起点になります。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field id="ms-month" label="対象月" error={errors.month?.message}>
            <Input id="ms-month" type="month" {...register("month")} />
          </Field>
          <Field
            id="ms-balance"
            label="月初残高（円）"
            error={errors.opening_balance_yen?.message}
          >
            <Input
              id="ms-balance"
              type="number"
              {...register("opening_balance_yen")}
            />
          </Field>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
