import { Edit3, Plus, Trash2 } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { Button } from "../components/Button";
import { ProductIcon } from "../components/ProductIcon";
import { SearchBar } from "../components/SearchBar";
import { useAsync } from "../hooks/useAsync";
import { api } from "../services/api";
import type { Product, Settings } from "../types/domain";
import { formatCurrency } from "../utils/format";

type Draft = Partial<Product> & { name: string; category: string; unit: string };

// Editing must not silently change a value that is missing from the settings.
const withCurrent = (options: string[], current: string) => (options.includes(current) ? options : [current, ...options]);

export function Products({ settings }: { settings: Settings | null }) {
  const { data: products, refresh, error } = useAsync(() => api.products.list(), []);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [draft, setDraft] = useState<Draft>({ name: "", category: settings?.categories[0] ?? "Altro", unit: settings?.units[0] ?? "pezzi", price: 0 });

  const filtered = useMemo(
    () => (products ?? []).filter((product) => product.name.toLowerCase().includes(query.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)),
    [products, query]
  );

  async function save(event: FormEvent) {
    event.preventDefault();
    if (editing) await api.products.update(editing.id, draft);
    else await api.products.create(draft);
    setEditing(null);
    setDraft({ name: "", category: settings?.categories[0] ?? "Altro", unit: settings?.units[0] ?? "pezzi", notes: "", price: 0 });
    refresh();
  }

  function startEdit(product: Product) {
    setEditing(product);
    setDraft(product);
  }

  async function remove(product: Product) {
    if (window.confirm(`Eliminare ${product.name}?`)) {
      await api.products.remove(product.id);
      refresh();
    }
  }

  return (
    <section className="space-y-4">
      <header>
        <p className="text-sm font-semibold text-brand-600">Catalogo</p>
        <h1 className="text-2xl font-extrabold">Prodotti</h1>
      </header>
      {error && (
        <div className="rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900">
          Errore API: {error}
        </div>
      )}
      <SearchBar value={query} onChange={setQuery} placeholder="Cerca prodotto" />

      <form onSubmit={save} className="grid gap-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 sm:grid-cols-6">
        <input className="h-12 rounded-lg bg-slate-100 px-3 dark:bg-slate-800 sm:col-span-2" placeholder="Nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
        <select className="h-12 rounded-lg bg-slate-100 px-3 dark:bg-slate-800" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
          {withCurrent(settings?.categories ?? ["Altro"], draft.category).map((category) => <option key={category}>{category}</option>)}
        </select>
        <select className="h-12 rounded-lg bg-slate-100 px-3 dark:bg-slate-800" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })}>
          {withCurrent(settings?.units ?? ["pezzi"], draft.unit).map((unit) => <option key={unit}>{unit}</option>)}
        </select>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          className="h-12 rounded-lg bg-slate-100 px-3 dark:bg-slate-800"
          placeholder="Prezzo EUR"
          value={draft.price ?? 0}
          onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) || 0 })}
        />
        <Button icon={<Plus size={18} />}>{editing ? "Aggiorna" : "Aggiungi"}</Button>
        <textarea className="min-h-20 rounded-lg bg-slate-100 p-3 dark:bg-slate-800 sm:col-span-6" placeholder="Note opzionali" value={draft.notes ?? ""} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
      </form>

      <div className="space-y-2">
        {filtered.map((product) => (
          <article
            key={product.id}
            onDoubleClick={() => startEdit(product)}
            onTouchStart={(event) => {
              const x = event.touches[0].clientX;
              const timer = window.setTimeout(() => setSelected((ids) => ids.includes(product.id) ? ids.filter((id) => id !== product.id) : [...ids, product.id]), 550);
              const end = (endEvent: TouchEvent) => {
                window.clearTimeout(timer);
                const delta = endEvent.changedTouches[0].clientX - x;
                if (delta > 70) startEdit(product);
                if (delta < -70) remove(product);
                window.removeEventListener("touchend", end);
              };
              window.addEventListener("touchend", end);
            }}
            className={`flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ${selected.includes(product.id) ? "ring-brand-600" : "ring-slate-200"} dark:bg-slate-900 dark:ring-slate-800`}
          >
            <ProductIcon src={product.icon} name={product.name} />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-extrabold">{product.name}</h3>
              <p className="text-sm text-slate-500">{product.category} · {product.unit}</p>
              <p className="text-sm font-semibold text-brand-600">{formatCurrency(product.price)}</p>
            </div>
            <Button variant="muted" icon={<Edit3 size={18} />} onClick={() => startEdit(product)} aria-label="Modifica" />
            <Button variant="danger" icon={<Trash2 size={18} />} onClick={() => remove(product)} aria-label="Elimina" />
          </article>
        ))}
      </div>
    </section>
  );
}
