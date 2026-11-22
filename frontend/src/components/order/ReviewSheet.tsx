import { FileDown, FileSpreadsheet, MessageCircle, Minus, Plus, Table2, X } from "lucide-react";
import { useState } from "react";
import type { Product } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { Button } from "../Button";

export type ReviewItem = Product & { quantity: number; notes: string; lineTotal: number };
export type SendAction = "whatsapp" | "pdf" | "xlsx" | "csv";

type Props = {
  companyName: string;
  items: ReviewItem[];
  totalAmount: number;
  error: string | null;
  onChange: (productId: number, delta: number) => void;
  onClose: () => void;
  onSend: (action: SendAction) => Promise<void>;
};

export function ReviewSheet({ companyName, items, totalAmount, error, onChange, onClose, onSend }: Props) {
  const [busyAction, setBusyAction] = useState<SendAction | null>(null);

  async function send(action: SendAction) {
    setBusyAction(action);
    try {
      await onSend(action);
    } finally {
      setBusyAction(null);
    }
  }

  const isBusy = busyAction !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 md:items-center md:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Controlla la lista" className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-soft dark:bg-slate-900 md:rounded-3xl" onClick={(event) => event.stopPropagation()}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold">Controlla e invia</h2>
            <p className="truncate text-sm text-slate-500">
              {companyName} · {items.length} prodotti{totalAmount > 0 ? ` · ${formatCurrency(totalAmount)}` : ""}
            </p>
          </div>
          <button onClick={onClose} className="tap-target flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Torna alla lista">
            <X size={20} />
          </button>
        </header>

        <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 dark:divide-slate-800">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{item.name}</p>
                <p className="truncate text-xs text-slate-500">{item.unit}{item.notes ? ` · ${item.notes}` : ""}</p>
              </div>
              <Button variant="muted" className="!px-0" icon={<Minus size={16} />} onClick={() => onChange(item.id, -1)} aria-label={`Togli un ${item.name}`} />
              <span className="w-9 text-center font-extrabold tabular-nums">{item.quantity}</span>
              <Button variant="muted" className="!px-0" icon={<Plus size={16} />} onClick={() => onChange(item.id, 1)} aria-label={`Aggiungi un ${item.name}`} />
            </li>
          ))}
        </ul>

        <footer className="space-y-2 border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-slate-800">
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-2 text-sm font-bold text-rose-900 dark:bg-rose-950/40 dark:text-rose-100">{error}</p>}
          <Button className="w-full !bg-emerald-600" icon={<MessageCircle size={18} />} disabled={isBusy || !items.length} onClick={() => send("whatsapp")}>
            {busyAction === "whatsapp" ? "Salvataggio..." : "Invia su WhatsApp"}
          </Button>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="muted" icon={<FileDown size={16} />} disabled={isBusy || !items.length} onClick={() => send("pdf")}>PDF</Button>
            <Button variant="muted" icon={<FileSpreadsheet size={16} />} disabled={isBusy || !items.length} onClick={() => send("xlsx")}>Excel</Button>
            <Button variant="muted" icon={<Table2 size={16} />} disabled={isBusy || !items.length} onClick={() => send("csv")}>CSV</Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
