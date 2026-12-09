import React, { useState, useMemo, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Boxes,
  Receipt,
  Users,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Check,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Utensils,
  Store,
  Sparkles,
  Search,
  X,
  Volume2,
  VolumeX,
  Sliders,
  RotateCcw,
  RefreshCw,
  Truck,
  Flame,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { api, AdminNotification, ApiInventory } from "@/lib/api";
import "./NotificationsPage.css";

export type NotificationDomain =
  "inventory" | "product" | "employee" | "supplier" | "pos" | "system";
export type NotificationAlertDirection = "low" | "high" | "neutral"; // 'low' = less/depleted, 'high' = more/surge
export type NotificationPriority = "urgent" | "high" | "normal";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  rawDate: string;
  category: NotificationDomain;
  direction: NotificationAlertDirection; // 'low' (less) or 'high' (more) or 'neutral'
  priority: NotificationPriority;
  metricLabel?: string; // e.g. "14 kg / 25 kg (-44%)" or "+180% Surge" or "9.4 hrs on duty"
  read: boolean;
  link?: string;
  linkLabel?: string;
  actionType?: "restock" | "product" | "staff" | "supplier" | "pos";
}

export interface NotificationSettings {
  lowStockThresholdPercent: number; // e.g. 20 (%)
  overstockThresholdPercent: number; // e.g. 150 (%)
  highDemandSurgeVelocity: number; // e.g. 25 (orders/hr)
  employeeOvertimeHours: number; // e.g. 8.5 (hours)
  enableAudioChime: boolean;
  autoDraftSupplierPO: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  lowStockThresholdPercent: 25,
  overstockThresholdPercent: 150,
  highDemandSurgeVelocity: 25,
  employeeOvertimeHours: 8.5,
  enableAudioChime: true,
  autoDraftSupplierPO: true,
};

const initialNotifications: NotificationItem[] = [];

// Acoustic POS Chime via Web Audio API
function playPosChime(isUrgent = false) {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isUrgent ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(isUrgent ? 880 : 587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isUrgent ? 440 : 880, ctx.currentTime + 0.22);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // ignore
  }
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [directionFilter, setDirectionFilter] = useState<
    "all" | "low" | "high" | "urgent" | "unread"
  >("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [isLiveSyncing, setIsLiveSyncing] = useState(false);

  // Load Settings from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pos-notification-settings");
      if (saved) {
        setSettings(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  // Fetch real database alerts on mount & periodically refresh
  useEffect(() => {
    fetchRealDatabaseAlerts();
    const interval = setInterval(fetchRealDatabaseAlerts, 20000);
    return () => clearInterval(interval);
  }, []);

  const fetchRealDatabaseAlerts = async () => {
    setIsLiveSyncing(true);
    try {
      // 1. Get backend notifications
      const notifRes = await api
        .getAdminNotifications()
        .catch(() => ({ unread_count: 0, alerts: [] }));
      // 2. Get live inventory
      const invRes = await api.getInventory().catch(() => [] as ApiInventory[]);

      const dbAlerts: NotificationItem[] = [];

      // Process real backend alerts
      if (notifRes.alerts && notifRes.alerts.length > 0) {
        notifRes.alerts.forEach((alert: AdminNotification) => {
          dbAlerts.push({
            id: `db-alert-${alert.id}`,
            title: alert.title || `Low Stock: ${alert.product_name}`,
            message: alert.message || `${alert.product_name} is below par reorder level.`,
            time: "Live",
            rawDate: alert.created_at || new Date().toISOString(),
            category: "inventory",
            direction: "low",
            priority: alert.urgency === "critical" ? "urgent" : "high",
            metricLabel: `${alert.quantity_in_stock} in stock / ${alert.reorder_level} Reorder Level`,
            read: false,
            link: "/categories-listing",
            linkLabel: "Restock in Inventory",
            actionType: "restock",
          });
        });
      }

      // Check real inventory table for items below reorder level
      invRes.forEach((inv) => {
        const stock = Number(inv.quantity_in_stock) || 0;
        const par = Number(inv.reorder_level) || 0;
        const productName = inv.product?.name || `Item #${inv.product_id}`;

        if (stock <= par && !dbAlerts.some((a) => a.title.includes(productName))) {
          dbAlerts.push({
            id: `low-inv-${inv.id}`,
            title: `Low Stock: ${productName}`,
            message: `Current stock (${stock} units) is at or below par level (${par} units). Restock required.`,
            time: "Live Inventory",
            rawDate: inv.updated_at || new Date().toISOString(),
            category: "inventory",
            direction: "low",
            priority: stock <= 2 ? "urgent" : "high",
            metricLabel: `${stock} Units Remaining`,
            read: false,
            link: "/categories-listing",
            linkLabel: "Restock in Inventory",
            actionType: "restock",
          });
        }
      });

      if (dbAlerts.length > 0) {
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const newUnique = dbAlerts.filter((a) => !existingIds.has(a.id));
          return [...newUnique, ...prev];
        });
      }
    } catch (err) {
      console.error("Failed to sync live DB alerts:", err);
    } finally {
      setIsLiveSyncing(false);
    }
  };

  // Counts & KPIs
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const lowCount = useMemo(
    () => notifications.filter((n) => n.direction === "low").length,
    [notifications],
  );
  const highCount = useMemo(
    () => notifications.filter((n) => n.direction === "high").length,
    [notifications],
  );
  const urgentCount = useMemo(
    () => notifications.filter((n) => n.priority === "urgent").length,
    [notifications],
  );

  const domainCounts = useMemo(
    () => ({
      all: notifications.length,
      inventory: notifications.filter((n) => n.category === "inventory").length,
      product: notifications.filter((n) => n.category === "product").length,
      employee: notifications.filter((n) => n.category === "employee").length,
      supplier: notifications.filter((n) => n.category === "supplier").length,
      pos: notifications.filter((n) => n.category === "pos").length,
      system: notifications.filter((n) => n.category === "system").length,
    }),
    [notifications],
  );

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      // Domain category filter
      const matchesCategory = selectedCategory === "all" || n.category === selectedCategory;

      // Sub-filter direction / type
      let matchesDirection = true;
      if (directionFilter === "low") matchesDirection = n.direction === "low";
      else if (directionFilter === "high") matchesDirection = n.direction === "high";
      else if (directionFilter === "urgent") matchesDirection = n.priority === "urgent";
      else if (directionFilter === "unread") matchesDirection = !n.read;

      // Search query
      const matchesSearch =
        n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        n.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (n.metricLabel && n.metricLabel.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesCategory && matchesDirection && matchesSearch;
    });
  }, [notifications, selectedCategory, directionFilter, searchTerm]);

  // Sync unreadCount with navbar whenever notifications state changes
  useEffect(() => {
    const unread = notifications.filter((n) => !n.read).length;
    window.dispatchEvent(new CustomEvent("notifications-sync", { detail: { unreadCount: unread } }));
  }, [notifications]);

  // Mark all as read
  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    try {
      const allIds = notifications.map((n) => n.id);
      const readList: string[] = JSON.parse(localStorage.getItem("read_notifications") || "[]");
      const dismissed: string[] = JSON.parse(localStorage.getItem("dismissed_notifications") || "[]");

      allIds.forEach((id) => {
        const clean = id.replace(/^(db-alert-|low-inv-|stock-|alert-)/, "");
        [id, clean, `stock-${clean}`, `db-alert-${clean}`, `low-inv-${clean}`, `alert-${clean}`].forEach((k) => {
          if (!readList.includes(k)) readList.push(k);
          if (!dismissed.includes(k)) dismissed.push(k);
        });
      });

      localStorage.setItem("read_notifications", JSON.stringify(readList));
      localStorage.setItem("dismissed_notifications", JSON.stringify(dismissed));

      // Broadcast to MetorShell navbar badge immediately drops to 0
      window.dispatchEvent(new CustomEvent("notifications-sync", { detail: { unreadCount: 0 } }));
    } catch {
      // Ignore
    }

    try {
      await api.markAllNotificationsRead();
    } catch {
      // Ignore
    }

    toast.success("All operational notifications marked as read");
  };

  // Open clear confirmation modal
  const handleClearAll = () => {
    setIsClearModalOpen(true);
  };

  // Confirm and delete all notifications (executed from popup modal)
  const handleConfirmClearAll = () => {
    const allIds = notifications.map((n) => n.id);
    try {
      const dismissed: string[] = JSON.parse(localStorage.getItem("dismissed_notifications") || "[]");
      const readList: string[] = JSON.parse(localStorage.getItem("read_notifications") || "[]");
      allIds.forEach((id) => {
        const clean = id.replace(/^(db-alert-|low-inv-|stock-|alert-)/, "");
        [id, clean, `stock-${clean}`, `db-alert-${clean}`, `low-inv-${clean}`, `alert-${clean}`].forEach((k) => {
          if (!dismissed.includes(k)) dismissed.push(k);
          if (!readList.includes(k)) readList.push(k);
        });
      });
      localStorage.setItem("dismissed_notifications", JSON.stringify(dismissed));
      localStorage.setItem("read_notifications", JSON.stringify(readList));
      window.dispatchEvent(new CustomEvent("notifications-sync", { detail: { unreadCount: 0 } }));
    } catch {}

    setNotifications([]);
    setIsClearModalOpen(false);
    try {
      api.markAllNotificationsRead();
    } catch {}

    toast.success("All operational notifications deleted successfully");
  };

  // Toggle single notification read status
  const handleToggleRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    const newRead = target ? !target.read : true;

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: newRead } : n)));

    try {
      const clean = id.replace(/^(db-alert-|low-inv-|stock-|alert-)/, "");
      const readList: string[] = JSON.parse(localStorage.getItem("read_notifications") || "[]");
      const dismissed: string[] = JSON.parse(localStorage.getItem("dismissed_notifications") || "[]");
      const keys = [id, clean, `stock-${clean}`, `db-alert-${clean}`, `low-inv-${clean}`, `alert-${clean}`];

      let updatedRead = [...readList];
      let updatedDismissed = [...dismissed];

      if (newRead) {
        keys.forEach((k) => {
          if (!updatedRead.includes(k)) updatedRead.push(k);
          if (!updatedDismissed.includes(k)) updatedDismissed.push(k);
        });
      } else {
        updatedRead = updatedRead.filter((k) => !keys.includes(k));
        updatedDismissed = updatedDismissed.filter((k) => !keys.includes(k));
      }

      localStorage.setItem("read_notifications", JSON.stringify(updatedRead));
      localStorage.setItem("dismissed_notifications", JSON.stringify(updatedDismissed));

      const newUnreadCount = notifications.filter((n) => (n.id === id ? !newRead : !n.read)).length;
      window.dispatchEvent(new CustomEvent("notifications-sync", { detail: { unreadCount: newUnreadCount } }));
    } catch {}

    const rawId = id.replace(/^(db-alert-|low-inv-|stock-|alert-)/, "");
    if (rawId && !isNaN(Number(rawId))) {
      api.markNotificationRead(rawId).catch(() => {});
    }
  };

  // Dismiss single notification
  const handleDismiss = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      const clean = id.replace(/^(db-alert-|low-inv-|stock-|alert-)/, "");
      const dismissed: string[] = JSON.parse(localStorage.getItem("dismissed_notifications") || "[]");
      const readList: string[] = JSON.parse(localStorage.getItem("read_notifications") || "[]");
      const keys = [id, clean, `stock-${clean}`, `db-alert-${clean}`, `low-inv-${clean}`, `alert-${clean}`];

      keys.forEach((k) => {
        if (!dismissed.includes(k)) dismissed.push(k);
        if (!readList.includes(k)) readList.push(k);
      });

      localStorage.setItem("dismissed_notifications", JSON.stringify(dismissed));
      localStorage.setItem("read_notifications", JSON.stringify(readList));

      const newUnreadCount = notifications.filter((n) => n.id !== id && !n.read).length;
      window.dispatchEvent(new CustomEvent("notifications-sync", { detail: { unreadCount: newUnreadCount } }));
    } catch {}
    toast.success("Notification dismissed");
  };

  // Simulate Live POS Alert Event (Rush surge or low stock)
  const handleSimulateAlert = () => {
    const simulationPool: NotificationItem[] = [
      {
        id: `sim-rush-${Date.now()}`,
        title: "🔥 Live Kitchen Surge — Dinner Orders Spiking",
        message:
          "Station 2 Grill received 14 chicken tikka & burger orders in the past 6 minutes (+190% rush).",
        time: "Just now",
        rawDate: new Date().toISOString(),
        category: "product",
        direction: "high",
        priority: "urgent",
        metricLabel: "+190% Rush Velocity (14 tickets/6m)",
        read: false,
        link: "/orders",
        linkLabel: "View Kitchen Queue",
        actionType: "pos",
      },
      {
        id: `sim-low-${Date.now()}`,
        title: "🔻 Low Stock Trigger — Fresh Mozzarella Dipped Below Par",
        message:
          "Pizza line consumed 18 kg during evening peak. Current stock at 4.2 kg (Par threshold: 15 kg).",
        time: "Just now",
        rawDate: new Date().toISOString(),
        category: "inventory",
        direction: "low",
        priority: "urgent",
        metricLabel: "4.2 kg / 15 kg (-72% Deficit)",
        read: false,
        link: "/categories-listing",
        linkLabel: "Quick Restock",
        actionType: "restock",
      },
      {
        id: `sim-staff-${Date.now()}`,
        title: "👥 Delivery Rider Bottleneck — 5 Takeaways Waiting",
        message: "Takeaway counter packed with 5 unassigned hot meals. Downtown riders requested.",
        time: "Just now",
        rawDate: new Date().toISOString(),
        category: "employee",
        direction: "low",
        priority: "high",
        metricLabel: "5 Orders Waiting Dispatch",
        read: false,
        link: "/riders",
        linkLabel: "Assign Delivery Staff",
        actionType: "staff",
      },
    ];

    const pick = simulationPool[Math.floor(Math.random() * simulationPool.length)]!;
    setNotifications((prev) => [pick, ...prev]);

    if (!isSoundMuted && settings.enableAudioChime) {
      playPosChime(pick.priority === "urgent");
    }

    toast.success(`✨ New POS Alert Triggered: ${pick.title}`, {
      description: pick.message,
    });
  };

  // Save Settings Modal
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("pos-notification-settings", JSON.stringify(settings));
    setIsSettingsOpen(false);
    toast.success("Alert threshold rules saved successfully!", {
      description:
        "System will notify when stock, demand surges, or employee overtime cross these thresholds.",
    });
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem("pos-notification-settings", JSON.stringify(DEFAULT_SETTINGS));
    toast.info("Settings reset to default thresholds");
  };

  // Get icon for domain
  const getCategoryIcon = (category: NotificationDomain, priority: NotificationPriority) => {
    if (priority === "urgent") {
      return (
        <div className="notif-icon-wrap urgent" title="Urgent Action Required">
          <AlertTriangle size={18} />
        </div>
      );
    }
    switch (category) {
      case "inventory":
        return (
          <div className="notif-icon-wrap inventory" title="Inventory Alert">
            <Boxes size={18} />
          </div>
        );
      case "product":
        return (
          <div className="notif-icon-wrap product" title="Product & Menu Alert">
            <ShoppingBag size={18} />
          </div>
        );
      case "employee":
        return (
          <div className="notif-icon-wrap employee" title="Employee & Shift Alert">
            <Users size={18} />
          </div>
        );
      case "supplier":
        return (
          <div className="notif-icon-wrap supplier" title="Supplier & PO Alert">
            <Truck size={18} />
          </div>
        );
      case "pos":
        return (
          <div className="notif-icon-wrap pos" title="POS Register Alert">
            <Receipt size={18} />
          </div>
        );
      case "system":
      default:
        return (
          <div className="notif-icon-wrap system" title="System Alert">
            <ShieldAlert size={18} />
          </div>
        );
    }
  };

  return (
    <div className="notifications-center-container">
      {/* ==================== 1. TOP STATS OVERVIEW CARDS ==================== */}
      <div className="notif-stats-grid">
        <div
          className={`notif-stat-card ${directionFilter === "all" && selectedCategory === "all" ? "active-stat" : ""}`}
          onClick={() => {
            setSelectedCategory("all");
            setDirectionFilter("all");
          }}
        >
          <div className="notif-stat-icon-box stat-blue">
            <Bell size={22} />
          </div>
          <div className="notif-stat-info">
            <span className="notif-stat-label">Total Notifications</span>
            <div className="notif-stat-val">{notifications.length}</div>
          </div>
        </div>

        <div
          className={`notif-stat-card ${directionFilter === "low" ? "active-stat" : ""}`}
          onClick={() => setDirectionFilter(directionFilter === "low" ? "all" : "low")}
          title="Filter by low inventory, 86'd products, understaffed shifts, delayed shipments"
        >
          <div className="notif-stat-icon-box stat-rose">
            <TrendingDown size={22} />
          </div>
          <div className="notif-stat-info">
            <span className="notif-stat-label">🔻 Low / Less Alerts</span>
            <div className="notif-stat-val">
              {lowCount}
              {lowCount > 0 && <span className="live-pulse-dot" />}
            </div>
          </div>
        </div>

        <div
          className={`notif-stat-card ${directionFilter === "high" ? "active-stat" : ""}`}
          onClick={() => setDirectionFilter(directionFilter === "high" ? "all" : "high")}
          title="Filter by high demand surges, overstocked items, employee overtime, bulk deliveries"
        >
          <div className="notif-stat-icon-box stat-emerald">
            <TrendingUp size={22} />
          </div>
          <div className="notif-stat-info">
            <span className="notif-stat-label">🔺 High / More Alerts</span>
            <div className="notif-stat-val">{highCount}</div>
          </div>
        </div>

        <div
          className={`notif-stat-card ${selectedCategory === "employee" ? "active-stat" : ""}`}
          onClick={() => setSelectedCategory(selectedCategory === "employee" ? "all" : "employee")}
        >
          <div className="notif-stat-icon-box stat-cyan">
            <Users size={22} />
          </div>
          <div className="notif-stat-info">
            <span className="notif-stat-label">👥 Staff & Shifts</span>
            <div className="notif-stat-val">{domainCounts.employee}</div>
          </div>
        </div>

        <div
          className={`notif-stat-card ${selectedCategory === "supplier" ? "active-stat" : ""}`}
          onClick={() => setSelectedCategory(selectedCategory === "supplier" ? "all" : "supplier")}
        >
          <div className="notif-stat-icon-box stat-purple">
            <Truck size={22} />
          </div>
          <div className="notif-stat-info">
            <span className="notif-stat-label">🚚 Supplier Logistics</span>
            <div className="notif-stat-val">{domainCounts.supplier}</div>
          </div>
        </div>
      </div>

      {/* ==================== 2. TOOLBAR & MULTI-FILTER BAR ==================== */}
      <div className="notif-toolbar-card">
        {/* Domain Category Filter Tabs */}
        <div className="notif-tabs-wrap">
          <button
            className={`notif-tab ${selectedCategory === "all" ? "active" : ""}`}
            onClick={() => setSelectedCategory("all")}
          >
            All Categories ({domainCounts.all})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "inventory" ? "active" : ""}`}
            onClick={() => setSelectedCategory("inventory")}
          >
            <Boxes size={14} />
            Inventory ({domainCounts.inventory})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "product" ? "active" : ""}`}
            onClick={() => setSelectedCategory("product")}
          >
            <ShoppingBag size={14} />
            Products ({domainCounts.product})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "employee" ? "active" : ""}`}
            onClick={() => setSelectedCategory("employee")}
          >
            <Users size={14} />
            Employees ({domainCounts.employee})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "supplier" ? "active" : ""}`}
            onClick={() => setSelectedCategory("supplier")}
          >
            <Truck size={14} />
            Suppliers ({domainCounts.supplier})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "pos" ? "active" : ""}`}
            onClick={() => setSelectedCategory("pos")}
          >
            <Receipt size={14} />
            POS & Orders ({domainCounts.pos})
          </button>
          <button
            className={`notif-tab ${selectedCategory === "system" ? "active" : ""}`}
            onClick={() => setSelectedCategory("system")}
          >
            <ShieldAlert size={14} />
            System ({domainCounts.system})
          </button>
        </div>

        {/* Low vs High / Less vs More Type Filter Bar */}
        <div className="notif-subfilter-bar">
          <span className="text-xs font-bold text-muted-foreground mr-1">Alert Type:</span>
          <button
            className={`subfilter-pill ${directionFilter === "all" ? "active" : ""}`}
            onClick={() => setDirectionFilter("all")}
          >
            All Types
          </button>
          <button
            className={`subfilter-pill pill-low ${directionFilter === "low" ? "active" : ""}`}
            onClick={() => setDirectionFilter(directionFilter === "low" ? "all" : "low")}
          >
            🔻 Low / Depleted (Less) ({lowCount})
          </button>
          <button
            className={`subfilter-pill pill-high ${directionFilter === "high" ? "active" : ""}`}
            onClick={() => setDirectionFilter(directionFilter === "high" ? "all" : "high")}
          >
            🔺 High / Surge (More) ({highCount})
          </button>
          <button
            className={`subfilter-pill pill-urgent ${directionFilter === "urgent" ? "active" : ""}`}
            onClick={() => setDirectionFilter(directionFilter === "urgent" ? "all" : "urgent")}
          >
            <AlertCircle size={13} />
            Critical Urgent ({urgentCount})
          </button>
          <button
            className={`subfilter-pill ${directionFilter === "unread" ? "active" : ""}`}
            onClick={() => setDirectionFilter(directionFilter === "unread" ? "all" : "unread")}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Search, Settings & Action Buttons */}
        <div className="notif-actions-wrap">
          <div className="notif-search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search by ingredient, product, employee, or metric..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm("")}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="notif-btn-group">
            {/* Audio Toggle Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !isSoundMuted;
                setIsSoundMuted(next);
                if (!next) playPosChime(false);
                toast.info(next ? "POS Audio alerts muted" : "POS Audio chime active");
              }}
              className="notif-action-btn"
              title={isSoundMuted ? "Unmute Audio Alert" : "Mute Audio Alert"}
            >
              {isSoundMuted ? (
                <VolumeX size={15} className="text-muted-foreground" />
              ) : (
                <Volume2 size={15} className="text-emerald-500" />
              )}
              <span className="hidden sm:inline">{isSoundMuted ? "Muted" : "Sound On"}</span>
            </Button>

            {/* Live DB Sync */}
            <Button
              variant="outline"
              size="sm"
              onClick={fetchRealDatabaseAlerts}
              disabled={isLiveSyncing}
              className="notif-action-btn"
              title="Sync with live database inventory and employees"
            >
              <RefreshCw size={14} className={isLiveSyncing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{isLiveSyncing ? "Syncing..." : "Live Sync"}</span>
            </Button>

            {/* Simulate Live Alert Event */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleSimulateAlert}
              className="notif-action-btn text-amber-600 border-amber-300 dark:border-amber-800"
              title="Simulate a real-time rush order or low stock alert"
            >
              <Sparkles size={14} />
              <span className="hidden sm:inline">Simulate Alert</span>
            </Button>

            {/* Notification Alert Rules & Settings Modal Trigger */}
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsSettingsOpen(true)}
              className="notif-action-btn bg-blue-600 hover:bg-blue-700 text-white"
              title="Configure Low Stock, High Demand, and Overtime thresholds"
            >
              <Sliders size={14} />
              <span>Alert Settings</span>
            </Button>

            {/* Mark All Read */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="notif-action-btn"
            >
              <CheckCircle2 size={14} />
              <span className="hidden sm:inline">Mark Read</span>
            </Button>

            {/* Clear All */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              disabled={notifications.length === 0}
              className="notif-action-btn text-destructive"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ==================== 3. NOTIFICATION ITEMS LIST ==================== */}
      <div className="notif-list-card">
        {filteredNotifications.length > 0 ? (
          <div className="notif-items-list">
            {filteredNotifications.map((item) => (
              <div key={item.id} className={`notif-item-row ${!item.read ? "unread" : "read"}`}>
                {/* Category & Urgency Icon */}
                {getCategoryIcon(item.category, item.priority)}

                {/* Content Block */}
                <div className="notif-content-block">
                  <div className="notif-row-header">
                    <div className="notif-title-wrap">
                      <strong className="notif-item-title">{item.title}</strong>

                      {/* Direction Tag: Low (Less) vs High (More) */}
                      {item.direction === "low" && (
                        <span className="notif-direction-chip low">
                          <TrendingDown size={12} />
                          Low / Less
                        </span>
                      )}
                      {item.direction === "high" && (
                        <span className="notif-direction-chip high">
                          <TrendingUp size={12} />
                          High / Surge
                        </span>
                      )}
                      {item.direction === "neutral" && (
                        <span className="notif-direction-chip neutral">Standard Ops</span>
                      )}

                      {!item.read && <span className="notif-unread-badge">New</span>}
                      {item.priority === "urgent" && (
                        <span className="notif-priority-badge urgent">Urgent Action</span>
                      )}
                    </div>

                    <span className="notif-time-tag">
                      <Clock size={11} className="inline mr-1" />
                      {item.time}
                    </span>
                  </div>

                  {/* Notification Detailed Operational Message */}
                  <p className="notif-item-desc">{item.message}</p>

                  {/* Metric Gauge Badge (Real quantifiable POS details) */}
                  {item.metricLabel && (
                    <div className="notif-metric-badge">
                      <Flame
                        size={12}
                        className={item.direction === "low" ? "text-rose-500" : "text-emerald-500"}
                      />
                      <span>{item.metricLabel}</span>
                    </div>
                  )}

                  {/* Footer with Category Chip & Direct Action Buttons */}
                  <div className="notif-row-footer">
                    <span className={`notif-category-chip ${item.category}`}>
                      {item.category.toUpperCase()}
                    </span>

                    <div className="notif-item-actions">
                      {item.link && (
                        <Button variant="ghost" size="sm" asChild className="notif-link-btn">
                          <Link to={item.link}>
                            {item.linkLabel || "Take Action"}
                            <ArrowRight size={13} className="ml-1" />
                          </Link>
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleRead(item.id)}
                        className="notif-sub-act-btn"
                        title={item.read ? "Mark as Unread" : "Mark as Read"}
                      >
                        {item.read ? "Mark Unread" : <Check size={14} />}
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDismiss(item.id)}
                        className="notif-dismiss-btn"
                        title="Dismiss"
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="notif-empty-state">
            <Bell size={44} className="empty-bell-icon" />
            <h3>No Operational Alerts Found</h3>
            <p>
              All stock levels, kitchen line queues, and employee shifts are running within optimal
              parameters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory("all");
                setDirectionFilter("all");
                setSearchTerm("");
              }}
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* ==================== 4. ALERT THRESHOLD RULES & SETTINGS MODAL ==================== */}
      {isSettingsOpen && (
        <div className="notif-modal-overlay" onClick={() => setIsSettingsOpen(false)}>
          <div
            className="notif-settings-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="notif-modal-header">
              <div className="notif-modal-title-wrap">
                <h3>⚙️ POS Alert Rules & Threshold Settings</h3>
                <p>
                  Customize automated thresholds for inventory low stock, high-demand kitchen
                  surges, employee overtime, and suppliers.
                </p>
              </div>
              <button
                type="button"
                className="notif-modal-close-btn"
                onClick={() => setIsSettingsOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings}>
              <div className="notif-modal-body">
                {/* Section 1: Inventory Depletion & Par Limits */}
                <div className="notif-setting-section">
                  <div className="notif-setting-section-title">
                    <Boxes size={15} />
                    <span>Inventory Low & Overstock Rules</span>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">🔻 Low Stock Warning Threshold (%)</span>
                      <span className="notif-setting-hint">
                        Trigger urgent alert when raw ingredient stock drops below this % of reorder
                        level.
                      </span>
                    </div>
                    <div className="notif-setting-input-wrap">
                      <input
                        type="number"
                        min="5"
                        max="80"
                        className="notif-setting-num-input"
                        value={settings.lowStockThresholdPercent}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            lowStockThresholdPercent: Number(e.target.value) || 20,
                          })
                        }
                      />
                      <span className="text-xs font-bold text-muted-foreground">%</span>
                    </div>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">🔺 Overstock & Expiry Warning (%)</span>
                      <span className="notif-setting-hint">
                        Trigger alert when cold storage/pantry exceeds this % of maximum par limit.
                      </span>
                    </div>
                    <div className="notif-setting-input-wrap">
                      <input
                        type="number"
                        min="100"
                        max="300"
                        className="notif-setting-num-input"
                        value={settings.overstockThresholdPercent}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            overstockThresholdPercent: Number(e.target.value) || 150,
                          })
                        }
                      />
                      <span className="text-xs font-bold text-muted-foreground">%</span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Products & High Demand Velocity */}
                <div className="notif-setting-section">
                  <div className="notif-setting-section-title">
                    <ShoppingBag size={15} />
                    <span>Product & Demand Surge Rules</span>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">
                        🔺 High Demand Surge Velocity (Orders / Hour)
                      </span>
                      <span className="notif-setting-hint">
                        Notify kitchen and management when an item crosses this order velocity per
                        hour.
                      </span>
                    </div>
                    <div className="notif-setting-input-wrap">
                      <input
                        type="number"
                        min="5"
                        max="100"
                        className="notif-setting-num-input"
                        value={settings.highDemandSurgeVelocity}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            highDemandSurgeVelocity: Number(e.target.value) || 25,
                          })
                        }
                      />
                      <span className="text-xs font-bold text-muted-foreground">orders/hr</span>
                    </div>
                  </div>
                </div>

                {/* Section 3: Employee Overtime & Labor Alerts */}
                <div className="notif-setting-section">
                  <div className="notif-setting-section-title">
                    <Users size={15} />
                    <span>Employee Shift & Overtime Rules</span>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">
                        🔺 Employee Overtime Ceiling (Hours)
                      </span>
                      <span className="notif-setting-hint">
                        Flag shift overtime alerts when staff/cashier clock-in duration exceeds this
                        limit.
                      </span>
                    </div>
                    <div className="notif-setting-input-wrap">
                      <input
                        type="number"
                        step="0.5"
                        min="6"
                        max="14"
                        className="notif-setting-num-input"
                        value={settings.employeeOvertimeHours}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            employeeOvertimeHours: Number(e.target.value) || 8.5,
                          })
                        }
                      />
                      <span className="text-xs font-bold text-muted-foreground">hours</span>
                    </div>
                  </div>
                </div>

                {/* Section 4: Audio Sound & Supplier PO Automation */}
                <div className="notif-setting-section">
                  <div className="notif-setting-section-title">
                    <Truck size={15} />
                    <span>Sound Chimes & Supplier Automation</span>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">
                        🔊 Audio Sound Chime on Critical POS Events
                      </span>
                      <span className="notif-setting-hint">
                        Play acoustic POS tone when an urgent 86'd product or critical stockout
                        happens.
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`notif-setting-toggle-btn ${settings.enableAudioChime ? "active" : ""}`}
                      onClick={() =>
                        setSettings({ ...settings, enableAudioChime: !settings.enableAudioChime })
                      }
                    >
                      {settings.enableAudioChime ? "Enabled" : "Disabled"}
                    </button>
                  </div>

                  <div className="notif-setting-row">
                    <div className="notif-setting-label-block">
                      <span className="notif-setting-name">
                        🚚 Auto-Draft Supplier Purchase Order
                      </span>
                      <span className="notif-setting-hint">
                        Automatically generate draft restock PO when ingredient inventory reaches
                        zero.
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`notif-setting-toggle-btn ${settings.autoDraftSupplierPO ? "active" : ""}`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          autoDraftSupplierPO: !settings.autoDraftSupplierPO,
                        })
                      }
                    >
                      {settings.autoDraftSupplierPO ? "Enabled" : "Disabled"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="notif-modal-footer">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetSettings}
                  className="flex items-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>Reset Defaults</span>
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>Save Alert Rules</span>
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 5. CLEAR NOTIFICATIONS CONFIRMATION MODAL ==================== */}
      {isClearModalOpen && (
        <div className="notif-modal-overlay" onClick={() => setIsClearModalOpen(false)}>
          <div
            className="notif-clear-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-modal-title"
          >
            <button
              type="button"
              className="notif-modal-close-btn"
              onClick={() => setIsClearModalOpen(false)}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="notif-clear-modal-content">
              <div className="notif-clear-icon-badge">
                <Trash2 size={26} />
              </div>

              <h3 id="clear-modal-title" className="notif-clear-title">
                Clear All Notifications?
              </h3>

              <p className="notif-clear-desc">
                Are you sure you want to clear and delete all operational notifications?
                This will dismiss all inventory, POS, employee, and system alerts permanently.
              </p>

              <div className="notif-clear-actions">
                <Button
                  type="button"
                  variant="outline"
                  className="notif-clear-cancel-btn"
                  onClick={() => setIsClearModalOpen(false)}
                >
                  <X size={16} className="button-icon" />
                  <span>Cancel</span>
                </Button>

                <Button
                  type="button"
                  className="notif-clear-delete-btn"
                  onClick={handleConfirmClearAll}
                >
                  <Trash2 size={16} className="button-icon" />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
