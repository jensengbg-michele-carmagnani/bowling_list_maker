import type { Order } from "../types/domain";

const statusLabels: Record<Order["status"], string> = {
  draft: "Bozza",
  sent: "Inviata",
  received: "Ricevuta"
};

const statusTones: Record<Order["status"], string> = {
  draft: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  sent: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200",
  received: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
};

export const statusLabel = (status: Order["status"]) => statusLabels[status];
export const statusTone = (status: Order["status"]) => statusTones[status];
