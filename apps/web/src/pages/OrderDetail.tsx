import { useEffect, useState } from "react";
import { ArrowLeft, Trash2, Package, Truck, CheckCircle, AlertTriangle, X, Clock } from "lucide-react";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui";
import { Button } from "@/components/ui";
import { Modal } from "@/components/ui";
import { useToast } from "@/components/ui";
import { useParams, useNavigate } from "react-router-dom";
import type { Order } from "@/types/api";
import { STATUS_CONFIG } from "@/types/api";

const TRANSITIONS: Record<string, string[]> = {
  placed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  placed: <Clock className="h-4 w-4" />,
  packed: <Package className="h-4 w-4" />,
  shipped: <Truck className="h-4 w-4" />,
  cancelled: <X className="h-4 w-4" />,
};

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: "cancel" | "status";
    status?: string;
  } | null>(null);

  useEffect(() => {
    async function loadOrder() {
      if (!id) return;
      try {
        setLoading(true);
        const data = await api.order(parseInt(id, 10));
        setOrder(data);
      } catch (err: any) {
        if (err?.error?.code === "not_found") {
          setError("Order not found");
        } else {
          setError("Failed to load order");
        }
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    if (!order) return;
    setActionLoading(newStatus);
    try {
      const updated = await api.updateOrderStatus(order.id, newStatus);
      setOrder(updated);
      addToast({
        type: "success",
        title: "Status updated",
        message: `Order ${STATUS_CONFIG[newStatus as keyof typeof STATUS_CONFIG].label.toLowerCase()}`,
      });
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Failed to update status",
        message: err?.error?.message || "Unknown error",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setActionLoading("cancel");
    try {
      const updated = await api.cancelOrder(order.id);
      setOrder(updated);
      addToast({
        type: "success",
        title: "Order cancelled",
        message: "Inventory has been restored",
      });
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Cancellation failed",
        message: err?.error?.message || "Unknown error",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const allowedTransitions = order ? TRANSITIONS[order.status] ?? [] : [];
  const canCancel = order && (order.status === "placed" || order.status === "packed");

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate(-1)} size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-text-primary">Order Detail</h1>
          </div>
        </div>
        <Card>
          <CardContent>
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-12 skeleton rounded" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate("/orders")} size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </div>
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-text-muted mx-auto mb-4" />
          <p className="text-text-secondary">{error}</p>
          <Button onClick={() => navigate("/orders")} className="mt-4">Back to Orders</Button>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const statusConfig = STATUS_CONFIG[order.status];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate(-1)} size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Order {order.reference}</h1>
            <p className="text-text-secondary mt-1">Created {formatDate(order.created_at)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className={`badge ${statusConfig.bg}`} style={{ padding: "8px 12px" }}>
            {STATUS_ICONS[order.status]}
            <span className="font-medium">{statusConfig.label}</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Order details + items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer info */}
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-text-muted">Name</p>
                <p className="font-medium">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Email</p>
                <p className="font-medium">{order.customer_email}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Order Reference</p>
                <p className="font-mono font-medium">{order.reference}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Created</p>
                <p className="font-medium">{formatDate(order.created_at)}</p>
              </div>
              {order.notes && (
                <div className="sm:col-span-2">
                  <p className="text-sm text-text-muted">Notes</p>
                  <p className="font-medium">{order.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Items */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Order Items ({order.items.length})</CardTitle>
                <div className="font-semibold tabular-nums">{formatCurrency(order.total_cents)}</div>
              </div>
            </CardHeader>
            <CardContent>
              {order.items.length === 0 ? (
                <p className="text-text-muted text-center py-4">No items</p>
              ) : (
                <div className="space-y-3">
                  {order.items.map((item: OrderItem, index: number) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg" style={{ background: "var(--color-bg-muted)" }}
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <span className="text-sm text-text-muted w-6 text-center">{index + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-text-primary truncate">{item.product_name}</p>
                          <p className="text-sm text-text-muted">{item.product_sku} • {formatCurrency(item.unit_price_cents)} each</p>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-text-secondary">Qty: <span className="font-medium tabular-nums">{item.quantity}</span></span>
                          <span className="font-medium tabular-nums text-text-primary">{formatCurrency(item.line_total_cents)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <CardFooter>
              <div className="flex items-center justify-between w-full">
                <span className="text-text-secondary">Order Total</span>
                <span className="text-xl font-bold tabular-nums">{formatCurrency(order.total_cents)}</span>
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* Right: Fulfillment actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Fulfillment</CardTitle>
              <CardDescription>Manage order status and actions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Status timeline */}
              <div className="space-y-3">
                {(["placed", "packed", "shipped"] as const).map((status) => {
                  const isCompleted = ["placed", "packed", "shipped"].indexOf(order.status) >=
                    ["placed", "packed", "shipped"].indexOf(status);
                  const isCurrent = order.status === status;
                  const config = STATUS_CONFIG[status];
                  return (
                    <div
                      key={status}
                      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                        isCurrent ? "ring-2" : ""
                      }`}
                      style={{ background: isCurrent ? "var(--color-brand-light)" : "var(--color-bg-muted)" }}
                    >
                      <div
                        className={`
                          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                          ${isCompleted
                            ? "bg-success text-white"
                            : isCurrent
                            ? "bg-brand text-white"
                            : "bg-hover text-muted"
                          }`}
                      >
                        {isCompleted ? (
                          <CheckCircle className="h-5 w-5" />
                        ) : (
                          STATUS_ICONS[status]
                        )}
                      </div>
                      <div className="flex-1">
                        <p className={`font-medium ${isCompleted || isCurrent ? "text-text-primary" : "text-text-muted"}`}>
                          {config.label}
                        </p>
                        <p className="text-xs text-text-muted">
                          {status === "placed" && "Order received and confirmed"}
                          {status === "packed" && "Items packed and ready for shipment"}
                          {status === "shipped" && "Order shipped to customer"}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {order.status === "cancelled" && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-danger-light/50 border border-danger-light">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-danger text-white">
                      <X className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium text-danger-text">Cancelled</p>
                      <p className="text-xs text-danger-text">Order cancelled, inventory restored</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border space-y-2">
                {allowedTransitions.map((status) => (
                  <Button
                    key={status}
                    variant={status === "shipped" ? "primary" : "secondary"}
                    size="sm"
                    className="w-full"
                    loading={actionLoading === status}
                    onClick={() => handleStatusChange(status)}
                  >
                    <span className="flex items-center justify-center gap-2">
                      {STATUS_ICONS[status]}
                      Mark as {STATUS_CONFIG[status as keyof typeof STATUS_CONFIG].label}
                    </span>
                  </Button>
                ))}

                {canCancel && (
                  <Button
                    variant="danger"
                    size="sm"
                    className="w-full"
                    loading={actionLoading === "cancel"}
                    onClick={() => setConfirmAction({ type: "cancel" })}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Cancel Order
                  </Button>
                )}

                {allowedTransitions.length === 0 && !canCancel && (
                  <div className="text-center py-4 text-text-muted">
                    <p className="font-medium">No further actions available</p>
                    <p className="text-sm mt-1">
                      {order.status === "shipped"
                        ? "Shipped orders cannot be modified"
                        : "Order is complete"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Help text */}
          <Card variant="bordered">
            <CardContent className="pt-0">
              <div className="text-sm text-text-secondary space-y-2">
                <p className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0" />
                  <span>
                    <strong>Placed → Packed → Shipped</strong> is the required flow.
                    Skipping steps is not allowed.
                  </span>
                </p>
                <p className="flex items-center gap-2 ml-6">
                  <Package className="h-4 w-4 text-info flex-shrink-0" />
                  <span>Cancellation restores inventory automatically.</span>
                </p>
                <p className="flex items-center gap-2 ml-6">
                  <CheckCircle className="h-4 w-4 text-success flex-shrink-0" />
                  <span>Repeat cancellation is safely rejected.</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Cancel confirmation modal */}
      <Modal
        isOpen={confirmAction?.type === "cancel"}
        onClose={() => setConfirmAction(null)}
        title="Cancel Order"
        description="This will cancel the order and restore all inventory. This action cannot be undone."
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmAction(null)}>
              Keep Order
            </Button>
            <Button variant="danger" onClick={handleCancel} loading={actionLoading === "cancel"}>
              Confirm Cancellation
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm">
          <p>Order <strong>{order.reference}</strong> will be marked as cancelled.</p>
          <p>All {order.items.length} item{order.items.length !== 1 ? "s" : ""} will have their quantities restored to available stock.</p>
          <div className="p-3 rounded-lg" style={{ background: "var(--color-bg-muted)" }}>
            <p className="font-medium">Items to be restored:</p>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              {order.items.map((item: OrderItem) => (
                <li key={item.id} className="text-sm text-text-secondary">
                  {item.product_name} — {item.quantity} unit{item.quantity !== 1 ? "s" : ""}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// Local type for OrderItem to avoid import issues
interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_sku: string;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}