import { normalizeLabel } from "./orderLists";

export type Reminder = {
  id: string;
  title: string;
  companyName: string;
  /** 0 = Sunday, as in Date.getDay(). */
  weekday: number;
  /** Local time, HH:mm. */
  time: string;
  enabled: boolean;
  createdAt: string;
  lastDoneAt: string | null;
};

export type Memo = {
  id: string;
  text: string;
  createdAt: string;
};

export type ReminderState = "overdue" | "today" | "upcoming" | "done" | "off";

export const WEEKDAYS = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

const ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

export function nextOccurrence(reminder: Pick<Reminder, "weekday" | "time">, now: Date) {
  const candidate = occurrenceInWeekOf(reminder, now);
  if (candidate.getTime() < now.getTime()) candidate.setDate(candidate.getDate() + 7);
  return candidate;
}

export function latestOccurrence(reminder: Pick<Reminder, "weekday" | "time">, now: Date) {
  const candidate = occurrenceInWeekOf(reminder, now);
  if (candidate.getTime() > now.getTime()) candidate.setDate(candidate.getDate() - 7);
  return candidate;
}

export function getReminderState(reminder: Reminder, now: Date): ReminderState {
  if (!reminder.enabled) return "off";

  const latest = latestOccurrence(reminder, now);
  const next = nextOccurrence(reminder, now);
  const lastDone = reminder.lastDoneAt ? Date.parse(reminder.lastDoneAt) : 0;
  const isActive = latest.getTime() >= Date.parse(reminder.createdAt) && lastDone < latest.getTime();

  if (isActive) return isSameDay(latest, now) ? "today" : "overdue";
  if (isSameDay(next, now) && lastDone < startOfDay(now).getTime()) return "today";
  if (lastDone >= startOfDay(now).getTime()) return "done";
  return "upcoming";
}

export function isReminderPending(reminder: Reminder, now: Date) {
  const state = getReminderState(reminder, now);
  return state === "overdue" || state === "today";
}

export function matchMemoProduct<T extends { id: number; name: string }>(text: string, products: T[]) {
  const memo = normalizeSearch(text);
  if (!memo) return null;
  const matches = products.filter((product) => memo.includes(normalizeSearch(product.name)));
  return matches.sort((left, right) => right.name.length - left.name.length)[0] ?? null;
}

export function normalizeSearch(value: string) {
  return normalizeLabel(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Weekly calendar event with an alert, so the phone reminds you even with the app closed. */
export function buildReminderIcs(reminder: Reminder, now: Date) {
  const start = nextOccurrence(reminder, now);
  const end = new Date(start.getTime() + 30 * 60_000);
  const description = reminder.companyName ? `Prepara la lista per ${reminder.companyName}` : "Prepara la lista della spesa";

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bowling List Maker//Promemoria//IT",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${reminder.id}@bowling-list-maker`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART:${formatLocal(start)}`,
    `DTEND:${formatLocal(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[reminder.weekday]}`,
    `SUMMARY:${escapeIcs(reminder.title)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(reminder.title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    ""
  ].join("\r\n");
}

function occurrenceInWeekOf(reminder: Pick<Reminder, "weekday" | "time">, now: Date) {
  const [hours, minutes] = reminder.time.split(":").map(Number);
  const candidate = new Date(now);
  candidate.setDate(now.getDate() + reminder.weekday - now.getDay());
  candidate.setHours(hours, minutes, 0, 0);
  return candidate;
}

function startOfDay(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function isSameDay(left: Date, right: Date) {
  return startOfDay(left).getTime() === startOfDay(right).getTime();
}

function formatLocal(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function escapeIcs(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
