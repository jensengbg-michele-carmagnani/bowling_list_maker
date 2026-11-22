import type { LastQuantity, Product } from "../../types/domain";
import { formatCurrency, formatDate } from "../../utils/format";
import { Button } from "../Button";
import { ProductIcon } from "../ProductIcon";

type Props = {
  product: Product;
  last?: LastQuantity;
  note: string;
  onNote: (value: string) => void;
  onUseLast: () => void;
  onClose: () => void;
};

export function ProductNoteSheet({ product, last, note, onNote, onUseLast, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-3 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={product.name} className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-soft dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start gap-3">
          <ProductIcon src={product.icon} name={product.name} className="h-16 w-16 rounded-2xl" imgClassName="h-12 w-12" />
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold">{product.name}</h2>
            <p className="text-sm text-slate-500">{product.category} · {product.unit}{product.price > 0 ? ` · ${formatCurrency(product.price)}` : ""}</p>
            <p className="text-sm text-slate-500">Ultimo ordine: {last?.last_quantity ?? "-"} · {formatDate(last?.last_order_date)}</p>
          </div>
        </div>
        <textarea
          className="mt-3 min-h-24 w-full rounded-lg bg-slate-100 p-3 outline-none focus:ring-2 focus:ring-brand-600 dark:bg-slate-800"
          placeholder="Nota per il fornitore, ad esempio: formato da 24"
          value={note}
          onChange={(event) => onNote(event.target.value)}
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="muted" onClick={onUseLast} disabled={!last?.last_quantity}>Usa ultima quantità</Button>
          <Button onClick={onClose}>Fatto</Button>
        </div>
      </div>
    </div>
  );
}
