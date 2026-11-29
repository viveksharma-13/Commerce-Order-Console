/** API types derived from FastAPI backend. */
export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  description: string;
  price_cents: number;
  stock: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_sku: string;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}

export interface Order {
  id: number;
  reference: string;
  customer_name: string;
  customer_email: string;
  status: "placed" | "packed" | "shipped" | "cancelled";
  total_cents: number;
  notes: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface Stats {
  orders: Record<string, { count: number; total_cents: number }>;
  revenue_cents: number;
  low_stock_count: number;
  out_of_stock_count: number;
}

export interface OrderCreatePayload {
  customer_name: string;
  customer_email: string;
  items: { product_id: number; quantity: number }[];
  notes?: string;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown>;
  };
}

export const STATUS_CONFIG: Record<Order["status"], {
  label: string;
  color: "info" | "brand" | "success" | "danger";
  bg: string;
  text: string;
}> = {
  placed: { label: "Placed", color: "info", bg: "badge-info", text: "text-info" },
  packed: { label: "Packed", color: "brand", bg: "badge-brand", text: "text-brand" },
  shipped: { label: "Shipped", color: "success", bg: "badge-success", text: "text-success" },
  cancelled: { label: "Cancelled", color: "danger", bg: "badge-danger", text: "text-danger" },
};

export const CATEGORY_COLORS: Record<string, string> = {
  Electronics: "text-purple-600",
  "Home & Kitchen": "text-amber-600",
  Sports: "text-emerald-600",
  Office: "text-slate-600",
};
