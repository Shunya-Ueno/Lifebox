"use server";

import { revalidatePath } from "next/cache";

import { createEvent, updateEvent, deleteEvent } from "./mutations";
import { eventInputSchema, type EventInput } from "@/lib/validation";
import { type ActionState, toActionError } from "@/lib/action-result";

export async function createEventAction(input: EventInput): Promise<ActionState> {
  try {
    const data = eventInputSchema.parse(input);
    await createEvent(data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateEventAction(
  id: string,
  input: EventInput,
): Promise<ActionState> {
  try {
    const data = eventInputSchema.parse(input);
    await updateEvent(id, data);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteEventAction(id: string): Promise<ActionState> {
  try {
    await deleteEvent(id);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
