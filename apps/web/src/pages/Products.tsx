import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle, Package, Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { api, formatCurrency } from "@/lib/api";
import { Select } from "@/components/ui";
import type { Product } from "@/types/api";

export function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [category, setCategory] = useState("");

  useEffect(() => {
    const fromUrl = searchParams.get("search") ?? "";
    if (fromUrl && fromUrl !== search) setSearch(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        const data = await api.products(search || undefined, category || undefined);
        setProducts(data.items);
      } catch (err) {
        setError("Failed to load products");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [search, category]);

  const categories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category));
    return Array.from(cats).sort();
  }, [products]);

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", variant: "danger" as const, icon: <Package className="h-3.5 w-3.5" /> };
    if (stock <= 10) return { label: "Low Stock", variant: "warning" as const, icon: <AlertTriangle className="h-3.5 w-3.5" /> };
    return { label: "In Stock", variant: "success" as const, icon: <CheckCircle className="h-3.5 w-3.5" /> };
  };

  if (error) {
    return (
      <div className="empty-state animate-fade-in">
        <Package className="empty-state-icon" />
        <h3 className="empty-state-title">Unable to load products</h3>
        <p className="empty-state-description">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Catalogue, SKUs, and live inventory status</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto" style={{ flexWrap: "wrap" }}>
          <div className="search-input-wrapper relative flex-1" style={{ minWidth: 200 }}>
            <Search className="search-input-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchParams(e.target.value ? { search: e.target.value } : {});
              }}
              className="input-base search-input"
              aria-label="Search products"
            />
          </div>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[{ value: "", label: "All Categories" }, ...categories.map((c) => ({ value: c, label: c }))]}
            className="w-full sm:w-48"
          />
        </div>
      </div>

      <div className="text-sm text-muted mb-4">
        {loading ? "Loading…" : (
          <>
            Showing <strong>{products.length}</strong> product{products.length !== 1 ? "s" : ""}
            {search && <span> matching “{search}”</span>}
            {category && <span> in {category}</span>}
          </>
        )}
      </div>

      <div className="card">
        <div className="card-content p-0">
          {!loading && products.length === 0 ? (
            <div className="empty-state" style={{ padding: "var(--space-12)" }}>
              <Package className="empty-state-icon" />
              <h3 className="empty-state-title">No products found</h3>
              <p className="empty-state-description">
                {search || category ? "Try adjusting your filters" : "No products in catalogue"}
              </p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {(loading ? [] : products).map((row) => {
                    const status = getStockStatus(row.stock);
                    return (
                      <tr key={row.id}>
                        <td className="font-mono text-sm text-muted">{row.sku}</td>
                        <td className="font-medium text-primary">{row.name}</td>
                        <td>
                          <span className="badge badge-default badge-sm">{row.category}</span>
                        </td>
                        <td className="font-medium tabular-nums">{formatCurrency(row.price_cents)}</td>
                        <td className="font-medium tabular-nums">
                          <span className={row.stock === 0 ? "text-danger" : row.stock <= 10 ? "text-warning" : "text-success"}>
                            {row.stock}
                          </span>
                        </td>
                        <td>
                          <span className={`badge badge-${status.variant} badge-sm`}>
                            {status.icon}
                            {status.label}
                          </span>
                        </td>
                        <td className="text-sm text-secondary">{row.description || "—"}</td>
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
