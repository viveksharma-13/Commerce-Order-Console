import { useEffect, useState, useCallback } from "react";
import { Search, Plus, Minus, Trash2, Package, ArrowLeft, Loader2 } from "lucide-react";
import { api, formatCurrency } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Badge } from "@/components/ui";
import { useToast } from "@/components/ui";
import type { Product, OrderCreatePayload } from "@/types/api";
import { useNavigate } from "react-router-dom";

interface CartItem {
  product: Product;
  quantity: number;
}

export function OrderCreate() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Load products on mount
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        const data = await api.products();
        setProducts(data.items);
      } catch (err) {
        console.error(err);
        addToast({ type: "error", title: "Failed to load products" });
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [addToast]);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const newQty = existing.quantity + 1;
        if (newQty > product.stock) {
          addToast({
            type: "warning",
            title: "Cannot add more",
            message: `Only ${product.stock} units available in stock`,
          });
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      if (product.stock === 0) {
        addToast({
          type: "warning",
          title: "Out of stock",
          message: `${product.name} is currently out of stock`,
        });
        return prev;
      }
      return [...prev, { product, quantity: 1 }];
    });
    setSearchQuery("");
  }, [addToast]);

  const updateQuantity = useCallback((productId: number, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const newQty = item.quantity + delta;
        if (newQty < 1) return item;
        if (newQty > item.product.stock) {
          addToast({
            type: "warning",
            title: "Insufficient stock",
            message: `Only ${item.product.stock} units available`,
          });
          return item;
        }
        return { ...item, quantity: newQty };
      })
    );
  }, [addToast]);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price_cents * item.quantity, 0);

  const canSubmit = cart.length > 0 && customerName.trim() && customerEmail.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload: OrderCreatePayload = {
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
        })),
        notes: notes.trim() || undefined,
      };

      const order = await api.createOrder(payload);
      addToast({
        type: "success",
        title: "Order created",
        message: `Reference: ${order.reference}`,
        duration: 8000,
      });
      navigate(`/orders/${order.id}`);
    } catch (err: any) {
      const message = err?.error?.message || "Failed to create order";
      setSubmitError(message);
      addToast({
        type: "error",
        title: "Order creation failed",
        message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => navigate(-1);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div className="page-header flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" onClick={handleBack} disabled>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div className="flex-1">
            <div className="skeleton h-8 w-64" />
            <div className="skeleton h-5 w-80 mt-1" />
          </div>
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="card">
              <div className="card-header">
                <div className="skeleton h-6 w-48" />
                <div className="skeleton h-4 w-64 mt-1" />
              </div>
              <div className="card-content">
                <div className="search-input-wrapper mb-4">
                  <div className="input-base search-input skeleton h-11" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="product-card skeleton h-48" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-6">
            <div className="card sticky top-24">
              <div className="card-header">
                <div className="skeleton h-6 w-32" />
              </div>
              <div className="card-content">
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 skeleton h-16" />
                  ))}
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <div className="skeleton h-6 w-48" />
              </div>
              <div className="card-content">
                <div className="space-y-4">
                  <div className="input-base skeleton h-11" />
                  <div className="input-base skeleton h-11" />
                  <div className="textarea-base skeleton h-24" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Page header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Orders
          </Button>
          <div>
            <h1 className="page-title">Create Order</h1>
            <p className="page-subtitle">Add products and customer details to create a new order</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Product catalogue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="card-header">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="card-title">Product Catalogue</h2>
                  <p className="card-description">Search and add products to the order</p>
                </div>
                <span className="badge badge-info badge-sm">
                  {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
            <div className="card-content">
              <div className="search-input-wrapper relative mb-6 max-w-md">
                <Search className="search-input-icon" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search products by name or SKU..."
                  value={searchQuery}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                  className="input-base search-input text-base"
                  aria-label="Search products"
                />
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state" style={{ padding: "var(--space-8)" }}>
                  <Package className="empty-state-icon" />
                  <h3 className="empty-state-title">
                    {searchQuery ? "No products match your search" : "No products available"}
                  </h3>
                  <p className="empty-state-description">
                    {searchQuery ? "Try a different search term" : "No products in the catalogue"}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className={`
                        product-card ${product.stock === 0 ? 'disabled' : ''}
                      `}
                      onClick={() => product.stock > 0 && addToCart(product)}
                    >
                      <div className="product-card-header">
                        <span className="product-card-sku">{product.sku}</span>
                        <span className={`
                          badge badge-sm
                          ${product.stock === 0 ? 'badge-danger' : product.stock <= 10 ? 'badge-warning' : 'badge-success'}
                        `}>
                          {product.stock === 0 ? "Out of Stock" : product.stock <= 10 ? "Low Stock" : "In Stock"}
                        </span>
                      </div>
                      <h4 className="product-card-name">{product.name}</h4>
                      <p className="product-card-category">{product.category}</p>
                      {product.description && (
                        <p className="product-card-description">{product.description}</p>
                      )}
                      <div className="product-card-footer">
                        <span className="product-card-stock">
                          Stock: <strong>{product.stock}</strong> available
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="product-card-price">{formatCurrency(product.price_cents)}</span>
                          {product.stock > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(product);
                              }}
                              className="product-card-add"
                              aria-label={`Add ${product.name} to order`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order summary */}
        <div className="space-y-6">
          {/* Cart */}
          <div className="card sticky top-24">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="card-title">Order Items</h2>
                  <p className="card-description">{cart.length} item{cart.length !== 1 ? "s" : ""}</p>
                </div>
              </div>
            </div>
            <div className="card-content">
              {cart.length === 0 ? (
                <div className="empty-state" style={{ padding: "var(--space-8)" }}>
                  <Package className="empty-state-icon" />
                  <h3 className="empty-state-title">No items added</h3>
                  <p className="empty-state-description">Search and click products to add them</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 p-3 bg-bg rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-primary truncate">{item.product.name}</p>
                        <p className="text-sm text-muted">{formatCurrency(item.product.price_cents)} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, -1)}
                          disabled={item.quantity <= 1}
                          className="p-2 rounded-lg border border-border hover:bg-elevated disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-12 text-center font-medium tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="p-2 rounded-lg border border-border hover:bg-elevated disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="ml-2 p-2 rounded-lg text-muted hover:text-danger hover:bg-danger-light/10 transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cart.length > 0 && (
              <div className="card-footer">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary">Subtotal</span>
                    <span className="font-medium tabular-nums">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold border-t border-border pt-3">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCurrency(subtotal)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer details */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Customer Details</h2>
              <p className="card-description">Required for order creation</p>
            </div>
            <div className="card-content">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="customer-name" className="block text-sm font-medium text-secondary mb-2">
                    Customer Name
                  </label>
                  <Input
                    id="customer-name"
                    placeholder="John Doe"
                    value={customerName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerName(e.target.value)}
                    required
                    error={submitError ? undefined : undefined}
                  />
                </div>
                <div>
                  <label htmlFor="customer-email" className="block text-sm font-medium text-secondary mb-2">
                    Customer Email
                  </label>
                  <Input
                    id="customer-email"
                    type="email"
                    placeholder="john@example.com"
                    value={customerEmail}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="notes" className="block text-sm font-medium text-secondary mb-2">
                    Notes (optional)
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    placeholder="Delivery instructions, special requests..."
                    value={notes}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
                    className="textarea-base input-base"
                  />
                </div>

                {submitError && (
                  <div className="p-3 rounded-lg border text-sm" style={{
                    backgroundColor: "var(--color-danger-light)",
                    borderColor: "var(--color-danger)",
                    color: "var(--color-danger-text)",
                  }}>
                    {submitError}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  loading={submitting}
                  disabled={!canSubmit || submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Order"
                  )}
                </Button>

                <p className="text-xs text-muted text-center">
                  Stock will be reserved upon successful creation. Invalid quantities or insufficient
                  stock will reject the entire order.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}