import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Flame,
  ChefHat,
  Clock,
  CheckCircle2,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RefreshCw,
  ExternalLink,
  Search,
  Filter,
  UtensilsCrossed,
  Printer,
  Sparkles,
  Check,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type ApiOrder, type ApiOrderItem } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import "./KdsTerminal.css";

const POS_URL = (import.meta as any).env?.VITE_POS_URL || "http://localhost:3000";
const KDS_EXTERNAL_URL =
  (import.meta as any).env?.VITE_KITCHEN_URL ||
  (import.meta as any).env?.VITE_KDS_URL ||
  "http://localhost:3001";

const STATIONS = [
  "All Stations",
  "Main Kitchen",
  "Grill & Curry Station",
  "Burger & Fryer Station",
  "Pizza Oven",
  "Bar & Counter",
  "Pastry Counter",
];

/**
 * Web Audio API kitchen double-tone chime
 */
function playKitchenChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(987.77, ctx.currentTime + 0.12);
    gain1.gain.setValueAtTime(0.35, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.5);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(523.25, ctx.currentTime + 0.15);
    osc2.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.35);
    gain2.gain.setValueAtTime(0.3, ctx.currentTime + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.65);
  } catch {
    // AudioContext permission ignored
  }
}

/**
 * Live ticket elapsed time hook
 */
function useElapsedTimer(createdAt?: string) {
  const [elapsed, setElapsed] = useState("");
  const [level, setLevel] = useState<"green" | "yellow" | "red">("green");

  useEffect(() => {
    if (!createdAt) {
      setElapsed("00:00");
      return;
    }

    const calc = () => {
      const createdTime = new Date(createdAt).getTime();
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((now - createdTime) / 1000));
      const mins = Math.floor(diffSec / 60);
      const secs = diffSec % 60;
      setElapsed(`${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`);

      if (mins >= 10) setLevel("red");
      else if (mins >= 5) setLevel("yellow");
      else setLevel("green");
    };

    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  return { elapsed, level };
}

interface TicketCardProps {
  order: ApiOrder;
  onUpdateStatus: (id: number, status: string) => Promise<void>;
  isUpdating: boolean;
}

function TicketCard({ order, onUpdateStatus, isUpdating }: TicketCardProps) {
  const { elapsed, level } = useElapsedTimer(order.created_at);
  const items = order.order_items || [];

  return (
    <article className="kds-ticket-card">
      <div className="kds-ticket-top">
        <span className="kds-ticket-id">{order.order_number}</span>
        <span className={`kds-timer-badge ${level}`}>
          <Clock size={12} />
          {elapsed}
        </span>
      </div>

      <div className="kds-ticket-meta">
        <span className="kds-table-pill">{order.table_number || "Takeaway"}</span>
        {order.customer_name && <span className="kds-customer-name">{order.customer_name}</span>}
      </div>

      <div className="kds-items-list">
        {items.length === 0 ? (
          <div className="text-xs text-muted-foreground italic py-1">No item details</div>
        ) : (
          items.map((item, idx) => {
            const prodName = item.product?.name || `Product #${item.product_id}`;
            const station =
              (item.product as any)?.category?.station ||
              (item.product as any)?.cuisine_style?.name ||
              "Main Kitchen";

            return (
              <div key={item.id || idx} className="kds-item-row">
                <span className="kds-item-qty">{item.quantity}x</span>
                <div className="kds-item-details">
                  <span className="kds-item-name">{prodName}</span>
                  <span className="kds-item-station">{station}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {order.notes && <div className="kds-ticket-notes">"{order.notes}"</div>}

      <div className="kds-ticket-footer">
        {order.status === "Pending" || !order.status ? (
          <button
            type="button"
            className="kds-btn-action start-cooking"
            disabled={isUpdating}
            onClick={() => onUpdateStatus(order.id, "Preparing")}
          >
            <ChefHat size={14} />
            <span>Start Cooking</span>
          </button>
        ) : order.status === "Preparing" || order.status === "In Kitchen" ? (
          <button
            type="button"
            className="kds-btn-action mark-ready"
            disabled={isUpdating}
            onClick={() => onUpdateStatus(order.id, "Ready")}
          >
            <CheckCircle2 size={14} />
            <span>Mark Ready</span>
          </button>
        ) : order.status === "Ready" ? (
          <button
            type="button"
            className="kds-btn-action complete-order"
            disabled={isUpdating}
            onClick={() => onUpdateStatus(order.id, "Served")}
          >
            <Check size={14} />
            <span>Serve / Hand Over</span>
          </button>
        ) : (
          <button
            type="button"
            className="kds-btn-action"
            style={{ background: "#475569", color: "#fff" }}
            disabled={isUpdating}
            onClick={() => onUpdateStatus(order.id, "Ready")}
            title="Recall order back to Ready list"
          >
            <RotateCcw size={13} />
            <span>Recall Order</span>
          </button>
        )}
      </div>
    </article>
  );
}

export function KdsTerminal() {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingId, setIsUpdatingId] = useState<number | null>(null);
  const [selectedStation, setSelectedStation] = useState("All Stations");
  const [searchQuery, setSearchQuery] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const knownOrderIdsRef = useRef<Set<number>>(new Set());

  // Load orders from API
  const loadKdsOrders = useCallback(
    async (isInitial = false) => {
      try {
        if (isInitial) setIsLoading(true);
        const data = await api.getOrders();
        if (Array.isArray(data)) {
          // Detect new pending orders to trigger kitchen chime
          const currentIds = new Set(data.map((o) => o.id));
          if (!isInitial && audioEnabled) {
            const hasNewPending = data.some(
              (o) => (o.status === "Pending" || !o.status) && !knownOrderIdsRef.current.has(o.id),
            );
            if (hasNewPending) {
              playKitchenChime();
              toast.info("New ticket arrived in Kitchen!", {
                description: "Check Pending Orders column",
              });
            }
          }
          knownOrderIdsRef.current = currentIds;
          setOrders(data);
        }
      } catch (err: any) {
        console.error("Failed to fetch KDS orders:", err);
      } finally {
        if (isInitial) setIsLoading(false);
      }
    },
    [audioEnabled],
  );

  useEffect(() => {
    loadKdsOrders(true);

    // Auto-poll every 6 seconds as high-reliability sync
    const pollInterval = setInterval(() => {
      loadKdsOrders(false);
    }, 6000);

    // Realtime Supabase PostgreSQL changes channel
    const channel = supabase
      .channel("kds-admin-orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        loadKdsOrders(false);
      })
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [loadKdsOrders]);

  // Handle status update via API
  const handleUpdateStatus = async (orderId: number, nextStatus: string) => {
    setIsUpdatingId(orderId);
    // Optimistic UI update
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));

    try {
      await api.updateOrderStatus(orderId, nextStatus);
      toast.success(`Order #${orderId} marked as ${nextStatus}`);
      if (audioEnabled) {
        playKitchenChime();
      }
    } catch (err: any) {
      toast.error(`Failed to update order status: ${err?.message || "Server error"}`);
      loadKdsOrders(false);
    } finally {
      setIsUpdatingId(null);
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Filter orders by station and search
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      // Station filter
      if (selectedStation !== "All Stations") {
        const matchesStation = ord.order_items?.some((it) => {
          const st =
            (it.product as any)?.category?.station || (it.product as any)?.cuisine_style?.name;
          return st?.toLowerCase().includes(selectedStation.toLowerCase());
        });
        if (!matchesStation) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNumber = ord.order_number?.toLowerCase().includes(q);
        const matchesTable = ord.table_number?.toLowerCase().includes(q);
        const matchesCustomer = ord.customer_name?.toLowerCase().includes(q);
        const matchesItem = ord.order_items?.some((it) =>
          it.product?.name?.toLowerCase().includes(q),
        );
        if (!matchesNumber && !matchesTable && !matchesCustomer && !matchesItem) return false;
      }

      return true;
    });
  }, [orders, selectedStation, searchQuery]);

  // Group into columns
  const pendingOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === "Pending" || !o.status),
    [filteredOrders],
  );
  const preparingOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === "Preparing" || o.status === "In Kitchen"),
    [filteredOrders],
  );
  const readyOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === "Ready"),
    [filteredOrders],
  );
  const servedOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === "Served" || o.status === "Completed"),
    [filteredOrders],
  );

  return (
    <div className="kds-container">
      {/* 1. KDS Launch & Info Banner */}
      <div className="kds-banner">
        <div className="kds-banner-info">
          <div className="kds-banner-title-row">
            <Flame className="h-6 w-6 text-amber-300 animate-pulse" />
            <h1>Kitchen Terminal (KDS)</h1>
          </div>
          <p className="kds-banner-desc">
            High-speed touch kitchen dispatcher connected via live API. Real-time ticket routing,
            cooking prep timers, multi-station breakdown, and order completion synchronizer.
          </p>
        </div>

        <div className="kds-banner-actions">
          <Button
            onClick={() => window.open(KDS_EXTERNAL_URL, "_blank", "noopener,noreferrer")}
            className="bg-white text-orange-700 hover:bg-orange-50 font-bold shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <span>Launch Kitchen Terminal</span>
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 2. Controls Toolbar */}
      <div className="kds-toolbar">
        {/* Station Filter Tabs */}
        <div className="kds-stations-tabs">
          <Filter size={14} className="text-muted-foreground mr-1 shrink-0" />
          {STATIONS.map((st) => (
            <button
              key={st}
              type="button"
              className={`kds-station-pill ${selectedStation === st ? "active" : ""}`}
              onClick={() => setSelectedStation(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Right Tools */}
        <div className="kds-tools-right">
          <div className="kds-search-box">
            <Search size={14} className="text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tickets, table, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Sound Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAudioEnabled(!audioEnabled);
              if (!audioEnabled) playKitchenChime();
            }}
            title={audioEnabled ? "Mute Kitchen Chime" : "Enable Kitchen Chime"}
            className="gap-1.5 font-bold"
          >
            {audioEnabled ? (
              <Volume2 size={15} className="text-emerald-500" />
            ) : (
              <VolumeX size={15} />
            )}
            <span className="hidden sm:inline">{audioEnabled ? "Sound ON" : "Muted"}</span>
          </Button>

          {/* Fullscreen Button */}
          <Button variant="outline" size="sm" onClick={toggleFullscreen} title="Toggle Fullscreen">
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </Button>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadKdsOrders(false)}
            disabled={isLoading}
            title="Reload tickets from API"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      {/* 3. Quick Metrics Ribbon */}
      <div className="kds-stats-ribbon">
        <div className="kds-stat-card pending">
          <div className="kds-stat-info">
            <strong>Pending Cooking</strong>
            <span>{pendingOrders.length}</span>
          </div>
          <Flame size={26} className="text-rose-500 opacity-80" />
        </div>

        <div className="kds-stat-card preparing">
          <div className="kds-stat-info">
            <strong>In Kitchen (Cooking)</strong>
            <span>{preparingOrders.length}</span>
          </div>
          <ChefHat size={26} className="text-amber-500 opacity-80" />
        </div>

        <div className="kds-stat-card ready">
          <div className="kds-stat-info">
            <strong>Ready for Serving</strong>
            <span>{readyOrders.length}</span>
          </div>
          <CheckCircle2 size={26} className="text-emerald-500 opacity-80" />
        </div>

        <div className="kds-stat-card served">
          <div className="kds-stat-info">
            <strong>Served / Completed</strong>
            <span>{servedOrders.length}</span>
          </div>
          <UtensilsCrossed size={26} className="text-slate-400 opacity-80" />
        </div>
      </div>

      {/* 4. Kanban Columns */}
      <div className="kds-kanban-board">
        {/* Column 1: PENDING */}
        <section className="kds-column">
          <div className="kds-column-header pending">
            <div className="kds-column-title">
              <Flame size={18} className="text-rose-500" />
              <span>Pending Orders</span>
            </div>
            <span className="kds-column-badge pending">{pendingOrders.length}</span>
          </div>

          <div className="kds-column-body">
            {pendingOrders.length === 0 ? (
              <div className="kds-empty-column">
                <ChefHat size={36} />
                <p>No new orders pending</p>
                <small>Tickets submitted from POS will pop up here instantly</small>
              </div>
            ) : (
              pendingOrders.map((order) => (
                <TicketCard
                  key={order.id}
                  order={order}
                  onUpdateStatus={handleUpdateStatus}
                  isUpdating={isUpdatingId === order.id}
                />
              ))
            )}
          </div>
        </section>

        {/* Column 2: PREPARING */}
        <section className="kds-column">
          <div className="kds-column-header preparing">
            <div className="kds-column-title">
              <ChefHat size={18} className="text-amber-500" />
              <span>In Kitchen</span>
            </div>
            <span className="kds-column-badge preparing">{preparingOrders.length}</span>
          </div>

          <div className="kds-column-body">
            {preparingOrders.length === 0 ? (
              <div className="kds-empty-column">
                <Clock size={36} />
                <p>No tickets currently cooking</p>
              </div>
            ) : (
              preparingOrders.map((order) => (
                <TicketCard
                  key={order.id}
                  order={order}
                  onUpdateStatus={handleUpdateStatus}
                  isUpdating={isUpdatingId === order.id}
                />
              ))
            )}
          </div>
        </section>

        {/* Column 3: READY */}
        <section className="kds-column">
          <div className="kds-column-header ready">
            <div className="kds-column-title">
              <CheckCircle2 size={18} className="text-emerald-500" />
              <span>Ready for Dispatch</span>
            </div>
            <span className="kds-column-badge ready">{readyOrders.length}</span>
          </div>

          <div className="kds-column-body">
            {readyOrders.length === 0 ? (
              <div className="kds-empty-column">
                <UtensilsCrossed size={36} />
                <p>No orders awaiting pickup</p>
              </div>
            ) : (
              readyOrders.map((order) => (
                <TicketCard
                  key={order.id}
                  order={order}
                  onUpdateStatus={handleUpdateStatus}
                  isUpdating={isUpdatingId === order.id}
                />
              ))
            )}
          </div>
        </section>

        {/* Column 4: SERVED */}
        <section className="kds-column">
          <div className="kds-column-header served">
            <div className="kds-column-title">
              <UtensilsCrossed size={18} className="text-slate-400" />
              <span>Served / Recent</span>
            </div>
            <span className="kds-column-badge served">{servedOrders.length}</span>
          </div>

          <div className="kds-column-body">
            {servedOrders.length === 0 ? (
              <div className="kds-empty-column">
                <Check size={36} />
                <p>No served orders yet</p>
              </div>
            ) : (
              servedOrders
                .slice(0, 10)
                .map((order) => (
                  <TicketCard
                    key={order.id}
                    order={order}
                    onUpdateStatus={handleUpdateStatus}
                    isUpdating={isUpdatingId === order.id}
                  />
                ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
