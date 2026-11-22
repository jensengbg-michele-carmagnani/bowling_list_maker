import { Bell, BellOff, CalendarPlus, Check, Plus, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { buildReminderIcs, getReminderState, nextOccurrence, WEEKDAYS, type Reminder, type ReminderState } from "../../../shared/reminders";
import { Button } from "../components/Button";
import { MemoComposer } from "../components/MemoComposer";
import { useAsync } from "../hooks/useAsync";
import { api } from "../services/api";
import { formatDate } from "../utils/format";

const stateLabels: Record<ReminderState, { label: string; tone: string }> = {
  overdue: { label: "In ritardo", tone: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200" },
  today: { label: "Oggi", tone: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200" },
  done: { label: "Fatto", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200" },
  upcoming: { label: "In programma", tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200" },
  off: { label: "Disattivato", tone: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" }
};

const fieldClass = "h-12 w-full rounded-lg bg-slate-100 px-3 font-medium outline-none focus:ring-2 focus:ring-brand-600 dark:bg-slate-800";
const emptyForm = { companyName: "", weekday: 1, time: "10:00" };

export function RemindersPage({ onNewList }: { onNewList: (companyName?: string) => void }) {
  const { data, error: loadError, refresh } = useAsync(api.reminders.list, []);
  const { data: insights } = useAsync(() => api.orders.insights(), []);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const now = new Date();

  async function run(action: () => Promise<unknown>) {
    try {
      await action();
      setError(null);
      await refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Operazione non riuscita");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const companyName = form.companyName.trim();
    const title = companyName ? `Ordine ${companyName}` : "Fare la lista della spesa";
    void run(async () => {
      await api.reminders.create({ ...form, companyName, title, enabled: true });
      setForm(emptyForm);
    });
  }

  return (
    <section className="space-y-4">
      <header>
        <p className="text-sm font-semibold text-brand-600">Non dimenticare nulla</p>
        <h1 className="text-2xl font-extrabold">Promemoria</h1>
      </header>

      {(error ?? loadError) && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900">{error ?? loadError}</div>}

      <form onSubmit={submit} className="grid gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 sm:grid-cols-[1fr_150px_110px_auto] sm:items-end">
        <label className="text-sm font-semibold">Fornitore (facoltativo)
          <input className={`${fieldClass} mt-1`} list="reminder-suppliers" placeholder="Tutti i fornitori" value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} />
          <datalist id="reminder-suppliers">
            {(insights?.companies ?? []).map((company) => <option key={company.name} value={company.name} />)}
          </datalist>
        </label>
        <div className="grid grid-cols-2 gap-2 sm:contents">
          <label className="text-sm font-semibold">Ogni
            <select className={`${fieldClass} mt-1`} value={form.weekday} onChange={(event) => setForm({ ...form, weekday: Number(event.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 0].map((day) => <option key={day} value={day}>{WEEKDAYS[day]}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">Alle
            <input type="time" required className={`${fieldClass} mt-1`} value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />
          </label>
        </div>
        <Button className="h-12" icon={<Plus size={18} />}>Aggiungi</Button>
      </form>

      <div className="space-y-2">
        {(data?.reminders ?? []).map((reminder) => (
          <ReminderCard
            key={reminder.id}
            reminder={reminder}
            state={getReminderState(reminder, now)}
            nextAt={nextOccurrence(reminder, now)}
            onPrepare={() => onNewList(reminder.companyName || undefined)}
            onDone={() => run(() => api.reminders.update(reminder.id, { lastDoneAt: new Date().toISOString() }))}
            onToggle={() => run(() => api.reminders.update(reminder.id, { enabled: !reminder.enabled }))}
            onCalendar={() => downloadIcs(reminder)}
            onDelete={() => {
              if (window.confirm(`Eliminare il promemoria "${reminder.title}"?`)) void run(() => api.reminders.remove(reminder.id));
            }}
          />
        ))}
        {data && !data.reminders.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm font-medium text-slate-500 dark:border-slate-700">
            Nessun promemoria. Aggiungi il giorno in cui fai di solito l&apos;ordine.
          </p>
        )}
      </div>

      <MemoComposer memos={data?.memos ?? []} onChanged={refresh} />
    </section>
  );
}

type CardProps = {
  reminder: Reminder;
  state: ReminderState;
  nextAt: Date;
  onPrepare: () => void;
  onDone: () => void;
  onToggle: () => void;
  onCalendar: () => void;
  onDelete: () => void;
};

function ReminderCard({ reminder, state, nextAt, onPrepare, onDone, onToggle, onCalendar, onDelete }: CardProps) {
  const isPending = state === "today" || state === "overdue";
  return (
    <article className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate font-extrabold">{reminder.title}</h2>
          <p className="text-sm text-slate-500">Ogni {WEEKDAYS[reminder.weekday].toLowerCase()} alle {reminder.time} · prossimo {formatDate(nextAt.toISOString())}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${stateLabels[state].tone}`}>{stateLabels[state].label}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {isPending && <Button onClick={onPrepare}>Prepara lista</Button>}
        {isPending && <Button variant="muted" icon={<Check size={16} />} onClick={onDone}>Fatto</Button>}
        <Button variant="ghost" icon={<CalendarPlus size={16} />} onClick={onCalendar}>Calendario</Button>
        <Button variant="ghost" icon={reminder.enabled ? <BellOff size={16} /> : <Bell size={16} />} onClick={onToggle} aria-label={reminder.enabled ? "Disattiva" : "Attiva"} />
        <Button variant="ghost" icon={<Trash2 size={16} />} onClick={onDelete} aria-label={`Elimina ${reminder.title}`} />
      </div>
    </article>
  );
}

function downloadIcs(reminder: Reminder) {
  const url = URL.createObjectURL(new Blob([buildReminderIcs(reminder, new Date())], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "promemoria-ordine.ics";
  link.click();
  URL.revokeObjectURL(url);
}
