import { History as HistoryIcon, Plus, Sparkles } from "lucide-react";
import type { OrderInsights, Product } from "../../types/domain";
import { formatDate } from "../../utils/format";
import { Button } from "../Button";
import { ProductIcon } from "../ProductIcon";

export type SuggestedProduct = OrderInsights["suggestions"][number] & { product: Product };

type Props = {
  companyName: string;
  suggestions: SuggestedProduct[];
  scope: OrderInsights["suggestionScope"];
  recentLists: OrderInsights["recentLists"];
  onAddOne: (item: SuggestedProduct) => void;
  onAddAll: () => void;
  onCopyList: (orderId: number) => void;
};

const VISIBLE_SUGGESTIONS = 6;

export function SmartSuggestions({ companyName, suggestions, scope, recentLists, onAddOne, onAddAll, onCopyList }: Props) {
  if (!suggestions.length && !recentLists.length) return null;

  const dueCount = suggestions.filter((item) => item.urgency === "due").length;
  const addAllCount = dueCount || suggestions.length;

  return (
    <section className="rounded-2xl bg-gradient-to-br from-amber-50 to-white p-3 ring-1 ring-amber-200 dark:from-amber-950/40 dark:to-slate-900 dark:ring-amber-900">
      {!!suggestions.length && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="flex items-center gap-1.5 text-lg font-extrabold"><Sparkles size={18} className="text-amber-600" /> Suggeriti per te</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {scope === "all"
                  ? "I più ordinati dal tuo storico"
                  : dueCount ? `${dueCount} da riordinare per ${companyName}` : `Prodotti abituali di ${companyName}`}
              </p>
            </div>
            <Button onClick={onAddAll} icon={<Plus size={17} />}>Aggiungi {addAllCount === 1 ? "1 prodotto" : `tutti e ${addAllCount}`}</Button>
          </div>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {suggestions.slice(0, VISIBLE_SUGGESTIONS).map((item) => (
              <li key={item.productId}>
                <button
                  type="button"
                  onClick={() => onAddOne(item)}
                  className="tap-target flex w-full items-center gap-3 rounded-xl bg-white p-2 text-left ring-1 ring-amber-200 transition hover:ring-amber-400 dark:bg-slate-900 dark:ring-amber-900"
                  aria-label={`Aggiungi ${item.quantity} ${item.product.name}`}
                >
                  <ProductIcon src={item.product.icon} name={item.product.name} className="h-10 w-10" imgClassName="h-7 w-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold">{item.product.name}</span>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.reason}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-sm font-extrabold text-amber-900 dark:bg-amber-900/60 dark:text-amber-50">+{item.quantity}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {!!recentLists.length && (
        <div className={suggestions.length ? "mt-3" : ""}>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><HistoryIcon size={14} /> Riparti da una lista</p>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {recentLists.map((list) => (
              <button
                key={list.id}
                type="button"
                onClick={() => onCopyList(list.id)}
                className="tap-target shrink-0 rounded-lg bg-white px-3 text-sm font-bold ring-1 ring-slate-200 hover:ring-brand-600 dark:bg-slate-900 dark:ring-slate-700"
              >
                {formatDate(list.created_at).split(",")[0]} · {list.item_count} prodotti
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
