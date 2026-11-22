import { Plus, StickyNote, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { api } from "../services/api";
import type { Memo } from "../types/domain";
import { Button } from "./Button";

export function MemoComposer({ memos, onChanged }: { memos: Memo[]; onChanged: () => void | Promise<void> }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      await api.memos.create(text.trim());
      setText("");
      setError(null);
      await onChanged();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Appunto non salvato");
    }
  }

  async function remove(id: string) {
    try {
      await api.memos.remove(id);
      await onChanged();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Appunto non eliminato");
    }
  }

  return (
    <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 className="flex items-center gap-1.5 font-extrabold"><StickyNote size={18} className="text-sky-600" /> Appunti per la prossima lista</h2>
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input
          className="h-11 min-w-0 flex-1 rounded-lg bg-slate-100 px-3 font-medium outline-none focus:ring-2 focus:ring-brand-600 dark:bg-slate-800"
          placeholder="Es. finito il ghiaccio"
          value={text}
          maxLength={200}
          onChange={(event) => setText(event.target.value)}
          aria-label="Nuovo appunto"
        />
        <Button icon={<Plus size={18} />} disabled={!text.trim()} aria-label="Salva appunto" />
      </form>
      {error && <p role="alert" className="mt-2 text-sm font-bold text-rose-700 dark:text-rose-300">{error}</p>}
      {!!memos.length && (
        <ul className="mt-2 space-y-1">
          {memos.map((memo) => (
            <li key={memo.id} className="flex items-center gap-2 rounded-lg bg-slate-50 pl-3 dark:bg-slate-950/40">
              <span className="min-w-0 flex-1 text-sm font-semibold">{memo.text}</span>
              <button type="button" onClick={() => remove(memo.id)} className="tap-target flex items-center justify-center text-slate-400" aria-label={`Elimina appunto: ${memo.text}`}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
