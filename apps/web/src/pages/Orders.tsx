import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, ShoppingCart } from "lucide-react";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Select } from "@/components/ui";
import { Button } from "@/components/ui";
import type { Order } from "@/types/api";
import { STATUS_CONFIG } from "@/types/api";
import { useNavigate, useSearchParams } from "react-router-dom";

export function Orders() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.orders(statusFilter || undefined, search || undefined);
      setOrders(data.items);
    } catch (err) {
      setError("Failed to load orders");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const fromUrl = searchParams.get("search") ?? "";
    if (fromUrl !== search) setSearch(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: "placed", label: "Placed" },
    { value: "packed", label: "Packed" },
    { value: "shipped", label: "Shipped" },
    { value: "cancelled", label: "Cancelled" },
  ];

  if (error && !loading && orders.length === 0) {
    return (
      <div className="empty-state animate-fade-in">
        <ShoppingCart className="empty-state-icon" />
        <h3 className="empty-state-title">Unable to load orders</h3>
        <p className="empty-state-description">{error}</p>
        <Button className="mt-4" onClick={() => void loadOrders()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="page-subtitle">Track, filter, and fulfill customer orders</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => void loadOrders()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
          <Button size="sm" onClick={() => navigate("/orders/create")}>
            <ShoppingCart className="h-4 w-4" /> Create Order
          </Button>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-content py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="search-input-wrapper relative flex-1 max-w-md">
              <Search className="search-input-icon" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by reference..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchParams(e.target.value ? { search: e.target.value } : {});
                }}
                className="input-base search-input"
                aria-label="Search orders"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
              className="w-full sm:w-48"
            />
          </div>
        </div>
      </div>

      <div className="text-sm text-muted mb-4">
        Showing <strong>{orders.length}</strong> order{orders.length !== 1 ? "s" : ""}
        {search && <span> matching “{search}”</span>}
        {statusFilter && <span> · {statusOptions.find((s) => s.value === statusFilter)?.label}</span>}
      </div>

      <div className="card">
        <div className="card-content p-0">
          {!loading && orders.length === 0 ? (
            <div className="empty-state" style={{ padding: "var(--space-12)" }}>
              <ShoppingCart className="empty-state-icon" />
              <h3 className="empty-state-title">No orders found</h3>
              <p className="empty-state-description">
                {search || statusFilter ? "Try adjusting your filters" : "No orders yet."}
              </p>
              {!search && !statusFilter && (
                <Button onClick={() => navigate("/orders/create")} className="mt-4">
                  Create Order
                </Button>
              )}
            </div>
          ) : (
            <div className="table-container" style={{ border: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((row) => {
                    const config = STATUS_CONFIG[row.status];
                    return (
                      <tr key={row.id}>
                        <td className="font-mono font-medium text-primary">{row.reference}</td>
                        <td>
                          <p className="font-medium">{row.customer_name}</p>
                          <p className="text-xs text-muted">{row.customer_email}</p>
                        </td>
                        <td>
                          <span className={`badge badge-${config.color} badge-sm`}>{config.label}</span>
                        </td>
                        <td className="font-medium tabular-nums">{row.items?.length ?? 0}</td>
                        <td className="font-medium tabular-nums">{formatCurrency(row.total_cents)}</td>
                        <td className="text-sm text-muted">{formatDate(row.created_at)}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${row.id}`)}
                            className="btn-base btn-ghost btn-sm"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
