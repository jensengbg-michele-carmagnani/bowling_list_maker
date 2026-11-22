import type { LastQuantity, Memo, Order, OrderInsights, Product, Reminder, Settings } from "../types/domain";

// All frontend calls go through the centralized root API module deployed at /api.
const centralizedApiBaseUrl = "/api";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${centralizedApiBaseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });
  redirectIfSignedOut(response);
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Errore di rete" }));
    throw new Error(error.message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  products: {
    list: (params = "") => request<Product[]>(`/products${params}`),
    create: (product: Partial<Product>) => request<Product>("/products", { method: "POST", body: JSON.stringify(product) }),
    update: (id: number, product: Partial<Product>) => request<Product>(`/products/${id}`, { method: "PUT", body: JSON.stringify(product) }),
    remove: (id: number) => request<void>(`/products/${id}`, { method: "DELETE" })
  },
  orders: {
    list: () => request<Order[]>("/orders"),
    get: (id: number) => request<Order>(`/orders/${id}`),
    create: (order: { companyName: string; name?: string; status?: Order["status"]; items: Array<{ productId: number; quantity: number; notes?: string }> }) =>
      request<Order>("/orders", { method: "POST", body: JSON.stringify(order) }),
    update: (id: number, order: { companyName?: string; name?: string; status?: Order["status"]; items?: Array<{ productId: number; quantity: number; notes?: string }> }) =>
      request<Order>(`/orders/${id}`, { method: "PUT", body: JSON.stringify(order) }),
    duplicate: (id: number) => request<Order>(`/orders/${id}/duplicate`, { method: "POST" }),
    remove: (id: number) => request<void>(`/orders/${id}`, { method: "DELETE" }),
    previous: () => request<Array<{ product_id: number; quantity: number; name: string; category: string; unit: string; icon?: string }>>("/orders/previous"),
    lastQuantities: () => request<LastQuantity[]>("/orders/last-quantities"),
    insights: (company = "") => request<OrderInsights>(`/orders/insights${company ? `?company=${encodeURIComponent(company)}` : ""}`)
  },
  reminders: {
    list: () => request<{ reminders: Reminder[]; memos: Memo[] }>("/reminders"),
    create: (reminder: Pick<Reminder, "title" | "companyName" | "weekday" | "time" | "enabled">) =>
      request<Reminder>("/reminders", { method: "POST", body: JSON.stringify(reminder) }),
    update: (id: string, patch: Partial<Pick<Reminder, "title" | "companyName" | "weekday" | "time" | "enabled" | "lastDoneAt">>) =>
      request<Reminder>(`/reminders/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
    remove: (id: string) => request<void>(`/reminders/${id}`, { method: "DELETE" }),
    complete: (companyName: string) =>
      request<{ reminders: Reminder[] }>("/reminders/complete", { method: "POST", body: JSON.stringify({ companyName }) })
  },
  memos: {
    create: (text: string) => request<Memo>("/memos", { method: "POST", body: JSON.stringify({ text }) }),
    remove: (id: string) => request<void>(`/memos/${id}`, { method: "DELETE" })
  },
  settings: {
    get: () => request<Settings>("/settings"),
    update: (settings: Partial<Settings>) => request<Settings>("/settings", { method: "PUT", body: JSON.stringify(settings) })
  },
  stats: {
    dashboard: () => request<{ totalProducts: number; lastOrder?: Order }>("/stats/dashboard"),
    orders: () => request<{ frequentProducts: Array<Record<string, number | string>>; ordersOverTime: Array<Record<string, number | string>> }>("/stats/orders")
  },
  logout: () => fetch("/api/auth/logout", { method: "POST" }),
  exportUrl: (orderId: number, format: "pdf" | "xlsx" | "csv") => `${centralizedApiBaseUrl}/export/orders/${orderId}/${format}`,
  databaseUrl: () => `${centralizedApiBaseUrl}/export/database`,
  importProducts: async (file: File) => upload("/import/products", file),
  restore: async (file: File) => upload("/import/restore", file),
  seedBeverages: () => request<{ totalSeedProducts: number; inserted: number; skipped: number }>("/import/beverage-catalog", { method: "POST" }),
  seedKitchen: () => request<{ totalSeedProducts: number; inserted: number; skipped: number }>("/import/kitchen-catalog", { method: "POST" })
};

function redirectIfSignedOut(response: Response) {
  if (response.status === 401 && typeof window !== "undefined") window.location.assign("/login");
}

async function upload(path: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${centralizedApiBaseUrl}${path}`, { method: "POST", body: form });
  redirectIfSignedOut(response);
  if (!response.ok) throw new Error("Caricamento non riuscito");
  return response.json();
}
