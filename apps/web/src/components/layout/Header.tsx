import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Sun, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";

export function Header() {
  const navigate = useNavigate();
  const { setMobileOpen, theme, toggleTheme } = useLayout();
  const [searchQuery, setSearchQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notifyRef.current && !notifyRef.current.contains(event.target as Node)) {
        setNotifyOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (/^ord[-_]/i.test(q)) {
      try {
        const order = await api.findOrderByReference(q);
        navigate(`/orders/${order.id}`);
        setSearchQuery("");
        return;
      } catch {
        navigate(`/orders?search=${encodeURIComponent(q)}`);
        return;
      }
    }
    navigate(`/products?search=${encodeURIComponent(q)}`);
  };

  return (
    <header className="top-header" role="banner">
      <div className="flex items-center justify-between h-full px-4" style={{ maxWidth: "var(--content-max-width)", margin: "0 auto", width: "100%" }}>
        <div className="flex items-center gap-3 flex-1" style={{ maxWidth: 640 }}>
          <button
            type="button"
            className="icon-btn lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
          <form className="search-input-wrapper relative flex-1" onSubmit={onSearch}>
            <Search className="search-input-icon" size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search products or order reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-base search-input w-full"
              aria-label="Global search"
            />
          </form>
        </div>

        <div className="flex items-center gap-1">
          <div className="relative" ref={notifyRef}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Notifications"
              onClick={() => setNotifyOpen((v) => !v)}
            >
              <Bell size={18} />
              <span className="dot-alert" />
            </button>
            {notifyOpen && (
              <div className="menu-panel" role="menu">
                <div className="px-3 py-2 text-sm font-semibold">Notifications</div>
                <p className="px-3 py-2 text-xs text-muted">
                  Inventory and fulfillment alerts appear on the dashboard from live store data.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <div className="w-px h-6" style={{ background: "var(--color-border)", margin: "0 6px" }} />

          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              className="profile-chip"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              <span className="avatar">SC</span>
              <span className="hidden sm:block font-medium text-sm text-primary">Staff</span>
              <ChevronDown size={14} className="hidden sm:block" />
            </button>
            {userMenuOpen && (
              <div className="menu-panel animate-slide-in" role="menu">
                <div className="px-3 py-2 border-b" style={{ borderColor: "var(--color-border)" }}>
                  <p className="font-medium text-sm">Staff User</p>
                  <p className="text-xs truncate text-muted">staff@commerce-console.com</p>
                </div>
                <button type="button" className="menu-item" role="menuitem">
                  <User size={16} /> Profile
                </button>
                <button type="button" className="menu-item" role="menuitem" onClick={toggleTheme}>
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </button>
                <button type="button" className="menu-item" role="menuitem" style={{ color: "var(--color-danger)" }}>
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
