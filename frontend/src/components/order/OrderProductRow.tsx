import { Minus, Plus, StickyNote } from "lucide-react";
import { memo } from "react";
import type { Product } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { Button } from "../Button";
import { ProductIcon } from "../ProductIcon";

type Props = {
  product: Product;
  quantity: number;
  hasNote: boolean;
  hint?: string;
  onChange: (productId: number, delta: number) => void;
  onSet: (productId: number, quantity: number) => void;
  onOpen: (product: Product) => void;
};

export const OrderProductRow = memo(function OrderProductRow({ product, quantity, hasNote, hint, onChange, onSet, onOpen }: Props) {
  const isSelected = quantity > 0;

  return (
    <article
      className={`flex items-center gap-3 rounded-2xl p-2.5 ring-1 transition ${
        isSelected ? "bg-brand-50 ring-brand-300 dark:bg-brand-950/30 dark:ring-brand-800" : "bg-white ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      }`}
    >
      <button type="button" onClick={() => onOpen(product)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Dettagli e note per ${product.name}`}>
        <ProductIcon src={product.icon} name={product.name} className="h-11 w-11" imgClassName="h-8 w-8" />
        <span className="min-w-0">
          <span className="flex items-center gap-1">
            <span className="line-clamp-2 text-[15px] font-extrabold leading-tight">{product.name}</span>
            {hasNote && <StickyNote size={14} className="shrink-0 text-amber-500" aria-label="Con nota" />}
          </span>
          <span className="block truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
            {hint ?? `${product.unit}${product.price > 0 ? ` · ${formatCurrency(product.price)}` : ""}`}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        {isSelected && (
          <>
            <Button variant="muted" className="!px-0" icon={<Minus size={18} />} onClick={() => onChange(product.id, -1)} aria-label={`Togli un ${product.name}`} />
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={quantity}
              onFocus={(event) => event.target.select()}
              onChange={(event) => onSet(product.id, Number(event.target.value) || 0)}
              className="h-11 w-12 rounded-lg bg-white text-center text-base font-extrabold tabular-nums outline-none ring-1 ring-brand-200 [appearance:textfield] focus:ring-2 focus:ring-brand-600 dark:bg-slate-900 dark:ring-brand-900 [&::-webkit-inner-spin-button]:appearance-none"
              aria-label={`Quantità ${product.name}`}
            />
          </>
        )}
        <Button className="!px-0" icon={<Plus size={18} />} onClick={() => onChange(product.id, 1)} aria-label={`Aggiungi un ${product.name}`} />
      </div>
    </article>
  );
});
