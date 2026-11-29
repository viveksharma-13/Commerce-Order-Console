/** API client for Commerce Order Console backend. */
import type {
  Order,
  OrderCreatePayload,
  Product,
  Stats,
  ErrorResponse,
} from "../types/api";

const API_BASE = "http://127.0.0.1:8000/api";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error: ErrorResponse = await res.json().catch(() => ({
      error: { code: "unknown", message: res.statusText, details: {} },
    }));
    throw error;
  }

  return res.json();
}

export const api = {
  health: () => request<{ status: string; service: string }>(`/health`),

  stats: () => request<Stats>(`/stats`),

  products: (search?: string, category?: string) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    const qs = params.toString();
    return request<{ items: Product[]; count: number }>(`/products${qs ? `?${qs}` : ""}`);
  },

  product: (id: number) => request<Product>(`/products/${id}`),

  orders: (status?: string, search?: string) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    const qs = params.toString();
    return request<{ items: Order[]; count: number }>(`/orders${qs ? `?${qs}` : ""}`);
  },

  order: (id: number) => request<Order>(`/orders/${id}`),

  createOrder: (payload: OrderCreatePayload) =>
    request<Order>(`/orders`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: number, status: string) =>
    request<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  cancelOrder: (id: number) => request<Order>(`/orders/${id}/cancel`, {
    method: "POST",
  }),

  findOrderByReference: (reference: string) =>
    request<Order>(`/search/order/${encodeURIComponent(reference)}`),
};

export const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
};

export const formatDate = (iso: string): string => {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
