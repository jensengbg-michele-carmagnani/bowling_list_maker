import { randomUUID } from "node:crypto";
import { z } from "zod";
import { normalizeLabel } from "../../shared/orderLists";
import type { Memo, Reminder } from "../../shared/reminders";
import { assertNoError, supabase } from "../supabase";

export const REMINDER_SETTING_KEYS = ["reminders", "memos"];

const reminderInputSchema = z.object({
  title: z.string().trim().min(1, "Scrivi un titolo per il promemoria").max(120),
  companyName: z.string().trim().max(120).default(""),
  weekday: z.number().int().min(0).max(6),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Orario non valido"),
  enabled: z.boolean().default(true)
});

const reminderPatchSchema = z.object({
  title: z.string().trim().min(1, "Scrivi un titolo per il promemoria").max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  weekday: z.number().int().min(0).max(6).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Orario non valido").optional(),
  enabled: z.boolean().optional(),
  lastDoneAt: z.string().datetime().nullable().optional()
});

const memoInputSchema = z.object({
  text: z.string().trim().min(1, "Scrivi cosa ricordare").max(200)
});

async function readList<T>(key: string): Promise<T[]> {
  const { data, error } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  assertNoError(error, "Lettura promemoria");
  return Array.isArray(data?.value) ? (data.value as T[]) : [];
}

async function writeList<T>(key: string, value: T[]) {
  const { error } = await supabase.from("settings").upsert({ key, value }, { onConflict: "key" });
  assertNoError(error, "Salvataggio promemoria");
  return value;
}

export async function listReminders() {
  const [reminders, memos] = await Promise.all([readList<Reminder>("reminders"), readList<Memo>("memos")]);
  return { reminders, memos };
}

export async function createReminder(input: unknown) {
  const reminder: Reminder = {
    ...reminderInputSchema.parse(input),
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    lastDoneAt: null
  };
  await writeList("reminders", [...(await readList<Reminder>("reminders")), reminder]);
  return reminder;
}

export async function updateReminder(id: string, input: unknown) {
  const patch = reminderPatchSchema.parse(input);
  const reminders = await readList<Reminder>("reminders");
  const current = reminders.find((item) => item.id === id);
  if (!current) return undefined;

  const updated = { ...current, ...patch };
  await writeList("reminders", reminders.map((item) => (item.id === id ? updated : item)));
  return updated;
}

export async function deleteReminder(id: string) {
  const reminders = await readList<Reminder>("reminders");
  const remaining = reminders.filter((item) => item.id !== id);
  if (remaining.length === reminders.length) return false;
  await writeList("reminders", remaining);
  return true;
}

/** A list sent to a company completes its reminders, plus the generic ones. */
export async function completeRemindersForCompany(input: unknown) {
  const { companyName } = z.object({ companyName: z.string().trim().min(1) }).parse(input);
  const company = normalizeLabel(companyName);
  const doneAt = new Date().toISOString();
  const reminders = await readList<Reminder>("reminders");
  const updated = reminders.map((item) =>
    !item.companyName || normalizeLabel(item.companyName) === company ? { ...item, lastDoneAt: doneAt } : item
  );
  await writeList("reminders", updated);
  return { reminders: updated };
}

export async function createMemo(input: unknown) {
  const memo: Memo = {
    ...memoInputSchema.parse(input),
    id: randomUUID(),
    createdAt: new Date().toISOString()
  };
  await writeList("memos", [memo, ...(await readList<Memo>("memos"))]);
  return memo;
}

export async function deleteMemo(id: string) {
  const memos = await readList<Memo>("memos");
  const remaining = memos.filter((item) => item.id !== id);
  if (remaining.length === memos.length) return false;
  await writeList("memos", remaining);
  return true;
}
