import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";

function Shell() {
  const { mobileOpen, setMobileOpen } = useLayout();

  return (
    <div className="app-shell">
      <Sidebar />
      {mobileOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <Header />
      <main className="app-main" role="main">
        <div className="max-w-content mx-auto w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export function MainLayout() {
  return (
    <LayoutProvider>
      <Shell />
    </LayoutProvider>
  );
}
