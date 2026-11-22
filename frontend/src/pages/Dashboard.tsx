import { BarChart3, Bell, ChevronRight, FileClock, PlusCircle, Settings, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { isReminderPending, WEEKDAYS } from "../../../shared/reminders";
import { Button } from "../components/Button";
import type { Page } from "../components/Layout";
import { MemoComposer } from "../components/MemoComposer";
import { useAsync } from "../hooks/useAsync";
import { api } from "../services/api";
import { formatDate } from "../utils/format";
import { StatsPage } from "./StatsPage";

type Props = {
  isActive: boolean;
  setPage: (page: Page) => void;
  onNewList: (companyName?: string) => void;
  onOpenList: (orderId: number) => void;
};

export function Dashboard({ isActive, setPage, onNewList, onOpenList }: Props) {
  const { data: insights, error } = useAsync(() => api.orders.insights(), [isActive]);
  const { data: reminderData, refresh: refreshReminders } = useAsync(api.reminders.list, [isActive]);
  const [showStats, setShowStats] = useState(false);

  const pendingReminders = useMemo(() => {
    const now = new Date();
    return (reminderData?.reminders ?? []).filter((reminder) => isReminderPending(reminder, now));
  }, [reminderData]);

  const dueCount = insights?.suggestions.filter((item) => item.urgency === "due").length ?? 0;
  const drafts = insights?.drafts ?? [];
  const hasNothingToDo = !pendingReminders.length && !drafts.length && !dueCount;

  return (
    <section className="space-y-4">
      <header className="lane-surface rounded-3xl p-5 text-white shadow-soft">
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold capitalize text-slate-200">{new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-none">Cosa serve oggi?</h1>
          </div>
          <button type="button" onClick={() => setPage("settings")} className="tap-target flex shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 lg:hidden" aria-label="Impostazioni">
            <Settings size={19} />
          </button>
        </div>
        <button type="button" onClick={() => onNewList()} className="relative mt-5 flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left text-ink transition hover:bg-brand-50 active:scale-[0.99]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"><PlusCircle size={24} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-extrabold leading-tight">Prepara una nuova lista</span>
            <span className="block text-sm font-medium text-slate-600">
              {dueCount ? `${dueCount} prodotti probabilmente da riordinare` : "Ti suggerisco cosa ordinare dallo storico"}
            </span>
          </span>
          <ChevronRight className="shrink-0 text-slate-400" />
        </button>
      </header>

      {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900">{error}</div>}

      {!!pendingReminders.length && (
        <Panel icon={<Bell size={18} className="text-amber-600" />} title="Da fare">
          {pendingReminders.map((reminder) => (
            <TaskRow
              key={reminder.id}
              title={reminder.title}
              subtitle={`${WEEKDAYS[reminder.weekday]} alle ${reminder.time}${reminder.companyName ? ` · ${reminder.companyName}` : ""}`}
              action="Prepara"
              onClick={() => onNewList(reminder.companyName || undefined)}
            />
          ))}
        </Panel>
      )}

      {!!drafts.length && (
        <Panel icon={<FileClock size={18} className="text-sky-600" />} title="Liste da finire">
          {drafts.slice(0, 3).map((draft) => (
            <TaskRow key={draft.id} title={draft.company_name} subtitle={`${draft.item_count} prodotti · ${formatDate(draft.created_at)}`} action="Riprendi" onClick={() => onOpenList(draft.id)} />
          ))}
        </Panel>
      )}

      {hasNothingToDo && insights && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-900">
          <Sparkles size={17} /> Tutto in ordine, nessuna scadenza per ora.
        </p>
      )}

      <MemoComposer memos={reminderData?.memos ?? []} onChanged={refreshReminders} />

      <Button variant="ghost" className="w-full" icon={<BarChart3 size={18} />} onClick={() => setShowStats(!showStats)}>
        {showStats ? "Nascondi statistiche" : "Mostra statistiche"}
      </Button>
      {showStats && <StatsPage />}
    </section>
  );
}

function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 className="flex items-center gap-1.5 font-extrabold">{icon} {title}</h2>
      <div className="mt-2 space-y-1.5">{children}</div>
    </section>
  );
}

function TaskRow({ title, subtitle, action, onClick }: { title: string; subtitle: string; action: string; onClick: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 pl-3 dark:bg-slate-950/40">
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{title}</p>
        <p className="truncate text-xs text-slate-500">{subtitle}</p>
      </div>
      <Button variant="ghost" onClick={onClick}>{action}</Button>
    </div>
  );
}
