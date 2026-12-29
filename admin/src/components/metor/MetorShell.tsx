import { Link, useRouterState } from "@tanstack/react-router";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import {
  Gauge,
  ShoppingCart,
  ShoppingBasket,
  SlidersHorizontal,
  CircleUserRound,
  Utensils,
  Flame,
  ChartNoAxesCombined,
  Bike,
  BadgePercent,
  SquareCheck,
  ReceiptText,
  ChevronDown,
  Menu,
  Search,
  Bell,
  X,
  Sun,
  Moon,
  Settings,
  DollarSign,
  TrendingUp,
  Users,
  Package,
  Store,
  Boxes,
  Folder,
  ChevronRight,
  ArrowLeft,
  LogOut,
  Globe,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { pages } from "@/lib/metor/pages";
import { api, AdminNotification } from "@/lib/api";
import { resolveBrandAssetUrl } from "@/lib/brandAsset";
import { NavbarNotificationBell } from "@/components/notifications/NavbarNotificationBell/NavbarNotificationBell";
import { SidebarNotificationBadge } from "@/components/notifications/SidebarNotificationBadge/SidebarNotificationBadge";
import { PageTransition } from "@/components/animations";
import {
  applySidebarTheme,
  applyDashboardTheme,
  applyLandmarkBg,
  applyFavicon,
  applyNavbarTheme,
  applyCardsTheme,
  applyGraphTheme,
  applyDashboardRadius,
  loadSavedTheme,
} from "@/lib/metor/theme";
import { AdminPosTerminalDropdown } from "@/components/Sidebar/AdminPosTerminalDropdown";
import { AdminKitchenDropdown } from "@/components/Sidebar/AdminKitchenDropdown";
import { AdminManagerTerminalDropdown } from "@/components/Sidebar/AdminManagerTerminalDropdown";
import "./MetorShell.css";

type Slug = (typeof pages)[number]["slug"];
type NavItem = {
  section?: string;
  title: string;
  icon: typeof Gauge;
  slug?: Slug | "";
  badge?: string;
  children?: Slug[];
  externalUrl?: string;
};

function getInitials(name?: string): string {
  if (!name) return "AD";
  const trimmed = name.trim();
  if (
    trimmed.toLowerCase().includes("admin") ||
    trimmed.toLowerCase() === "super admin" ||
    trimmed.toLowerCase() === "administrator"
  ) {
    return "AD";
  }
  const parts = trimmed.split(/\s+/);
  const first = parts[0] || "";
  const last = parts[parts.length - 1] || "";
  if (parts.length === 1 && first.length >= 2) {
    return first.slice(0, 2).toUpperCase();
  }
  const fChar = first.charAt(0) || "A";
  const lChar = last.charAt(0) || "D";
  return (fChar + lChar).toUpperCase();
}

const isVercelEnv =
  typeof window !== "undefined"
    ? window.location.hostname.endsWith(".vercel.app")
    : Boolean(typeof process !== "undefined" && process.env?.["VERCEL"]);

function resolveAdminTerminalUrl(envVal: string | undefined, vercelDefault: string, localDefault: string): string {
  const normalized =
    envVal && !/^https?:\/\//i.test(envVal.trim())
      ? `https://${envVal.trim().replace(/\/+$/, "")}`
      : (envVal || "").trim().replace(/\/+$/, "");
  if (isVercelEnv) {
    if (
      normalized &&
      !normalized.includes("localhost") &&
      !normalized.includes("127.0.0.1") &&
      normalized !== "https://restaurant-pos.vercel.app"
    ) {
      return normalized;
    }
    return vercelDefault;
  }
  return normalized || localDefault;
}

const POS_URL = resolveAdminTerminalUrl((import.meta as any).env?.VITE_POS_URL, "https://restaurant-pos-cashier.vercel.app", "http://localhost:3000");
const KITCHEN_URL = resolveAdminTerminalUrl(
  (import.meta as any).env?.VITE_KITCHEN_URL || (import.meta as any).env?.VITE_KDS_URL,
  "https://restaurant-kitchen-seven.vercel.app",
  "http://localhost:3001",
);
const MANAGER_URL = resolveAdminTerminalUrl(
  (import.meta as any).env?.VITE_MANAGER_TERMINAL_URL || (import.meta as any).env?.VITE_MANAGER_URL,
  "https://restaurant-manager-azure-beta.vercel.app",
  "http://localhost:3010",
);
const LOGIN_URL = resolveAdminTerminalUrl(
  (import.meta as any).env?.VITE_LOGIN_URL,
  "https://restaurant-login.vercel.app",
  "http://localhost:3005",
);

const navigation: NavItem[] = [
  // OVERVIEW SECTION
  { section: "OVERVIEW", title: "Dashboard", icon: Gauge, slug: "", badge: "Live" },
  { title: "POS Terminal", icon: Utensils, slug: "pos", externalUrl: POS_URL, badge: "Terminal ↗" },
  {
    title: "Kitchen Terminal",
    icon: Flame,
    slug: "kds",
    externalUrl: KITCHEN_URL,
    badge: "Kitchen ↗",
  },
  {
    title: "Manager Dashboard",
    icon: ShieldCheck,
    slug: "manager",
    externalUrl: MANAGER_URL,
    badge: "Manager ↗",
  },
  { title: "Orders", icon: ShoppingCart, slug: "orders" },

  // ANALYTICS SECTION
  { section: "ANALYTICS", title: "Total Revenue", icon: DollarSign, slug: "total-revenue" },
  { title: "P&L (Profit & Loss)", icon: TrendingUp, slug: "profit-loss" },

  // MANAGEMENT SECTION
  {
    section: "MANAGEMENT",
    title: "Product Management",
    icon: ShoppingBasket,
    slug: "product-listing",
  },
  { title: "Fleet & Delivery Audit", icon: Bike, slug: "delivery", badge: "Live Fleet" },
  { title: "Employee Management", icon: Users, slug: "riders" },
  { title: "Shift Reports", icon: Clock, slug: "shift-reports", badge: "Tracking" },
  { title: "Inventory Management", icon: Boxes, slug: "categories-listing" },
  { title: "Supplier Management", icon: Store, slug: "customers" },

  // BILLING & INVOICES SECTION
  {
    section: "BILLING",
    title: "Invoices",
    icon: ReceiptText,
    children: ["invoices", "invoice-details"],
  },

  // SYSTEM & USER SECTION
  {
    section: "SYSTEM",
    title: "Brand setting",
    icon: SlidersHorizontal,
    slug: "global-settings",
    badge: "Branding",
  },
  { title: "Setting", icon: Settings, slug: "settings", badge: "Theme & AI" },
  { title: "Notifications", icon: Bell, slug: "notifications" },
  { title: "Admin Profile", icon: CircleUserRound, slug: "pages-profile" },
  { title: "Offers & Promos", icon: BadgePercent, slug: "offers" },
  { title: "Todo Tasks", icon: SquareCheck, slug: "todo" },
];

export function MetorShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [expanded, setExpanded] = useState<string[]>([]);
  const [posDropdownOpen, setPosDropdownOpen] = useState(false);
  const [kitchenDropdownOpen, setKitchenDropdownOpen] = useState(false);
  const [managerDropdownOpen, setManagerDropdownOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [popup, setPopup] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [brandName, setBrandName] = useState("Multani POS");
  const [brandLogo, setBrandLogo] = useState("");

  // User Profile Dropdown & Logout Modal State
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Draggable Sidebar State
  const [sidebarWidth, setSidebarWidth] = useState<number>(250);
  const [isResizing, setIsResizing] = useState(false);
  const isResizingRef = useRef(false);

  useEffect(() => {
    try {
      const savedWidth = localStorage.getItem("website-sidebar-width");
      if (savedWidth) {
        const parsed = parseInt(savedWidth, 10);
        if (!isNaN(parsed) && parsed >= 68 && parsed <= 420) {
          setSidebarWidth(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleMouseDownResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    isResizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current) return;
      const newWidth = Math.max(68, Math.min(420, moveEvent.clientX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      isResizingRef.current = false;
      setIsResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);

      const finalWidth = Math.max(68, Math.min(420, upEvent.clientX));
      try {
        localStorage.setItem("website-sidebar-width", String(finalWidth));
      } catch {
        // ignore
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleDoubleClickReset = () => {
    setSidebarWidth(250);
    try {
      localStorage.setItem("website-sidebar-width", "250");
    } catch {
      // ignore
    }
    toast.info("Sidebar width reset to default (250px)");
  };

  const [adminProfile, setAdminProfile] = useState({
    fullName: "Admin Administrator",
    role: "Admin",
    email: "admin@admin.com",
    avatarUrl: "",
  });

  // Client-side hydration sync for localStorage stored brand and admin profile
  useEffect(() => {
    try {
      const savedBrand = localStorage.getItem("website-brand-name");
      if (savedBrand) setBrandName(savedBrand);

      const savedLogo = localStorage.getItem("website-brand-logo");
      if (savedLogo) {
        const sanitizedLogo = resolveBrandAssetUrl(savedLogo);
        if (sanitizedLogo) {
          if (sanitizedLogo !== savedLogo) {
            localStorage.setItem("website-brand-logo", sanitizedLogo);
          }
          setBrandLogo(sanitizedLogo);
          applyFavicon(sanitizedLogo);
        } else {
          localStorage.removeItem("website-brand-logo");
        }
      }

      const savedProfile = localStorage.getItem("website-admin-profile");
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.avatarUrl && parsed.avatarUrl.includes("images.unsplash.com")) {
          parsed.avatarUrl = "";
        }
        if (parsed.role === "Super Admin") parsed.role = "Admin";
        if (parsed.email === "admin@pos.com") parsed.email = "admin@admin.com";
        localStorage.setItem("website-admin-profile", JSON.stringify(parsed));
        setAdminProfile((prev) => ({ ...prev, ...parsed }));
      }

      const savedThemeMode = localStorage.getItem("website-theme-mode");
      const savedDark = localStorage.getItem("metor-dark-mode");
      if (savedDark === "true" || savedThemeMode === "Dark") {
        setDarkMode(true);
      } else if (savedDark === "false" || savedThemeMode === "Light") {
        setDarkMode(false);
      } else if (savedThemeMode === "System") {
        setDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // Real-time synchronization when switching routes
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("website-admin-profile");
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.avatarUrl && parsed.avatarUrl.includes("images.unsplash.com")) {
          parsed.avatarUrl = "";
          localStorage.setItem("website-admin-profile", JSON.stringify(parsed));
        }
        setAdminProfile((prev) => ({ ...prev, ...parsed }));
      }
    } catch (e) {
      // ignore
    }
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileDropdownOpen]);

  // Dynamic Path Breadcrumb Calculation (Windows PC Explorer Style: ← | 📁 Parent > 📁 Current)
  const rawSlug = pathname.replace(/^\//, "");
  const currentSlug =
    rawSlug === "admin/dashboard" || rawSlug === "admin" ? "" : rawSlug;

  // Check if current page belongs to a subnav group (e.g., Product Management -> Products)
  const parentSubgroupItem = navigation.find((item) => item.children?.includes(currentSlug as any));

  let parentName = "";
  if (parentSubgroupItem) {
    parentName = parentSubgroupItem.title;
  } else {
    let currentSec = "Overview";
    for (const item of navigation) {
      if (item.section) {
        currentSec = item.section;
      }
      if (item.slug === currentSlug || item.children?.includes(currentSlug as any)) {
        parentName = currentSec;
        break;
      }
    }
    if (!parentName) {
      if (currentSlug.startsWith("ui-")) parentName = "UI Components";
      else if (currentSlug.startsWith("auth-")) parentName = "Authentication";
      else if (currentSlug === "todo") parentName = "Tasks";
      else parentName = "Overview";
    }
  }

  const formattedParentSection =
    parentName.charAt(0).toUpperCase() + parentName.slice(1).toLowerCase();
  const matchedPage = pages.find((p) => p.slug === currentSlug);
  const currentPageTitle =
    matchedPage?.title || (currentSlug ? currentSlug.replace(/-/g, " ") : "Dashboard");

  // Dynamic Browser Tab Title without "Metor", matching Admin link structure
  useEffect(() => {
    document.title = currentSlug ? `${currentPageTitle} — Admin dashboard` : "Admin dashboard";
  }, [currentSlug, currentPageTitle]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    const handleBranding = (e: any) => {
      if (e.detail?.brandName) setBrandName(e.detail.brandName);
      if (e.detail?.logoUrl !== undefined) {
        const sanitizedLogo = resolveBrandAssetUrl(e.detail.logoUrl);
        setBrandLogo(sanitizedLogo);
        applyFavicon(sanitizedLogo);
      }
    };
    const handleDashboardColor = (e: any) => {
      if (e.detail?.color) {
        applyDashboardTheme(e.detail.color);
      }
    };
    const handleSidebarChange = (e: any) => {
      const theme =
        e.detail?.theme !== undefined
          ? e.detail.theme
          : (localStorage.getItem("website-sidebar-theme") ?? "Dark Sidebar");
      const color = e.detail?.color || localStorage.getItem("website-sidebar-color") || "#2563eb";
      applySidebarTheme(theme, color);
    };
    const handleLandmarkChange = (e: any) => {
      if (e.detail?.enabled !== undefined) {
        applyLandmarkBg(e.detail.enabled);
      }
    };
    const handleDark = (e: any) => {
      if (e.detail?.darkMode !== undefined) setDarkMode(e.detail.darkMode);
    };

    const handleNavbarChange = (e: any) => {
      applyNavbarTheme(e.detail?.bg, e.detail?.border, e.detail?.text);
    };
    const handleCardsChange = (e: any) => {
      applyCardsTheme(e.detail?.bg, e.detail?.border, e.detail?.fg);
    };
    const handleGraphChange = (e: any) => {
      applyGraphTheme(e.detail?.primary, e.detail?.secondary);
    };
    const handleRadiusChange = (e: any) => {
      if (e.detail?.radius) applyDashboardRadius(e.detail.radius);
    };

    window.addEventListener("website-branding-change", handleBranding);
    window.addEventListener("website-color-theme-change", handleDashboardColor);
    window.addEventListener("website-sidebar-theme-change", handleSidebarChange);
    window.addEventListener("website-navbar-theme-change", handleNavbarChange);
    window.addEventListener("website-cards-theme-change", handleCardsChange);
    window.addEventListener("website-graph-theme-change", handleGraphChange);
    window.addEventListener("website-radius-change", handleRadiusChange);
    window.addEventListener("website-landmark-bg-change", handleLandmarkChange);
    window.addEventListener("website-darkmode-change", handleDark);

    // Initial theme applications from localStorage
    loadSavedTheme();

    const handleProfileChange = (e: any) => {
      if (e.detail) {
        setAdminProfile((prev) => ({ ...prev, ...e.detail }));
      }
    };
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "website-admin-profile" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setAdminProfile((prev) => ({ ...prev, ...parsed }));
        } catch (err) { }
      }
      if (e.key === "website-brand-logo") {
        const newLogo = resolveBrandAssetUrl(e.newValue || "");
        setBrandLogo(newLogo);
        applyFavicon(newLogo);
      }
      if (e.key === "website-brand-name" && e.newValue) {
        setBrandName(e.newValue);
      }
    };

    window.addEventListener("website-admin-profile-change", handleProfileChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("website-branding-change", handleBranding);
      window.removeEventListener("website-color-theme-change", handleDashboardColor);
      window.removeEventListener("website-sidebar-theme-change", handleSidebarChange);
      window.removeEventListener("website-navbar-theme-change", handleNavbarChange);
      window.removeEventListener("website-cards-theme-change", handleCardsChange);
      window.removeEventListener("website-graph-theme-change", handleGraphChange);
      window.removeEventListener("website-radius-change", handleRadiusChange);
      window.removeEventListener("website-landmark-bg-change", handleLandmarkChange);
      window.removeEventListener("website-darkmode-change", handleDark);
      window.removeEventListener("website-admin-profile-change", handleProfileChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const activeParent = navigation.find((item) =>
      item.children?.some((s) => pathname === `/${s}`),
    );
    if (activeParent) {
      setExpanded((prev) =>
        prev.includes(activeParent.title) ? prev : [...prev, activeParent.title],
      );
    }
  }, [pathname]);

  const found = pages
    .filter((p) => p.title.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 12);

  const hasCustomPhoto =
    Boolean(adminProfile.avatarUrl) &&
    !adminProfile.avatarUrl.includes("images.unsplash.com");

  return (
    <>
      {/* Full Vertical Sidebar Column */}
      <aside
        className={`metor-sidebar ${mobile ? "mobile-open" : ""} ${sidebarWidth < 180 ? "compact" : ""} ${isResizing ? "resizing" : ""}`}
        style={{ width: mobile ? undefined : `${sidebarWidth}px` }}
      >
        <div className="metor-sidebar-brand">
          <Link to="/" className="metor-brand">
            {brandLogo ? (
              <img
                src={brandLogo}
                alt="Logo"
                className="w-6 h-6 rounded-full object-cover inline-block"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = "none";
                }}
              />
            ) : (
              <span>🇵🇰</span>
            )}
            {sidebarWidth >= 170 && <span>{brandName}</span>}
          </Link>

          <button
            type="button"
            className="sidebar-toggle-btn"
            aria-label="Toggle sidebar width"
            title={sidebarWidth <= 80 ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              if (window.innerWidth <= 760) {
                setMobile(!mobile);
              } else if (sidebarWidth <= 80) {
                const restored = parseInt(
                  localStorage.getItem("website-sidebar-width") || "250",
                  10,
                );
                setSidebarWidth(restored > 120 ? restored : 250);
              } else {
                setSidebarWidth(68);
              }
            }}
          >
            <Menu size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation" className="metor-sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =
              item.slug !== undefined
                ? pathname === `/${item.slug}` ||
                  (item.slug === "" &&
                    (pathname === "/admin/dashboard" || pathname === "/admin"))
                : item.children?.some((s) => pathname === `/${s}`);
            const open = expanded.includes(item.title);

            return (
              <div key={item.title}>
                {item.section && <div className="metor-nav-label">{item.section}</div>}
                {item.externalUrl ? (
                  (() => {
                    const isPosItem = item.slug === "pos" || item.title.includes("POS");
                    const isKitchenItem = item.slug === "kds" || item.title.includes("Kitchen");
                    const isManagerItem = item.slug === "manager" || item.title.includes("Manager");
                    const isAccordionItem = isPosItem || isKitchenItem || isManagerItem;
                    const isExpanded = isPosItem
                      ? posDropdownOpen
                      : isKitchenItem
                        ? kitchenDropdownOpen
                        : isManagerItem
                          ? managerDropdownOpen
                          : false;

                    const resolvedUrl =
                      item.title.includes("Manager")
                        ? api.getManagerTerminalLaunchUrl({
                          name: adminProfile.fullName,
                          email: adminProfile.email,
                          role: adminProfile.role,
                        })
                        : item.externalUrl;

                    return (
                      <div className="metor-nav-item-accordion-wrap">
                        <div
                          className={`metor-nav-item ${isExpanded ? "active" : ""}`}
                          style={{ cursor: "pointer" }}
                          onClick={(e) => {
                            if (isPosItem) {
                              setPosDropdownOpen((prev) => !prev);
                            } else if (isKitchenItem) {
                              setKitchenDropdownOpen((prev) => !prev);
                            } else if (isManagerItem) {
                              setManagerDropdownOpen((prev) => !prev);
                            } else {
                              setMobile(false);
                              window.open(resolvedUrl, "_blank", "noopener,noreferrer");
                            }
                          }}
                          title={
                            isPosItem
                              ? "Click to expand active POS cashier terminals"
                              : isKitchenItem
                                ? "Click to expand active Kitchen staff terminals"
                                : isManagerItem
                                  ? "Click to expand active Manager shift roster"
                                  : `Open ${item.title} in new window`
                          }
                          role={isAccordionItem ? "button" : undefined}
                          aria-expanded={isAccordionItem ? isExpanded : undefined}
                        >
                          <span className="nav-icon">
                            <Icon size={20} />
                          </span>
                          <span style={{ flex: isAccordionItem ? "0 0 auto" : 1 }}>
                            {item.title}
                          </span>

                          {/* Middle Dropdown Arrow between text and blue badge */}
                          {isAccordionItem && (
                            <span
                              className="nav-middle-chevron"
                              style={{
                                transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                              }}
                              title="Toggle active staff list"
                            >
                              <ChevronDown size={14} />
                            </span>
                          )}

                          {item.badge && (
                            <span
                              className="nav-badge"
                              onClick={(e) => {
                                if (isAccordionItem) {
                                  e.stopPropagation();
                                  setMobile(false);
                                  window.open(resolvedUrl, "_blank", "noopener,noreferrer");
                                }
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                background: "#2563eb",
                                color: "#ffffff",
                                flexShrink: 0,
                                cursor: "pointer",
                              }}
                              title={`Directly open ${item.title} in new tab`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {/* Scoped Cashier Dropdown */}
                        {isPosItem && posDropdownOpen && (
                          <AdminPosTerminalDropdown onSelect={() => setMobile(false)} />
                        )}

                        {/* Scoped Kitchen Dropdown */}
                        {isKitchenItem && kitchenDropdownOpen && (
                          <AdminKitchenDropdown onSelect={() => setMobile(false)} />
                        )}

                        {/* Scoped Manager Dropdown */}
                        {isManagerItem && managerDropdownOpen && (
                          <AdminManagerTerminalDropdown onSelect={() => setMobile(false)} />
                        )}
                      </div>
                    );
                  })()
                ) : item.slug !== undefined ? (
                  <Link
                    to={`/${item.slug}`}
                    className={`metor-nav-item ${active ? "active" : ""}`}
                    onClick={() => setMobile(false)}
                  >
                    <span className="nav-icon">
                      <Icon size={20} />
                    </span>
                    <span>{item.title}</span>
                    {item.slug === "notifications" ? (
                      <SidebarNotificationBadge />
                    ) : (
                      item.badge && <span className="nav-badge">{item.badge}</span>
                    )}
                  </Link>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      className={`metor-nav-item ${active ? "active" : ""}`}
                      onClick={() =>
                        setExpanded(
                          open
                            ? expanded.filter((x) => x !== item.title)
                            : [...expanded, item.title],
                        )
                      }
                      aria-expanded={open}
                    >
                      <span className="nav-icon">
                        <Icon size={20} />
                      </span>
                      <span>{item.title}</span>
                      <ChevronDown className="nav-caret" />
                    </Button>
                    {open && (
                      <div className="metor-subnav">
                        {item.children?.map((slug) => (
                          <Link
                            key={slug}
                            to={`/${slug}`}
                            className={pathname === `/${slug}` ? "active" : ""}
                            onClick={() => setMobile(false)}
                          >
                            {pages.find((p) => p.slug === slug)?.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </nav>

        {/* Admin Profile logged in card at bottom of sidebar */}
        <div className="metor-sidebar-footer">
          <div className="sidebar-admin-card">
            <Link
              to="/pages-profile"
              className="sidebar-admin-link"
              title={`${adminProfile.fullName || "Admin Administrator"} Profile`}
              onClick={() => setMobile(false)}
            >
              <div className="sidebar-admin-avatar">
                {hasCustomPhoto ? (
                  <img
                    src={adminProfile.avatarUrl}
                    alt={adminProfile.fullName || "Admin"}
                    className="sidebar-admin-avatar-img"
                  />
                ) : (
                  <span className="sidebar-admin-initials">
                    {getInitials(adminProfile.fullName || "Admin")}
                  </span>
                )}
                <span className="online-indicator" />
              </div>
              <div className="sidebar-admin-info">
                <strong title={adminProfile.fullName || "Admin Administrator"}>
                  {adminProfile.fullName || "Admin Administrator"}
                </strong>
                <small>{adminProfile.role || "Super Admin"}</small>
              </div>
            </Link>
          </div>
        </div>

        {/* Invisible Google DevTools style drag resize handle (no button, only cursor slide) */}
        <div
          className="sidebar-resize-handle"
          onMouseDown={handleMouseDownResize}
          onDoubleClick={handleDoubleClickReset}
          title="Slide border with cursor to resize sidebar width (Double-click to reset)"
        />
      </aside>

      {/* Topbar / Navbar Section beside Sidebar matching requested design */}
      <header
        className={`metor-topbar ${sidebarWidth <= 80 ? "compact" : ""} ${isResizing ? "resizing" : ""}`}
        style={{ left: mobile ? 0 : `${sidebarWidth}px` }}
      >
        <div className="metor-top-tools">
          {/* Mobile drawer toggle only on small screens; hidden on desktop where sidebar toggle is in the sidebar header */}
          <Button
            variant="ghost"
            size="icon"
            className="top-icon md:hidden"
            aria-label="Toggle navigation"
            onClick={() => {
              setMobile(!mobile);
            }}
          >
            <Menu size={20} />
          </Button>

          <div className="metor-global-search">
            <Search size={17} />
            <input
              aria-label="Search pages"
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <div className="metor-search-results">
                {found.length ? (
                  found.map((p) => (
                    <Link key={p.slug} to={`/${p.slug}`} onClick={() => setQuery("")}>
                      {p.title}
                    </Link>
                  ))
                ) : (
                  <div className="p-4">No pages found</div>
                )}
              </div>
            )}
          </div>

          <div className="flex-1" />

          {/* Live Real-Time Bell Notification Component */}
          <NavbarNotificationBell />

          {/* Settings Icon Button */}
          <Button
            variant="ghost"
            size="icon"
            className="top-icon"
            aria-label="Settings"
            title="Settings"
            asChild
          >
            <Link to="/settings">
              <Settings size={19} />
            </Link>
          </Button>

          {/* Light / Dark Mode Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="top-icon theme-toggle-btn"
            aria-label="Toggle light/dark theme"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? <Sun size={19} className="text-warning" /> : <Moon size={19} />}
          </Button>

          {/* Rightmost User Profile Trigger with Dropdown Menu */}
          <div className="profile-dropdown-wrapper" ref={profileDropdownRef}>
            <button
              type="button"
              className="topbar-user-profile focus:outline-none"
              onClick={() => setProfileDropdownOpen((prev) => !prev)}
              aria-expanded={profileDropdownOpen}
              aria-haspopup="true"
              title={`${adminProfile.fullName || "Admin"} - Account & Options`}
            >
              <div className="topbar-avatar-wrap" suppressHydrationWarning>
                {hasCustomPhoto ? (
                  <img
                    src={adminProfile.avatarUrl}
                    alt={adminProfile.fullName || "Admin"}
                    className="w-9 h-9 rounded-full object-cover border border-slate-700 shadow-sm"
                  />
                ) : (
                  <span className="metor-avatar w-9 h-9 font-extrabold text-white text-[13px] tracking-wide">
                    {getInitials(adminProfile.fullName || "Admin")}
                  </span>
                )}
                <span className="online-indicator-dot" />
              </div>
            </button>

            {/* Profile Dropdown Menu */}
            {profileDropdownOpen && (
              <div className="topbar-profile-dropdown" role="menu">
                <div className="profile-dropdown-header">
                  <div className="flex items-center gap-2.5">
                    <div className="topbar-avatar-wrap" suppressHydrationWarning>
                      {hasCustomPhoto ? (
                        <img
                          src={adminProfile.avatarUrl}
                          alt={adminProfile.fullName || "Admin"}
                          className="w-10 h-10 rounded-full object-cover border border-slate-700 shadow-sm"
                        />
                      ) : (
                        <span className="metor-avatar w-10 h-10 font-extrabold text-white text-sm">
                          {getInitials(adminProfile.fullName || "Admin")}
                        </span>
                      )}
                      <span className="online-indicator-dot" />
                    </div>
                    <div className="overflow-hidden text-left" suppressHydrationWarning>
                      <div className="font-bold text-sm text-foreground truncate">
                        {adminProfile.fullName || "Admin Administrator"}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {adminProfile.role || "Super Admin"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="profile-dropdown-divider" />

                <div className="profile-dropdown-items">
                  <Link
                    to="/pages-profile"
                    className="profile-dropdown-item"
                    onClick={() => setProfileDropdownOpen(false)}
                    role="menuitem"
                  >
                    <CircleUserRound size={17} className="dropdown-item-icon text-blue-500" />
                    <span>Profile</span>
                  </Link>

                  <button
                    type="button"
                    className="profile-dropdown-item logout-item"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    role="menuitem"
                  >
                    <LogOut size={17} className="dropdown-item-icon text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Windows PC-Style Path Sub-Navbar Section (matching requested image: ← | 📁 Parent > 📁 Current) */}
      <div
        className={`metor-path-bar ${sidebarWidth <= 80 ? "compact" : ""} ${isResizing ? "resizing" : ""}`}
        style={{ left: mobile ? 0 : `${sidebarWidth}px` }}
      >
        <button
          className="path-back-btn"
          onClick={() => window.history.back()}
          title="Go Back"
          aria-label="Go Back"
        >
          <ArrowLeft size={16} />
        </button>

        <span className="path-divider" />

        <div className="path-segment">
          <Folder size={16} className="path-folder-icon" fill="currentColor" fillOpacity={0.25} />
          <span>{formattedParentSection}</span>
        </div>

        <ChevronRight size={14} className="path-chevron" />

        <div className="path-segment active">
          <Folder
            size={16}
            className="path-folder-icon active"
            fill="currentColor"
            fillOpacity={0.4}
          />
          <strong>{currentPageTitle}</strong>
        </div>
      </div>

      {mobile && <div className="metor-overlay md:hidden" onClick={() => setMobile(false)} />}

      {/* Notifications / User Profile Popups */}
      {popup && (
        <div className="metor-popup">
          <Button
            size="icon"
            variant="ghost"
            className="float-right"
            aria-label="Close menu"
            onClick={() => setPopup("")}
          >
            <X />
          </Button>
            <>
              <h3>{adminProfile.fullName || "Admin Administrator"}</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Logged in as {adminProfile.role || "Super Admin"}
              </p>
              {(["orders", "product-listing", "customers", "invoices"] as const).map((slug) => (
                <Link key={slug} to={`/${slug}`} onClick={() => setPopup("")}>
                  {pages.find((p) => p.slug === slug)?.title}
                </Link>
              ))}
            </>
        </div>
      )}

      {/* Main Content Workspace (Background Landmark Blur active on all pages except POS terminal, KDS terminal and Todo Tasks) */}
      <main
        className={`metor-workspace ${sidebarWidth <= 80 ? "compact" : ""} ${pathname === "/pos" || pathname === "/kds" || pathname === "/kitchen" || pathname === "/todo" || pathname.startsWith("/todo") ? "no-bg-landmark" : "has-bg-landmark"} ${isResizing ? "resizing" : ""}`}
        style={{ marginLeft: mobile ? 0 : `${sidebarWidth}px` }}
      >
        <div className="metor-content">
          <PageTransition key={pathname}>{children}</PageTransition>
          <footer className="metor-footer">
            <span>© POS System. All rights reserved.</span>
            <span>Designed for Restaurant Administration</span>
          </footer>
        </div>
      </main>

      {/* Logout Confirmation Popup Modal */}
      {logoutModalOpen && (
        <div className="metor-modal-overlay" onClick={() => setLogoutModalOpen(false)}>
          <div
            className="metor-logout-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
          >
            <button
              className="modal-close-x-btn"
              onClick={() => setLogoutModalOpen(false)}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="logout-modal-content">
              <div className="logout-modal-icon-badge">
                <LogOut size={26} />
              </div>

              <h3 id="logout-title" className="logout-modal-title">
                Sign Out of Admin Account?
              </h3>

              <p className="logout-modal-desc">
                Are you sure you want to log out as <strong>{adminProfile.fullName || "Admin"}</strong> (
                <code>{adminProfile.email || "admin@admin.com"}</code>)? Any active orders, register entries, or form updates
                will be safely saved to your session.
              </p>

              <div className="logout-modal-actions">
                <Button
                  type="button"
                  variant="outline"
                  className="logout-cancel-btn"
                  onClick={() => setLogoutModalOpen(false)}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  className="logout-quit-btn"
                  onClick={() => {
                    setLogoutModalOpen(false);
                    try {
                      localStorage.removeItem("auth_token");
                      localStorage.removeItem("token");
                      localStorage.removeItem("website-admin-profile");
                      document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
                      document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
                    } catch { }

                    toast.success(
                      "Successfully quit admin session. Redirecting to login portal...",
                    );
                    setTimeout(() => {
                      window.location.href = LOGIN_URL;
                    }, 500);
                  }}
                >
                  <LogOut size={15} className="mr-1.5" />
                  Quit
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
