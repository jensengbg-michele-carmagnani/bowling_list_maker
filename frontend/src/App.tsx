import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Layout, type Page } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { History } from "./pages/History";
import { OrderBuilder } from "./pages/OrderBuilder";
import { Products } from "./pages/Products";
import { RemindersPage } from "./pages/RemindersPage";
import { SettingsPage } from "./pages/SettingsPage";
import { useAsync } from "./hooks/useAsync";
import { api } from "./services/api";
import type { OrderIntent } from "./types/domain";

const themeChangeEvent = "theme-change";

function subscribeTheme(callback: () => void) {
  if (typeof window === "undefined") return () => {};

  const handler = () => callback();
  window.addEventListener(themeChangeEvent, handler);
  window.addEventListener("storage", handler);

  return () => {
    window.removeEventListener(themeChangeEvent, handler);
    window.removeEventListener("storage", handler);
  };
}

function getThemeSnapshot() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("theme") === "dark";
}

export function App() {
  const [page, setPageState] = useState<Page>("dashboard");
  const [orderIntent, setOrderIntent] = useState<OrderIntent | null>(null);
  const intentCounter = useRef(0);
  const settings = useAsync(api.settings.get, []);
  const dark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function setDark(value: boolean) {
    window.localStorage.setItem("theme", value ? "dark" : "light");
    window.dispatchEvent(new Event(themeChangeEvent));
  }

  const openOrder = useCallback((intent: DistributiveOmit<OrderIntent, "nonce">) => {
    intentCounter.current += 1;
    setOrderIntent({ ...intent, nonce: intentCounter.current } as OrderIntent);
    setPageState("order");
  }, []);

  const startNewList = useCallback((companyName?: string) => openOrder({ kind: "new", companyName }), [openOrder]);
  const editList = useCallback((orderId: number) => openOrder({ kind: "edit", orderId }), [openOrder]);
  const reuseList = useCallback((orderId: number) => openOrder({ kind: "reuse", orderId }), [openOrder]);

  // The tab keeps the list in progress: changing page never loses it.
  function setPage(next: Page) {
    if (next === "order" && !orderIntent) {
      startNewList();
      return;
    }
    setPageState(next);
  }

  return (
    <Layout page={page} setPage={setPage} dark={dark} setDark={setDark}>
      {settings.error && (
        <div className="mb-3 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900">
          Errore API: {settings.error}
        </div>
      )}
      {page === "dashboard" && <Dashboard isActive setPage={setPage} onNewList={startNewList} onOpenList={editList} />}
      {page === "reminders" && <RemindersPage onNewList={startNewList} />}
      {page === "products" && <Products settings={settings.data} />}
      {orderIntent && (
        <div hidden={page !== "order"}>
          <OrderBuilder key={orderIntent.nonce} intent={orderIntent} isActive={page === "order"} onNewList={() => startNewList()} />
        </div>
      )}
      {page === "history" && <History onEdit={editList} onReuse={reuseList} />}
      {page === "settings" && <SettingsPage key={settings.data ? "ready" : "loading"} settings={settings.data} refresh={settings.refresh} dark={dark} setDark={setDark} />}
    </Layout>
  );
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
