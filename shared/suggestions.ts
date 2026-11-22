import { normalizeLabel } from "./orderLists";

export type PurchaseRecord = {
  orderId: number;
  companyName: string;
  orderedAt: string;
  productId: number;
  quantity: number;
};

export type SuggestionUrgency = "due" | "soon" | "later";

export type ProductSuggestion = {
  productId: number;
  quantity: number;
  lastQuantity: number;
  timesOrdered: number;
  lastOrderedAt: string;
  daysSinceLast: number;
  averageIntervalDays: number | null;
  urgency: SuggestionUrgency;
  reason: string;
};

const DAY_MS = 86_400_000;
const QUANTITY_WINDOW = 5;
const DUE_RATIO = 0.9;
const SOON_RATIO = 0.7;
const DORMANT_RATIO = 4;
const ONE_OFF_MAX_AGE_DAYS = 60;
const STALE_FALLBACK_LIMIT = 12;

const urgencyRank: Record<SuggestionUrgency, number> = { due: 0, soon: 1, later: 2 };

/** Ranks what to reorder from purchase history: typical quantity and how overdue each product is. */
export function buildSuggestions(purchases: PurchaseRecord[], options: { now: Date; companyName?: string }) {
  const company = normalizeLabel(options.companyName ?? "");
  const relevant = company ? purchases.filter((item) => normalizeLabel(item.companyName) === company) : purchases;

  const byProduct = new Map<number, PurchaseRecord[]>();
  for (const purchase of relevant) {
    byProduct.set(purchase.productId, [...(byProduct.get(purchase.productId) ?? []), purchase]);
  }

  const histories = Array.from(byProduct.values());
  const active = histories
    .map((history) => buildSuggestion(history, options.now))
    .filter((item): item is ProductSuggestion => item !== null)
    .sort(
      (left, right) =>
        urgencyRank[left.urgency] - urgencyRank[right.urgency] ||
        overdueRatio(right) - overdueRatio(left) ||
        right.timesOrdered - left.timesOrdered
    );
  if (active.length) return active;

  // After a long pause nothing is "due": still offer what was bought most often.
  return histories
    .map((history) => buildStaleSuggestion(history, options.now))
    .sort((left, right) => right.timesOrdered - left.timesOrdered || right.lastOrderedAt.localeCompare(left.lastOrderedAt))
    .slice(0, STALE_FALLBACK_LIMIT);
}

function buildStaleSuggestion(history: PurchaseRecord[], now: Date): ProductSuggestion {
  const sorted = [...history].sort((left, right) => right.orderedAt.localeCompare(left.orderedAt));
  const daysSinceLast = Math.max(0, Math.floor((now.getTime() - Date.parse(sorted[0].orderedAt)) / DAY_MS));
  return {
    productId: sorted[0].productId,
    quantity: median(sorted.slice(0, QUANTITY_WINDOW).map((item) => item.quantity)),
    lastQuantity: sorted[0].quantity,
    timesOrdered: sorted.length,
    lastOrderedAt: sorted[0].orderedAt,
    daysSinceLast,
    averageIntervalDays: averageInterval(sorted),
    urgency: "later",
    reason: `Ordinato ${sorted.length === 1 ? "1 volta" : `${sorted.length} volte`}, l'ultima ${daysSinceLast} giorni fa`
  };
}

function buildSuggestion(history: PurchaseRecord[], now: Date): ProductSuggestion | null {
  const sorted = [...history].sort((left, right) => right.orderedAt.localeCompare(left.orderedAt));
  const latest = sorted[0];
  const daysSinceLast = Math.max(0, Math.floor((now.getTime() - Date.parse(latest.orderedAt)) / DAY_MS));
  const averageIntervalDays = averageInterval(sorted);

  if (averageIntervalDays === null && daysSinceLast > ONE_OFF_MAX_AGE_DAYS) return null;
  if (averageIntervalDays !== null && daysSinceLast > averageIntervalDays * DORMANT_RATIO) return null;

  const urgency = classifyUrgency(daysSinceLast, averageIntervalDays);
  return {
    productId: latest.productId,
    quantity: median(sorted.slice(0, QUANTITY_WINDOW).map((item) => item.quantity)),
    lastQuantity: latest.quantity,
    timesOrdered: sorted.length,
    lastOrderedAt: latest.orderedAt,
    daysSinceLast,
    averageIntervalDays,
    urgency,
    reason: describe(daysSinceLast, averageIntervalDays)
  };
}

function averageInterval(sortedDescending: PurchaseRecord[]) {
  const days = Array.from(new Set(sortedDescending.map((item) => item.orderedAt.slice(0, 10))));
  if (days.length < 2) return null;
  const newest = Date.parse(days[0]);
  const oldest = Date.parse(days[days.length - 1]);
  return Math.max(1, Math.round((newest - oldest) / DAY_MS / (days.length - 1)));
}

function classifyUrgency(daysSinceLast: number, interval: number | null): SuggestionUrgency {
  if (interval === null) return "later";
  if (daysSinceLast >= interval * DUE_RATIO) return "due";
  if (daysSinceLast >= interval * SOON_RATIO) return "soon";
  return "later";
}

function overdueRatio(item: ProductSuggestion) {
  return item.averageIntervalDays ? item.daysSinceLast / item.averageIntervalDays : 0;
}

function median(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return Number(value.toFixed(2));
}

function describe(daysSinceLast: number, interval: number | null) {
  const last = daysSinceLast === 0 ? "ordinato oggi" : daysSinceLast === 1 ? "ordinato ieri" : `ordinato ${daysSinceLast} giorni fa`;
  return interval === null ? `Una sola volta, ${last}` : `Di solito ogni ${interval} giorni, ${last}`;
}
