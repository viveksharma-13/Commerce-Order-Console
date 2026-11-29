import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  Package,
  PackageCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { DonutChart, HorizontalBars, LineChart } from "@/components/dashboard/Analytics";
import type { Order, Product, Stats } from "@/types/api";
import { STATUS_CONFIG } from "@/types/api";

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [statsData, ordersData, productsData] = await Promise.all([
          api.stats(),
          api.orders(),
          api.products(),
        ]);
        setStats(statsData);
        setOrders(ordersData.items);
        setProducts(productsData.items);
      } catch (err) {
        setError("Failed to load dashboard data");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const placedCount = stats?.orders.placed?.count ?? 0;
  const packedCount = stats?.orders.packed?.count ?? 0;
  const shippedCount = stats?.orders.shipped?.count ?? 0;
  const cancelledCount = stats?.orders.cancelled?.count ?? 0;
  const totalOrders = placedCount + packedCount + shippedCount + cancelledCount;
  const recentOrders = orders.slice(0, 5);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 10);
  const outOfStock = products.filter((p) => p.stock === 0);

  const activity = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const buckets = new Map<string, { label: string; value: number; sort: number }>();
    for (const order of orders) {
      const d = new Date(order.created_at);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const existing = buckets.get(key);
      if (existing) existing.value += 1;
      else buckets.set(key, { label: months[d.getMonth()], value: 1, sort: d.getFullYear() * 12 + d.getMonth() });
    }
    return [...buckets.values()].sort((a, b) => a.sort - b.sort).slice(-8);
  }, [orders]);

  const topProducts = useMemo(() => {
    const qty = new Map<string, number>();
    for (const order of orders) {
      if (order.status === "cancelled") continue;
      for (const item of order.items ?? []) {
        qty.set(item.product_name, (qty.get(item.product_name) ?? 0) + item.quantity);
      }
    }
    return [...qty.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({ label, value, meta: `${value} sold` }));
  }, [orders]);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="skeleton h-10 w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state animate-fade-in">
        <AlertTriangle className="empty-state-icon" />
        <h3 className="empty-state-title">Unable to load dashboard</h3>
        <p className="empty-state-description">{error}</p>
      </div>
    );
  }

  const kpis = [
    { label: "Total Orders", value: totalOrders, icon: ShoppingCart, variant: "", iconClass: "stat-card-icon-brand" },
    { label: "Awaiting Fulfillment", value: placedCount + packedCount, icon: Clock, variant: "warning", iconClass: "stat-card-icon-warning" },
    { label: "Shipped Orders", value: shippedCount, icon: Truck, variant: "success", iconClass: "stat-card-icon-success" },
    { label: "Total Revenue", value: formatCurrency(stats?.revenue_cents ?? 0), icon: DollarSign, variant: "info", iconClass: "stat-card-icon-info" },
    { label: "Placed Orders", value: placedCount, icon: Clock, variant: "", iconClass: "stat-card-icon-brand" },
    { label: "Packed Orders", value: packedCount, icon: PackageCheck, variant: "", iconClass: "stat-card-icon-success" },
    { label: "Low Stock Products", value: stats?.low_stock_count ?? 0, icon: AlertTriangle, variant: (stats?.low_stock_count ?? 0) > 0 ? "warning" : "", iconClass: "stat-card-icon-warning" },
    { label: "Out of Stock Products", value: stats?.out_of_stock_count ?? 0, icon: Package, variant: (stats?.out_of_stock_count ?? 0) > 0 ? "danger" : "", iconClass: "stat-card-icon-danger" },
  ];

  return (
    <div className="animate-fade-in">
      <div className="page-header flex items-center justify-between" style={{ flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live operations overview from store inventory and orders</p>
        </div>
        <Link to="/orders/create" className="btn-base btn-primary btn-sm">
          Create order
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`stat-card ${kpi.variant}`}>
            <div className="stat-card-header">
              <div>
                <div className="stat-card-label">{kpi.label}</div>
                <div className="stat-card-value tabular-nums">{kpi.value}</div>
              </div>
              <div className={`stat-card-icon ${kpi.iconClass}`}>
                <kpi.icon size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <h2 className="card-title">Order activity</h2>
            <p className="card-description">Orders created by month from current store data</p>
          </div>
          <div className="card-content">
            <LineChart points={activity} />
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status distribution</h2>
            <p className="card-description">Current order mix</p>
          </div>
          <div className="card-content">
            <DonutChart
              centerLabel={String(totalOrders)}
              slices={[
                { label: "Placed", value: placedCount, color: "#60a5fa" },
                { label: "Packed", value: packedCount, color: "#5eead4" },
                { label: "Shipped", value: shippedCount, color: "#34d399" },
                { label: "Cancelled", value: cancelledCount, color: "#f87171" },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Top products</h2>
            <p className="card-description">Units sold in non-cancelled orders</p>
          </div>
          <div className="card-content">
            <HorizontalBars items={topProducts} />
          </div>
        </div>

        <div className="card lg:col-span-2">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="card-title">Recent orders</h2>
                <p className="card-description">Latest activity across statuses</p>
              </div>
              <Link to="/orders" className="text-sm font-medium text-brand flex items-center gap-1">
                View all <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          <div className="card-content p-0">
            {recentOrders.length === 0 ? (
              <div className="empty-state">
                <Package className="empty-state-icon" />
                <h3 className="empty-state-title">No orders yet</h3>
                <p className="empty-state-description">Create your first order to get started</p>
                <Link to="/orders/create" className="btn-base btn-primary btn-sm mt-4">Create Order</Link>
              </div>
            ) : (
              <div className="table-container" style={{ border: 0, borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Total</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((row) => {
                      const config = STATUS_CONFIG[row.status];
                      return (
                        <tr key={row.id}>
                          <td>
                            <Link to={`/orders/${row.id}`} className="font-mono font-medium text-primary">
                              {row.reference}
                            </Link>
                          </td>
                          <td>
                            <p className="font-medium">{row.customer_name}</p>
                            <p className="text-xs text-muted">{row.customer_email}</p>
                          </td>
                          <td>
                            <span className={`badge badge-${config.color}`}>{config.label}</span>
                          </td>
                          <td className="font-medium tabular-nums">{formatCurrency(row.total_cents)}</td>
                          <td className="text-sm text-muted">{formatDate(row.created_at)}</td>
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

      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <AlertTriangle size={18} className="text-warning" /> Inventory alerts
          </h2>
          <p className="card-description">Products at or below 10 units, from live catalogue data</p>
        </div>
        <div className="card-content">
          {lowStock.length === 0 && outOfStock.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <Package className="empty-state-icon" style={{ color: "var(--color-success)" }} />
              <h3 className="empty-state-title">Inventory healthy</h3>
              <p className="empty-state-description">All products have sufficient stock</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {[...outOfStock, ...lowStock].map((p) => (
                <div key={p.id} className={`alert-card ${p.stock === 0 ? "danger" : "warning"}`}>
                  <Package className="alert-card-icon" size={18} />
                  <div className="alert-card-content">
                    <p className="alert-card-title">{p.name}</p>
                    <p className="alert-card-description">
                      {p.sku} · Stock {p.stock} · {p.stock === 0 ? "Out of stock" : "Low stock"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
