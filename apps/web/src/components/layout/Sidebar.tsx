import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLayout } from "@/context/LayoutContext";

const navigation = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/products", label: "Products", icon: Package },
  { path: "/orders", label: "Orders", icon: ShoppingCart },
  { path: "/orders/create", label: "Create Order", icon: PlusCircle },
];

export function Sidebar() {
  const location = useLocation();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useLayout();

  return (
    <aside
      className={`sidebar ${mobileOpen ? "open" : ""}`}
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-between" style={{ height: "var(--header-height)", padding: "0 14px", borderBottom: "1px solid var(--sidebar-border)" }}>
        <NavLink to="/" className="flex items-center gap-3" aria-label="Go to dashboard" onClick={() => setMobileOpen(false)}>
          <div className="logo-mark">
            <Package size={18} />
          </div>
          {!collapsed && (
            <div>
              <div className="font-semibold text-sm" style={{ color: "var(--sidebar-text)", letterSpacing: "-0.02em" }}>
                Commerce
              </div>
              <div className="text-xs" style={{ color: "var(--sidebar-text-muted)" }}>
                Order Console
              </div>
            </div>
          )}
        </NavLink>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 32, height: 32, color: "var(--sidebar-text-muted)" }}
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto" style={{ padding: "16px 10px" }} aria-label="Main">
        <ul className="space-y-1" role="list">
          {navigation.map((item) => {
            const isCreate = location.pathname.startsWith("/orders/create");
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : item.path === "/orders"
                  ? location.pathname.startsWith("/orders") && !isCreate
                  : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
            const active = isActive;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={`sidebar-nav-link ${active ? "active" : ""} ${collapsed ? "justify-center" : ""}`}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  <item.icon size={18} aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {!collapsed && (
        <div style={{ padding: 16, borderTop: "1px solid var(--sidebar-border)" }}>
          <p className="text-xs" style={{ color: "var(--sidebar-text-muted)", textAlign: "center" }}>
            Staff operations · v1.0
          </p>
        </div>
      )}
    </aside>
  );
}
