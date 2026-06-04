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
import { EVENT_CATEGORIES } from "@/lib/validation";
import { EVENT_CATEGORY_LABELS } from "@/lib/labels";
import { localInputToIso, isoToLocalInput } from "@/lib/datetime";
import { createEventAction, updateEventAction } from "./actions";
import type { EventRow } from "@/types/database.types";

const formSchema = z
  .object({
    title: z.string().trim().min(1, "タイトルは必須です").max(200),
    description: z.string().trim().max(2000).optional(),
    category: z.enum(EVENT_CATEGORIES),
    startLocal: z.string().min(1, "開始時刻は必須です"),
    endLocal: z.string().min(1, "終了時刻は必須です"),
  })
  .refine((v) => new Date(v.endLocal) > new Date(v.startLocal), {
    message: "終了時刻は開始時刻より後にしてください",
    path: ["endLocal"],
  });

type FormValues = z.infer<typeof formSchema>;

export function EventFormDialog({
  open,
  onOpenChange,
  defaultDate,
  row,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  row?: EventRow | null;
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
            title: row.title,
            description: row.description ?? "",
            category: row.category,
            startLocal: isoToLocalInput(row.start_at),
            endLocal: isoToLocalInput(row.end_at),
          }
        : {
            title: "",
            description: "",
            category: "other",
            startLocal: `${defaultDate}T09:00`,
            endLocal: `${defaultDate}T10:00`,
          },
    );
  }, [open, row, defaultDate, reset]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      title: values.title,
      description: values.description ? values.description : null,
      category: values.category,
      start_at: localInputToIso(values.startLocal),
      end_at: localInputToIso(values.endLocal),
    };
    const result = row
      ? await updateEventAction(row.id, input)
      : await createEventAction(input);
    if (result.ok) {
      toast.success(row ? "予定を更新しました" : "予定を追加しました");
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
          <DialogTitle>{row ? "予定を編集" : "予定を追加"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field id="ev-title" label="タイトル" error={errors.title?.message}>
            <Input id="ev-title" {...register("title")} />
          </Field>

          <Field
            id="ev-category"
            label="カテゴリ"
            error={errors.category?.message}
          >
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="ev-category">
                    <SelectValue placeholder="カテゴリを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {EVENT_CATEGORY_LABELS[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field id="ev-start" label="開始" error={errors.startLocal?.message}>
            <Input
              id="ev-start"
              type="datetime-local"
              {...register("startLocal")}
            />
          </Field>
          <Field id="ev-end" label="終了" error={errors.endLocal?.message}>
            <Input id="ev-end" type="datetime-local" {...register("endLocal")} />
          </Field>

          <Field
            id="ev-desc"
            label="説明（任意）"
            error={errors.description?.message}
          >
            <Textarea id="ev-desc" {...register("description")} />
          </Field>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "保存中…" : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
