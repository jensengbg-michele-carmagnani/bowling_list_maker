import type { Memo, Reminder } from "../../../shared/reminders";
import type { ProductSuggestion } from "../../../shared/suggestions";

export type { Memo, Reminder };

export type Product = {
  id: number;
  name: string;
  category: string;
  unit: string;
  notes: string;
  price: number;
  icon: string;
  habitual: 0 | 1;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id?: number;
  product_id: number;
  productId?: number;
  name: string;
  category: string;
  unit: string;
  icon?: string;
  quantity: number;
  notes?: string;
  habitual?: 0 | 1;
};

export type Order = {
  id: number;
  name: string;
  company_name: string;
  created_at: string;
  updated_at: string;
  last_accessed_at: string;
  status: "draft" | "sent" | "received";
  items: OrderItem[];
  preview_items?: OrderItem[];
  item_count?: number;
  total_quantity?: number;
};

export type Settings = {
  businessName: string;
  logo: string;
  preferredExport: "pdf" | "xlsx" | "csv";
  categories: string[];
  units: string[];
};

export type OrderIntent =
  | { nonce: number; kind: "new"; companyName?: string }
  | { nonce: number; kind: "edit" | "reuse"; orderId: number };

export type ListSummaryRow = Pick<Order, "id" | "name" | "company_name" | "created_at" | "status"> & { item_count: number };

export type OrderInsights = {
  companies: Array<{ name: string; orderCount: number; lastOrderAt: string }>;
  suggestions: ProductSuggestion[];
  suggestionScope: "company" | "all";
  recentLists: ListSummaryRow[];
  drafts: ListSummaryRow[];
};

export type LastQuantity = {
  product_id: number;
  name: string;
  last_quantity: number | null;
  last_order_date: string | null;
};
