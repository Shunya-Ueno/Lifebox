"use client";

import * as React from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/features/forms/field";
import { SHIFT_STATUSES } from "@/lib/validation";
import { SHIFT_STATUS_LABELS } from "@/lib/labels";
import { localInputToIso, isoToLocalInput } from "@/lib/datetime";
import { formatYen } from "@/lib/format";
import { shiftIncomePreviewYen } from "./calc";
import { createShiftAction, updateShiftAction } from "./actions";
import type { ShiftRow } from "@/types/database.types";

const formSchema = z
  .object({
    workplace: z.string().trim().min(1, "勤務先は必須です").max(200),
    startLocal: z.string().min(1, "開始時刻は必須です"),
    endLocal: z.string().min(1, "終了時刻は必須です"),
    break_minutes: z.coerce.number().int().min(0, "休憩は0以上にしてください"),
    hourly_wage_yen: z.coerce.number().int().min(0, "時給は0以上にしてください"),
    status: z.enum(SHIFT_STATUSES),
  })
  .refine((v) => new Date(v.endLocal) > new Date(v.startLocal), {
    message: "終了時刻は開始時刻より後にしてください",
    path: ["endLocal"],
  });

type FormValues = z.input<typeof formSchema>;

export function ShiftFormDialog({
  open,
  onOpenChange,
  defaultDate,
  row,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  row?: ShiftRow | null;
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
            workplace: row.workplace,
            startLocal: isoToLocalInput(row.start_at),
            endLocal: isoToLocalInput(row.end_at),
            break_minutes: row.break_minutes,
            hourly_wage_yen: row.hourly_wage_yen,
            status: row.status,
          }
        : {
            workplace: "",
            startLocal: `${defaultDate}T09:00`,
            endLocal: `${defaultDate}T17:00`,
            break_minutes: 0,
            hourly_wage_yen: 1000,
            status: "planned",
          },
    );
  }, [open, row, defaultDate, reset]);

  // リアルタイム給与プレビュー（useWatch は React Compiler 互換）
  const w = useWatch({ control });
  const preview = shiftIncomePreviewYen({
    startAtIso: w.startLocal ? localInputToIso(w.startLocal) : "",
    endAtIso: w.endLocal ? localInputToIso(w.endLocal) : "",
    breakMinutes: Number(w.break_minutes) || 0,
    hourlyWageYen: Number(w.hourly_wage_yen) || 0,
  });

  const onSubmit = async (values: FormValues) => {
    const input = {
      workplace: values.workplace,
      start_at: localInputToIso(values.startLocal),
      end_at: localInputToIso(values.endLocal),
      break_minutes: Number(values.break_minutes),
      hourly_wage_yen: Number(values.hourly_wage_yen),
      status: values.status,
    };
    const result = row
      ? await updateShiftAction(row.id, input)
      : await createShiftAction(input);
    if (result.ok) {
      toast.success(row ? "シフトを更新しました" : "シフトを追加しました");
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
          <DialogTitle>{row ? "シフトを編集" : "シフトを追加"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field
            id="sh-workplace"
            label="勤務先"
            error={errors.workplace?.message}
          >
            <Input id="sh-workplace" {...register("workplace")} />
          </Field>

          <Field id="sh-start" label="開始" error={errors.startLocal?.message}>
            <Input
              id="sh-start"
              type="datetime-local"
              {...register("startLocal")}
            />
          </Field>
          <Field id="sh-end" label="終了" error={errors.endLocal?.message}>
            <Input id="sh-end" type="datetime-local" {...register("endLocal")} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field
              id="sh-break"
              label="休憩（分）"
              error={errors.break_minutes?.message}
            >
              <Input
                id="sh-break"
                type="number"
                min={0}
                {...register("break_minutes")}
              />
            </Field>
            <Field
              id="sh-wage"
              label="時給（円）"
              error={errors.hourly_wage_yen?.message}
            >
              <Input
                id="sh-wage"
                type="number"
                min={0}
                {...register("hourly_wage_yen")}
              />
            </Field>
          </div>

          <Field id="sh-status" label="状態" error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="sh-status">
                    <SelectValue placeholder="状態を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {SHIFT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SHIFT_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          {/* リアルタイム給与プレビュー */}
          <div
            className="rounded-md bg-accent p-3 text-accent-foreground"
            aria-live="polite"
          >
            <p className="text-xs">予測給与（自動計算）</p>
            <p className="text-xl font-bold">
              {preview === null ? "—" : formatYen(preview)}
            </p>
            {w.status === "cancelled" ? (
              <p className="text-xs">※ キャンセルは集計に含まれません</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
