import { ArrowRight, Check, CloudOff, Loader2, Star, StickyNote, X } from "lucide-react";
import { useMemo, useState } from "react";
import { matchMemoProduct, normalizeSearch } from "../../../shared/reminders";
import { Button } from "../components/Button";
import { OrderProductRow } from "../components/order/OrderProductRow";
import { ProductNoteSheet } from "../components/order/ProductNoteSheet";
import { ReviewSheet, type ReviewItem, type SendAction } from "../components/order/ReviewSheet";
import { SmartSuggestions, type SuggestedProduct } from "../components/order/SmartSuggestions";
import { SearchBar } from "../components/SearchBar";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedEffect } from "../hooks/useDebouncedEffect";
import { useOrderDraft, type DraftLines, type SaveState } from "../hooks/useOrderDraft";
import { api } from "../services/api";
import { buildWhatsappLinks, buildWhatsappText } from "../../../shared/whatsapp";
import type { Memo, OrderIntent, Product } from "../types/domain";
import { formatCurrency } from "../utils/format";
import { openWhatsapp } from "../utils/openWhatsapp";
import { statusLabel, statusTone } from "../utils/orderStatus";

type Filter = "all" | "selected" | "habitual" | `category:${string}`;

type Props = {
  intent: OrderIntent;
  isActive: boolean;
  onNewList: () => void;
};

export function OrderBuilder({ intent, isActive, onNewList }: Props) {
  const draft = useOrderDraft(intent);
  const { companyName, lines, setLines, setCompanyName, changeQuantity, setQuantity, setNote } = draft;
  const [supplierQuery, setSupplierQuery] = useState(companyName);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [openProduct, setOpenProduct] = useState<Product | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [undoLines, setUndoLines] = useState<{ lines: DraftLines; message: string } | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [whatsappFallback, setWhatsappFallback] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  useDebouncedEffect(() => setSupplierQuery(companyName), [companyName], 350);

  const { data: products, error: productsError } = useAsync(() => api.products.list(), [isActive]);
  const { data: insights } = useAsync(() => api.orders.insights(supplierQuery.trim()), [supplierQuery, isActive]);
  const { data: lastQuantities } = useAsync(api.orders.lastQuantities, [isActive]);
  const { data: reminderData, refresh: refreshReminders } = useAsync(api.reminders.list, [isActive]);

  const productsById = useMemo(() => new Map((products ?? []).map((product) => [product.id, product])), [products]);
  const lastByProduct = useMemo(() => new Map((lastQuantities ?? []).map((item) => [item.product_id, item])), [lastQuantities]);
  const categories = useMemo(
    () => Array.from(new Set((products ?? []).map((product) => product.category))).sort((a, b) => a.localeCompare(b, "it")),
    [products]
  );

  const suggestions = useMemo<SuggestedProduct[]>(() => {
    if (!supplierQuery.trim()) return [];
    return (insights?.suggestions ?? []).flatMap((item) => {
      const product = productsById.get(item.productId);
      return product && !(lines[item.productId]?.quantity > 0) ? [{ ...item, product }] : [];
    });
  }, [insights, productsById, lines, supplierQuery]);

  const hints = useMemo(() => {
    return new Map((insights?.suggestions ?? []).map((item) => [item.productId, `Di solito ${item.quantity} ${productsById.get(item.productId)?.unit ?? ""}`.trim()]));
  }, [insights, productsById]);

  const reviewItems = useMemo<ReviewItem[]>(() => {
    return (products ?? [])
      .flatMap((product) => {
        const line = lines[product.id];
        if (!line || line.quantity <= 0) return [];
        return [{ ...product, quantity: line.quantity, notes: line.notes, lineTotal: Number((line.quantity * product.price).toFixed(2)) }];
      })
      .sort((a, b) => a.name.localeCompare(b.name, "it"));
  }, [products, lines]);

  const totalAmount = useMemo(() => Number(reviewItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)), [reviewItems]);

  // The "in list" filter falls back to all products when the list becomes empty.
  const activeFilter: Filter = filter === "selected" && !reviewItems.length ? "all" : filter;

  const visibleProducts = useMemo(() => {
    const search = normalizeSearch(query);
    return (products ?? []).filter((product) => {
      if (search && !normalizeSearch(product.name).includes(search)) return false;
      if (activeFilter === "selected") return (lines[product.id]?.quantity ?? 0) > 0;
      if (activeFilter === "habitual") return product.habitual === 1;
      if (activeFilter.startsWith("category:")) return product.category === activeFilter.slice("category:".length);
      return true;
    });
  }, [products, query, activeFilter, lines]);

  function addSuggestions(items: SuggestedProduct[]) {
    setUndoLines({ lines, message: items.length === 1 ? "1 prodotto aggiunto" : `${items.length} prodotti aggiunti` });
    setLines((current) => {
      const next = { ...current };
      for (const item of items) next[item.productId] = { notes: current[item.productId]?.notes ?? "", quantity: item.quantity };
      return next;
    });
  }

  function addAllSuggestions() {
    const due = suggestions.filter((item) => item.urgency === "due");
    addSuggestions(due.length ? due : suggestions);
  }

  async function copyFromList(orderId: number) {
    try {
      const order = await api.orders.get(orderId);
      setUndoLines({ lines, message: `${order.items.length} prodotti copiati` });
      setLines((current) => {
        const next = { ...current };
        for (const item of order.items) next[item.product_id] = { quantity: item.quantity, notes: item.notes ?? "" };
        return next;
      });
    } catch (copyError) {
      draft.setError(copyError instanceof Error ? copyError.message : "Lista non caricata");
    }
  }

  async function applyMemo(memo: Memo, product: Product | null) {
    if (product) changeQuantity(product.id, 1);
    await api.memos.remove(memo.id);
    await refreshReminders();
  }

  async function send(action: SendAction) {
    const whatsappText = action === "whatsapp" ? buildWhatsappText(companyName, reviewItems) : null;
    if (whatsappText) openWhatsapp(whatsappText);
    try {
      const saved = await draft.persist(draft.status === "received" ? "received" : "sent");
      if (!whatsappText) window.location.assign(api.exportUrl(saved.id, action as Exclude<SendAction, "whatsapp">));
      await api.reminders.complete(saved.company_name).catch(() => undefined);
      await refreshReminders();
      setIsReviewing(false);
      setWhatsappFallback(whatsappText);
      setCopyState("idle");
      setSentMessage(`Lista per ${saved.company_name} pronta e salvata nello storico.`);
    } catch {
      // The save error stays visible in the review sheet.
    }
  }

  async function copyWhatsappText() {
    if (!whatsappFallback) return;
    try {
      await navigator.clipboard.writeText(whatsappFallback);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const memos = reminderData?.memos ?? [];
  const errorMessage = productsError ?? draft.error;
  const needsSupplier = !companyName.trim();

  return (
    <section className="space-y-3 pb-20">
      <header className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold">{draft.orderId ? "La tua lista" : "Nuova lista"}</h1>
          <div className="flex items-center gap-2">
            <SaveIndicator state={draft.saveState} />
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusTone(draft.status)}`}>{statusLabel(draft.status)}</span>
          </div>
        </div>
        <label className="mt-2 block">
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Fornitore</span>
          <input
            className="mt-1 h-12 w-full rounded-xl bg-slate-100 px-4 text-base font-semibold outline-none ring-1 ring-transparent focus:ring-brand-600 dark:bg-slate-800"
            placeholder="A chi mandi la lista?"
            value={companyName}
            list="known-suppliers"
            autoComplete="off"
            onChange={(event) => setCompanyName(event.target.value)}
          />
          <datalist id="known-suppliers">
            {(insights?.companies ?? []).map((company) => <option key={company.name} value={company.name} />)}
          </datalist>
        </label>
        {needsSupplier && !!insights?.companies.length && (
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {insights.companies.slice(0, 8).map((company) => (
              <button key={company.name} type="button" onClick={() => setCompanyName(company.name)} className="tap-target shrink-0 rounded-lg bg-brand-50 px-3 text-sm font-bold text-brand-900 ring-1 ring-brand-200 dark:bg-brand-950/40 dark:text-brand-100 dark:ring-brand-900">
                {company.name}
              </button>
            ))}
          </div>
        )}
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer font-semibold text-slate-500">Rinomina lista</summary>
          <input
            className="mt-2 h-11 w-full rounded-xl bg-slate-100 px-4 font-semibold outline-none ring-1 ring-transparent focus:ring-brand-600 dark:bg-slate-800"
            placeholder="Nome automatico"
            value={draft.label}
            onChange={(event) => draft.setLabel(event.target.value)}
          />
        </details>
      </header>

      {errorMessage && !isReviewing && (
        <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900">{errorMessage}</div>
      )}

      {sentMessage && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-900">
          <span className="flex items-center gap-2"><Check size={18} /> {sentMessage}</span>
          <Button variant="ghost" onClick={onNewList}>Inizia nuova lista</Button>
          {whatsappFallback && (
            <div className="flex w-full flex-wrap items-center gap-2 border-t border-emerald-200 pt-2 font-semibold dark:border-emerald-900">
              <span className="min-w-full sm:min-w-0">WhatsApp non si è aperto?</span>
              <a href={buildWhatsappLinks(whatsappFallback).web} target="_blank" rel="noopener noreferrer" className="tap-target inline-flex items-center rounded-xl bg-white px-3 font-bold text-emerald-900 ring-1 ring-emerald-300 dark:bg-slate-900 dark:text-emerald-100 dark:ring-emerald-800">
                Apri WhatsApp Web
              </a>
              <button type="button" onClick={copyWhatsappText} className="tap-target rounded-xl bg-white px-3 font-bold text-emerald-900 ring-1 ring-emerald-300 dark:bg-slate-900 dark:text-emerald-100 dark:ring-emerald-800">
                {copyState === "copied" ? "Testo copiato" : copyState === "failed" ? "Copia non riuscita" : "Copia il testo"}
              </button>
            </div>
          )}
        </div>
      )}

      {!!memos.length && (
        <section className="rounded-2xl bg-sky-50 p-3 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:ring-sky-900">
          <h2 className="flex items-center gap-1.5 font-extrabold"><StickyNote size={17} className="text-sky-700 dark:text-sky-300" /> Da ricordare</h2>
          <ul className="mt-2 space-y-1.5">
            {memos.map((memo) => {
              const product = matchMemoProduct(memo.text, products ?? []);
              return (
                <li key={memo.id} className="rounded-lg bg-white px-3 py-1.5 dark:bg-slate-900">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-sm font-semibold">{memo.text}</span>
                    <button type="button" onClick={() => applyMemo(memo, null)} className="tap-target flex shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={`Segna come fatto: ${memo.text}`}><X size={17} /></button>
                  </div>
                  {product && <Button className="mb-1 w-full" variant="muted" onClick={() => applyMemo(memo, product)}>Aggiungi {product.name}</Button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {undoLines && (
        <div role="status" className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white dark:bg-slate-700">
          <span>{undoLines.message}</span>
          <button type="button" className="tap-target px-2 text-amber-300" onClick={() => { setLines(undoLines.lines); setUndoLines(null); }}>Annulla</button>
        </div>
      )}

      {!needsSupplier && (
        <SmartSuggestions
          companyName={companyName.trim()}
          suggestions={suggestions}
          scope={insights?.suggestionScope ?? "all"}
          recentLists={insights?.recentLists ?? []}
          onAddOne={(item) => addSuggestions([item])}
          onAddAll={addAllSuggestions}
          onCopyList={copyFromList}
        />
      )}

      <SearchBar value={query} onChange={setQuery} placeholder="Cerca un prodotto" />
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <FilterChip active={activeFilter === "all"} onClick={() => setFilter("all")}>Tutti</FilterChip>
        {!!reviewItems.length && <FilterChip active={activeFilter === "selected"} onClick={() => setFilter("selected")}>Nella lista ({reviewItems.length})</FilterChip>}
        <FilterChip active={activeFilter === "habitual"} onClick={() => setFilter("habitual")}><Star size={15} /> Abituali</FilterChip>
        {categories.map((category) => (
          <FilterChip key={category} active={activeFilter === `category:${category}`} onClick={() => setFilter(`category:${category}`)}>{category}</FilterChip>
        ))}
      </div>

      <div className="space-y-1.5">
        {visibleProducts.map((product) => (
          <OrderProductRow
            key={product.id}
            product={product}
            quantity={lines[product.id]?.quantity ?? 0}
            hasNote={!!lines[product.id]?.notes}
            hint={hints.get(product.id)}
            onChange={changeQuantity}
            onSet={setQuantity}
            onOpen={setOpenProduct}
          />
        ))}
        {products && !visibleProducts.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm font-medium text-slate-500 dark:border-slate-700">Nessun prodotto trovato.</p>
        )}
      </div>

      {isActive && (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl bg-white p-2 pl-4 shadow-soft ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700 lg:bottom-4 lg:left-[17rem]">
          <p className="min-w-0 truncate text-sm font-bold">
            {reviewItems.length ? `${reviewItems.length} ${reviewItems.length === 1 ? "prodotto" : "prodotti"}` : "Lista vuota"}
            {totalAmount > 0 && <span className="text-brand-600"> · {formatCurrency(totalAmount)}</span>}
          </p>
          <Button icon={<ArrowRight size={18} />} disabled={needsSupplier || !reviewItems.length} onClick={() => { draft.setError(null); setIsReviewing(true); }}>
            {needsSupplier && reviewItems.length ? "Scegli fornitore" : "Controlla e invia"}
          </Button>
        </div>
      )}

      {openProduct && (
        <ProductNoteSheet
          product={openProduct}
          last={lastByProduct.get(openProduct.id)}
          note={lines[openProduct.id]?.notes ?? ""}
          onNote={(note) => setNote(openProduct.id, note)}
          onUseLast={() => {
            const last = lastByProduct.get(openProduct.id)?.last_quantity;
            if (last) setQuantity(openProduct.id, last);
          }}
          onClose={() => setOpenProduct(null)}
        />
      )}

      {isReviewing && (
        <ReviewSheet
          companyName={companyName.trim()}
          items={reviewItems}
          totalAmount={totalAmount}
          error={draft.error}
          onChange={changeQuantity}
          onClose={() => setIsReviewing(false)}
          onSend={send}
        />
      )}
    </section>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "saving") return <span className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Loader2 size={13} className="animate-spin" /> Salvo...</span>;
  if (state === "saved") return <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><Check size={13} /> Salvata</span>;
  if (state === "error") return <span className="flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300"><CloudOff size={13} /> Non salvata</span>;
  return null;
}

function FilterChip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`tap-target inline-flex shrink-0 items-center gap-1 rounded-lg px-3 text-sm font-bold ${active ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"}`}>
      {children}
    </button>
  );
}

