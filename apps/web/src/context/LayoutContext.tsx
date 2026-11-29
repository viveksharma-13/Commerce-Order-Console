import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Theme = "dark" | "light";

interface LayoutContextValue {
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

function applySidebarWidth(collapsed: boolean) {
  const width = collapsed
    ? getComputedStyle(document.documentElement).getPropertyValue("--sidebar-collapsed-width").trim() || "76px"
    : getComputedStyle(document.documentElement).getPropertyValue("--sidebar-width").trim() || "240px";
  document.documentElement.style.setProperty("--sidebar-current-width", width);
}

export function LayoutProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsedState] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "dark";
    const stored = window.localStorage.getItem("coc-theme");
    return stored === "light" ? "light" : "dark";
  });

  const setCollapsed = useCallback((value: boolean) => {
    setCollapsedState(value);
    applySidebarWidth(value);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsedState((prev) => {
      const next = !prev;
      applySidebarWidth(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  useEffect(() => {
    applySidebarWidth(collapsed);
  }, [collapsed]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("coc-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const value = useMemo(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      theme,
      toggleTheme,
    }),
    [collapsed, setCollapsed, toggleCollapsed, mobileOpen, theme, toggleTheme]
  );

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout() {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error("useLayout must be used within LayoutProvider");
  return ctx;
}
