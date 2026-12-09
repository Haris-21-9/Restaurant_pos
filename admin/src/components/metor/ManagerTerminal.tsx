import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  Maximize2,
  Minimize2,
  Users,
  UtensilsCrossed,
  Clock,
  AlertTriangle,
  Receipt,
  Flame,
  Bike,
  MonitorPlay,
  CheckCircle2,
  Search,
} from "lucide-react";
import { api, type ManagerTerminalStats, type ManagerFloorOrder } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import "./ManagerTerminal.css";

const POS_URL = (import.meta as any).env?.VITE_POS_URL || "http://localhost:3000";
const KITCHEN_URL =
  (import.meta as any).env?.VITE_KITCHEN_URL ||
  (import.meta as any).env?.VITE_KDS_URL ||
  "http://localhost:3001";
const MANAGER_URL =
  (import.meta as any).env?.VITE_MANAGER_TERMINAL_URL ||
  (import.meta as any).env?.VITE_MANAGER_URL ||
  "http://localhost:3010";

export function ManagerTerminal() {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [stats, setStats] = useState<ManagerTerminalStats | null>(null);
  const [floorOrders, setFloorOrders] = useState<ManagerFloorOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"floor" | "terminals">("floor");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Fetch terminal stats and active floor tickets
  const fetchTerminalData = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const [statsData, floorData] = await Promise.all([
        api.getManagerTerminalStats().catch(() => null),
        api.getManagerFloorStatus().catch(() => ({ status: "fallback", active_orders_count: 0, orders: [] })),
      ]);

      if (statsData) {
        setStats(statsData);
      }

      if (floorData && Array.isArray(floorData.orders)) {
        setFloorOrders(floorData.orders);
      }
    } catch (err) {
      console.warn("[ManagerTerminal] Notice fetching live terminal data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTerminalData();

    // Supabase Realtime synchronization across POS, Kitchen, and Manager
    const channel = supabase
      .channel("manager_terminal_realtime_sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          fetchTerminalData(true);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendances" },
        () => {
          fetchTerminalData(true);
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      fetchTerminalData(true);
    }, 15000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [fetchTerminalData]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => { });
      setIsFullscreen(false);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return floorOrders;
    const q = searchQuery.toLowerCase();
    return floorOrders.filter(
      (o) =>
        o.order_number?.toLowerCase().includes(q) ||
        o.table_number?.toLowerCase().includes(q) ||
        o.status?.toLowerCase().includes(q)
    );
  }, [floorOrders, searchQuery]);

  return (
    <div className="manager-terminal-container">
      {/* 1. Header Banner & Launch Actions */}
      <div className="manager-banner">
        <div className="manager-banner-info">
          <div className="manager-banner-header">
            <div className="manager-banner-icon">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="manager-banner-title">Manager & Floor Terminal</h2>
                <span className="manager-live-badge">
                  <span className="manager-live-dot"></span>
                  Active Roster
                </span>
              </div>
              <p className="manager-banner-desc">
                Centralized operational hub for table supervision, shift audits, order expediting, and system alerts.
              </p>
            </div>
          </div>
        </div>

        <div className="manager-banner-actions">
          <a
            href={api.getManagerTerminalLaunchUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-launch-terminal"
            onClick={(e) => {
              e.preventDefault();
              window.open(api.getManagerTerminalLaunchUrl(), "_blank", "noopener,noreferrer");
            }}
          >
            <span>Launch Manager Dashboard (Port 3010)</span>
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            className="btn-action-icon"
            onClick={() => {
              fetchTerminalData();
              toast.success("Manager terminal refreshed");
            }}
            title="Refresh Data"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            className="btn-action-icon"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Mode"}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 2. Operational Key Metrics */}
      <div className="manager-metrics-grid">
        <div className="manager-metric-card">
          <div className="metric-card-icon blue">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-label">Active Floor Orders</span>
            <span className="metric-card-value">
              {loading ? "..." : stats?.metrics.active_floor_orders ?? floorOrders.length}
            </span>
            <span className="metric-card-sub">
              {stats?.metrics.pending_kitchen_orders ?? 0} in kitchen prep
            </span>
          </div>
        </div>

        <div className="manager-metric-card">
          <div className="metric-card-icon amber">
            <Clock className="h-6 w-6" />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-label">Tables Occupied</span>
            <span className="metric-card-value">
              {loading ? "..." : stats?.metrics.active_tables ?? 0}
            </span>
            <span className="metric-card-sub">Dining hall active</span>
          </div>
        </div>

        <div className="manager-metric-card">
          <div className="metric-card-icon green">
            <Users className="h-6 w-6" />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-label">Staff on Duty</span>
            <span className="metric-card-value">
              {loading ? "..." : stats?.metrics.clocked_in_staff ?? 1}
            </span>
            <span className="metric-card-sub">Clocked in today</span>
          </div>
        </div>

        <div className="manager-metric-card">
          <div className="metric-card-icon indigo">
            <Receipt className="h-6 w-6" />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-label">Today's Revenue</span>
            <span className="metric-card-value">
              {loading ? "..." : stats?.metrics.today_revenue_formatted ?? "Rs. 0"}
            </span>
            <span className="metric-card-sub">
              {stats?.metrics.today_orders ?? 0} tickets today
            </span>
          </div>
        </div>
      </div>

      {/* 3. Terminal Navigation Launchers Grid */}
      <div className="manager-section-card">
        <div className="section-header">
          <div className="section-title-wrap">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <h3 className="section-title">Connected Terminals Ecosystem</h3>
          </div>
          <span className="section-badge">4 Active Nodes</span>
        </div>

        <div className="terminal-launchers-grid">
          {/* POS Terminal */}
          <div className="terminal-launcher-card">
            <div className="launcher-top">
              <div className="launcher-icon pos">
                <MonitorPlay className="h-6 w-6" />
              </div>
              <div className="launcher-info">
                <h4>POS Cashier Terminal</h4>
                <p>Order punch, bill calculation, receipt printing, and cashier cash drawer.</p>
              </div>
            </div>
            <button
              type="button"
              className="launcher-btn"
              onClick={() => window.open(POS_URL, "_blank", "noopener,noreferrer")}
            >
              <span>Launch POS Terminal</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Kitchen Terminal */}
          <div className="terminal-launcher-card">
            <div className="launcher-top">
              <div className="launcher-icon kitchen">
                <Flame className="h-6 w-6" />
              </div>
              <div className="launcher-info">
                <h4>Kitchen Display (KDS)</h4>
                <p>Live station cooking queues, prep timers, chef chimes, and ticket routing.</p>
              </div>
            </div>
            <button
              type="button"
              className="launcher-btn"
              onClick={() => window.open(KITCHEN_URL, "_blank", "noopener,noreferrer")}
            >
              <span>Launch Kitchen Terminal</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Manager Terminal */}
          <div className="terminal-launcher-card">
            <div className="launcher-top">
              <div className="launcher-icon manager">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="launcher-info">
                <h4>Manager Terminal</h4>
                <p>Floor approvals, staff roster, bill voids, table transfers, and shift sign-outs.</p>
              </div>
            </div>
            <button
              type="button"
              className="launcher-btn"
              onClick={() => window.open(api.getManagerTerminalLaunchUrl(), "_blank", "noopener,noreferrer")}
            >
              <span>Launch Manager Dashboard (Port 3010)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Delivery Fleet Terminal */}
          <div className="terminal-launcher-card">
            <div className="launcher-top">
              <div className="launcher-icon delivery">
                <Bike className="h-6 w-6" />
              </div>
              <div className="launcher-info">
                <h4>Delivery Fleet & COD Audit</h4>
                <p>Rider telemetry dispatch, COD cash held settlement, and commission audits.</p>
              </div>
            </div>
            <button
              type="button"
              className="launcher-btn"
              onClick={() => {
                window.location.href = "/delivery";
              }}
            >
              <span>Open Delivery Audit</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Active Floor Tickets & Expediting */}
      <div className="manager-section-card">
        <div className="section-header">
          <div className="section-title-wrap">
            <UtensilsCrossed className="h-5 w-5 text-indigo-600" />
            <h3 className="section-title">Floor Expediting & Table Orders</h3>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ticket or table..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="floor-table-container">
          {filteredOrders.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 className="empty-state-icon h-10 w-10 text-emerald-500" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                All floor orders clear & served
              </p>
              <span className="text-xs text-slate-400">
                New punch orders from POS will appear here instantaneously via Supabase Realtime.
              </span>
            </div>
          ) : (
            <table className="floor-table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Table / Station</th>
                  <th>Elapsed</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Amount</th>
                  <th>Urgency</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="font-bold text-indigo-600 dark:text-indigo-400">
                      {order.order_number}
                    </td>
                    <td className="font-semibold">{order.table_number}</td>
                    <td className="text-slate-500">{order.elapsed_minutes}m</td>
                    <td>
                      <span className="inline-block px-2 py-0.5 text-xs rounded-md font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {order.status}
                      </span>
                    </td>
                    <td>{order.items_count} items</td>
                    <td className="font-bold">{order.grand_total_formatted}</td>
                    <td>
                      <span className={`urgency-badge ${order.urgency}`}>
                        {order.urgency === "critical" && <AlertTriangle className="h-3 w-3" />}
                        {order.urgency.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

