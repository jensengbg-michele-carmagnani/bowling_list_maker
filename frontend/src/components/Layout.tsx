import { Bell, Boxes, ClipboardList, Home, Moon, Settings, ShoppingCart, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";

export type Page = "dashboard" | "products" | "order" | "history" | "reminders" | "settings";

const nav = [
  { id: "dashboard", label: "Home", icon: Home },
  { id: "order", label: "Lista", icon: ShoppingCart },
  { id: "reminders", label: "Promemoria", icon: Bell },
  { id: "history", label: "Storico", icon: ClipboardList },
  { id: "products", label: "Prodotti", icon: Boxes }
] as const;

const desktopNav = [...nav, { id: "settings", label: "Impostazioni", icon: Settings }] as const;

type Props = {
  page: Page;
  setPage: (page: Page) => void;
  dark: boolean;
  setDark: (value: boolean) => void;
  children: ReactNode;
};

export function Layout({ page, setPage, dark, setDark, children }: Props) {
  return (
    <div className="min-h-screen bg-mist text-ink dark:bg-slate-950 dark:text-slate-100">
      <aside className="lane-surface fixed left-0 top-0 hidden h-screen w-64 flex-col p-5 text-white lg:flex">
        <div className="relative mb-8 flex items-center gap-3">
          <BrandMark className="h-12 w-12 rounded-[14px] ring-1 ring-white/20" />
          <div>
            <p className="text-xs font-semibold text-slate-300">Bowling Verona</p>
            <p className="font-display text-xl font-extrabold tracking-tight">Lista spesa</p>
          </div>
        </div>
        <nav className="relative space-y-1" aria-label="Navigazione principale">
          {desktopNav.map((item) => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? "page" : undefined}
              className={`tap-target flex w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold transition ${
                page === item.id ? "bg-white text-ink shadow-soft" : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <item.icon size={19} />
              {item.label}
            </button>
          ))}
        </nav>
        <button
          onClick={() => setDark(!dark)}
          className="tap-target relative mt-auto flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 text-sm font-bold text-white transition hover:bg-white/20"
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />}
          {dark ? "Tema chiaro" : "Tema scuro"}
        </button>
      </aside>

      <main className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-4 lg:ml-[max(16rem,calc(50vw-16rem))] lg:px-8 lg:pb-10 lg:pt-8">{children}</main>

      <nav aria-label="Navigazione mobile" className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 gap-0.5 border-t border-slate-200 bg-white/95 px-1.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        {nav.map((item) => {
          const isCurrent = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              aria-current={isCurrent ? "page" : undefined}
              className={`tap-target flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold ${isCurrent ? "text-brand-600" : "text-slate-500 dark:text-slate-400"}`}
            >
              <span className={`flex h-7 w-11 items-center justify-center rounded-full transition ${isCurrent ? "bg-brand-100 dark:bg-brand-950" : ""}`}>
                <item.icon size={20} />
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
