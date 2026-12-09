import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { api, ApiOrder, ApiProduct } from "@/lib/api";
import {
  ShoppingBag,
  ShoppingCart,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Truck,
  Search,
  Filter,
  ArrowUpRight,
  Eye,
  Printer,
  RefreshCw,
  Plus,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  FileText,
  User,
  Check,
  X,
  Loader2,
  Trash2,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { getOnlineAiFoodPhoto } from "@/lib/aiFoodEngine";
import "./OrdersPage.css";

export interface OrdersPageProps {
  slug?: string;
}

export function OrdersPage({ slug = "orders" }: OrdersPageProps) {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");

  // ShopZen Order Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Delete Order Confirmation Modal State
  const [orderToDelete, setOrderToDelete] = useState<ApiOrder | null>(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);

  // Quick "+ New Order" Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newTable, setNewTable] = useState("Table 1");
  const [newAddress, setNewAddress] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newPaymentMethod, setNewPaymentMethod] = useState("Cash");
  const [newOrderItems, setNewOrderItems] = useState<{ productId: number; quantity: number }[]>([]);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);

      // Fast-fetch from Supabase first so UI displays live tickets in <50ms without blocking on backend
      const supaPromise = (async () => {
        try {
          const { data } = await supabase
            .from("orders")
            .select("*, order_items(*, product:products(*))")
            .order("id", { ascending: false });
          return data || [];
        } catch {
          return [];
        }
      })();

      const backendOrdersPromise = api.getOrders().catch(() => []);
      const productsPromise = api.getProducts().catch(() => []);

      const [supaOrds, prods, backendOrds] = await Promise.all([
        supaPromise,
        productsPromise,
        backendOrdersPromise,
      ]);

      // Merge Supabase and Backend orders into a single coherent list
      const mergedMap = new Map<string, any>();
      (supaOrds || []).forEach((o: any) => {
        const key = String(o.order_number || o.id);
        mergedMap.set(key, { ...o });
      });

      const bList = Array.isArray(backendOrds)
        ? backendOrds
        : (backendOrds as any)?.data || [];

      bList.forEach((b: any) => {
        const key = String(b.order_number || b.id);
        const existing = mergedMap.get(key);
        if (!existing) {
          mergedMap.set(key, { ...b });
        } else {
          // Keep richest order status and details
          const bStatus = (b.status || "").toUpperCase();
          const eStatus = (existing.status || "").toUpperCase();
          if (bStatus === "DELIVERED" || bStatus === "COMPLETED" || bStatus === "PAID") {
            mergedMap.set(key, { ...existing, ...b });
          } else if (eStatus !== "DELIVERED" && eStatus !== "COMPLETED") {
            mergedMap.set(key, { ...existing, ...b });
          }
        }
      });

      const finalOrders = Array.from(mergedMap.values()).sort(
        (a, b) => Number(b.id || 0) - Number(a.id || 0)
      );

      setOrders(finalOrders);
      setProducts(prods || []);
    } catch (err: any) {
      toast.error("Failed to load orders: " + (err.message || "Server error"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Supabase Realtime postgres_changes listener for live order sync across POS & Delivery Terminals
    const channel = supabase
      .channel("admin-orders-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        console.log("[Admin Orders Realtime] Event:", payload);
        if (payload.eventType === "INSERT") {
          const newOrder = payload.new as any;
          toast.info(`🔔 New Order #${newOrder.order_number || newOrder.id} placed!`);
          loadData();
        } else if (payload.eventType === "UPDATE") {
          const updated = payload.new as any;
          if (updated.status === "Ready") {
            toast.success(`🍳 Order #${updated.order_number || updated.id} is READY for pickup!`);
          } else if (updated.status === "Delivered" || updated.status === "Completed") {
            toast.success(`✅ Order #${updated.order_number || updated.id} completed & delivered!`);
          } else {
            toast.info(`Order #${updated.order_number || updated.id} status: ${updated.status}`);
          }
          loadData();
        } else if (payload.eventType === "DELETE") {
          loadData();
        }
      })
      .subscribe((status) => {
        console.log("[Admin Orders Realtime] Channel status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filtered Orders (Supports all finished / delivered / completed / paid orders)
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (ord.order_number || "").toLowerCase().includes(q) ||
        (ord.customer_name || "").toLowerCase().includes(q) ||
        (ord.customer_phone || "").toLowerCase().includes(q) ||
        (ord.table_number || "").toLowerCase().includes(q);

      const s = (ord.status || "").toLowerCase();
      let matchesStatus = false;
      if (statusFilter === "All") {
        matchesStatus = true;
      } else if (statusFilter === "Delivered") {
        matchesStatus =
          s.includes("deliver") ||
          s.includes("complete") ||
          s.includes("closed") ||
          s === "paid" ||
          s === "settled";
      } else if (statusFilter === "Pending") {
        matchesStatus = s.includes("pend") || s.includes("open") || s.includes("claim");
      } else if (statusFilter === "In Kitchen") {
        matchesStatus = s.includes("kitchen") || s.includes("cook") || s.includes("prep");
      } else if (statusFilter === "Ready") {
        matchesStatus = s.includes("ready") || s.includes("pickup") || s.includes("dispatch");
      } else if (statusFilter === "Cancelled") {
        matchesStatus = s.includes("cancel") || s.includes("void");
      } else {
        matchesStatus = s === statusFilter.toLowerCase();
      }

      const paymentMethod = (ord.payment_method || "").toLowerCase();
      const matchesPayment =
        paymentFilter === "All" || paymentMethod === paymentFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, searchQuery, statusFilter, paymentFilter]);

  // Statistics for KPI Cards
  const stats = useMemo(() => {
    const total = orders.length;
    const inKitchen = orders.filter((o) => {
      const s = (o.status || "").toLowerCase();
      return s.includes("kitchen") || s.includes("cook") || s.includes("prep");
    }).length;
    const ready = orders.filter((o) => {
      const s = (o.status || "").toLowerCase();
      return s.includes("ready") || s.includes("pickup") || s.includes("dispatch");
    }).length;
    const delivered = orders.filter((o) => {
      const s = (o.status || "").toLowerCase();
      return (
        s.includes("deliver") ||
        s.includes("complete") ||
        s.includes("closed") ||
        s === "paid" ||
        s === "settled"
      );
    }).length;
    const totalVolume = orders.reduce((sum, o) => sum + Number(o.grand_total || 0), 0);
    return { total, inKitchen, ready, delivered, totalVolume };
  }, [orders]);

  // Update Status Handler (Syncs both Supabase and Backend)
  const handleStatusChange = async (orderId: number, nextStatus: string) => {
    try {
      setIsUpdatingStatus(true);
      const isDeliveredOrComplete =
        nextStatus.toLowerCase().includes("deliver") || nextStatus.toLowerCase().includes("complete");

      // 1. Instant update in Supabase
      await supabase
        .from("orders")
        .update({
          status: nextStatus,
          updated_at: new Date().toISOString(),
          ...(isDeliveredOrComplete ? { payment_status: "PAID" } : {}),
        })
        .eq("id", orderId);

      // 2. Also notify backend API
      api.updateOrder(orderId, { status: nextStatus }).catch(() => {});

      toast.success(`Order marked as ${nextStatus}!`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus, ...(isDeliveredOrComplete ? { payment_status: "PAID" } : {}) } : o))
      );
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update order status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Delete Order Handlers (Syncs both Supabase and Backend)
  const handleDeleteOrderClick = (order: ApiOrder) => {
    setOrderToDelete(order);
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    try {
      setIsDeletingOrder(true);
      // 1. Delete in Supabase
      await supabase.from("order_items").delete().eq("order_id", orderToDelete.id);
      await supabase.from("order_cashiers").delete().eq("order_id", orderToDelete.id);
      await supabase.from("orders").delete().eq("id", orderToDelete.id);
      // 2. Delete in Backend
      api.deleteOrder(orderToDelete.id).catch(() => {});

      // Invalidate caches & notify all tabs/components
      sessionStorage.removeItem("multani_dashboard_orders");
      sessionStorage.removeItem("multani_dashboard_metrics");
      window.dispatchEvent(new CustomEvent("multani_orders_updated"));

      toast.success(
        `Order #${orderToDelete.order_number || orderToDelete.id} deleted successfully`,
      );
      setOrders((prev) => prev.filter((o) => o.id !== orderToDelete.id));
      if (selectedOrder && selectedOrder.id === orderToDelete.id) {
        setSelectedOrder(null);
      }
      setOrderToDelete(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete order");
    } finally {
      setIsDeletingOrder(false);
    }
  };

  // Submit New Order
  const handleCreateOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newOrderItems.length === 0) {
      toast.error("Please select at least one item for the order");
      return;
    }

    try {
      setIsSubmittingOrder(true);
      const itemsPayload = newOrderItems.map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        return {
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: Number(prod?.price || 0),
        };
      });

      const subtotal = itemsPayload.reduce((s, it) => s + it.unit_price * it.quantity, 0);
      const tax = Math.round(subtotal * 0.05 * 100) / 100;
      const grand_total = subtotal + tax;

      const res = await api.createOrder({
        table_number: newTable || "Table 1",
        customer_name: newCustName.trim() || "Walk-In Customer",
        customer_phone: newCustPhone.trim() || undefined,
        delivery_address: newAddress.trim() || undefined,
        notes: newNotes.trim() || undefined,
        subtotal,
        tax,
        discount: 0,
        delivery_fee: 0,
        grand_total,
        payment_method: newPaymentMethod,
        status: "Pending",
        items: itemsPayload,
      });

      toast.success(`Order #${res.order.order_number} created successfully!`);
      setOrders((prev) => [res.order, ...prev]);
      setIsCreateModalOpen(false);
      // Reset form
      setNewCustName("");
      setNewCustPhone("");
      setNewAddress("");
      setNewNotes("");
      setNewOrderItems([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to create order");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Helper for Stepper Progress
  const getTimelineStepIndex = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s.includes("cancel")) return -1;
    if (s.includes("deliver") || s.includes("complete")) return 4;
    if (s.includes("ready")) return 3;
    if (s.includes("kitchen")) return 2;
    if (s.includes("confirm")) return 1;
    return 0; // Pending
  };

  // Printable Receipt
  const handlePrintReceipt = (ord: ApiOrder) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt #${ord.order_number}</title>
          <style>
            body { font-family: monospace; padding: 20px; max-width: 320px; margin: auto; }
            h2, h4, p { text-align: center; margin: 4px 0; }
            hr { border: none; border-top: 1px dashed #000; margin: 10px 0; }
            table { width: 100%; font-size: 12px; }
            td.r { text-align: right; }
          </style>
        </head>
        <body>
          <h2>PK Multani POS</h2>
          <p>Authentic Culinary Experience</p>
          <hr />
          <p>Order: <b>#${ord.order_number}</b></p>
          <p>Date: ${new Date(ord.created_at || Date.now()).toLocaleString()}</p>
          <p>Table/Dest: ${ord.table_number || "Dine-In"}</p>
          <p>Customer: ${ord.customer_name || "Guest"}</p>
          <hr />
          <table>
            ${(ord.order_items || [])
              .map(
                (it) => `
              <tr>
                <td>${it.product?.name || "Dish"} × ${it.quantity}</td>
                <td class="r">PKR ${(Number(it.unit_price) * it.quantity).toFixed(2)}</td>
              </tr>
            `,
              )
              .join("")}
          </table>
          <hr />
          <table>
            <tr><td>Subtotal:</td><td class="r">PKR ${Number(ord.subtotal).toFixed(2)}</td></tr>
            <tr><td>Tax (5%):</td><td class="r">PKR ${Number(ord.tax).toFixed(2)}</td></tr>
            ${Number(ord.discount) > 0 ? `<tr><td>Discount:</td><td class="r">-PKR ${Number(ord.discount).toFixed(2)}</td></tr>` : ""}
            ${Number(ord.delivery_fee) > 0 ? `<tr><td>Delivery:</td><td class="r">PKR ${Number(ord.delivery_fee).toFixed(2)}</td></tr>` : ""}
            <tr><td><b>Grand Total:</b></td><td class="r"><b>PKR ${Number(ord.grand_total).toFixed(2)}</b></td></tr>
            <tr><td>Payment:</td><td class="r">${ord.payment_method}</td></tr>
          </table>
          <hr />
          <p>Thank you for choosing Multani POS!</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="orders-page-container">
      {/* ================= HEADER BAR ================= */}
      <div className="orders-header-bar">
        <div className="orders-header-left">
          <div className="orders-breadcrumbs">
            <Link to="/">Dashboard</Link>
            <span>/</span>
            <span className="active">Orders</span>
          </div>
          <div className="orders-title-group">
            <h1 className="orders-main-title">Order Management</h1>
            <span className="orders-count-badge">{orders.length} Total Orders</span>
          </div>
          <p className="orders-subtitle">
            Track kitchen preparation, inspect itemized ShopZen order details & handle live
            fulfillment.
          </p>
        </div>

        <div className="orders-header-actions">
          <Button variant="outline" size="sm" onClick={loadData} disabled={isLoading}>
            <RefreshCw size={14} className={`mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* ================= SHOPZEN TOP KPI CARDS ================= */}
      <div className="orders-kpi-grid">
        <div className="orders-kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Total Orders</span>
            <div className="kpi-icon-pill blue">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{stats.total}</span>
            <span className="kpi-badge info">All Time</span>
          </div>
          <p className="kpi-subtext">PKR {stats.totalVolume.toLocaleString()} total gross volume</p>
        </div>

        <div className="orders-kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">In Kitchen</span>
            <div className="kpi-icon-pill amber">
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{stats.inKitchen}</span>
            <span className="kpi-badge warning">Cooking</span>
          </div>
          <p className="kpi-subtext">Active tickets on kitchen display</p>
        </div>

        <div className="orders-kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Ready for Pickup</span>
            <div className="kpi-icon-pill purple">
              <Truck size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{stats.ready}</span>
            <span className="kpi-badge purple">Dispatched</span>
          </div>
          <p className="kpi-subtext">Awaiting rider or server pickup</p>
        </div>

        <div className="orders-kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Delivered & Closed</span>
            <div className="kpi-icon-pill emerald">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{stats.delivered}</span>
            <span className="kpi-badge success">Fulfilled</span>
          </div>
          <p className="kpi-subtext">Successfully settled transactions</p>
        </div>
      </div>

      {/* ================= FILTER TABS & SEARCH BAR ================= */}
      <div className="orders-toolbar-panel">
        <div className="orders-filter-row">
          {/* Status Tabs */}
          <div className="orders-tabs-wrapper">
            {[
              { id: "All", label: "All Orders", count: orders.length },
              {
                id: "Pending",
                label: "Pending",
                count: orders.filter((o) => {
                  const s = (o.status || "").toLowerCase();
                  return s.includes("pend") || s.includes("open") || s.includes("claim");
                }).length,
              },
              {
                id: "In Kitchen",
                label: "In Kitchen",
                count: orders.filter((o) => {
                  const s = (o.status || "").toLowerCase();
                  return s.includes("kitchen") || s.includes("cook") || s.includes("prep");
                }).length,
              },
              {
                id: "Ready",
                label: "Ready",
                count: orders.filter((o) => {
                  const s = (o.status || "").toLowerCase();
                  return s.includes("ready") || s.includes("pickup") || s.includes("dispatch");
                }).length,
              },
              {
                id: "Delivered",
                label: "Delivered",
                count: orders.filter((o) => {
                  const s = (o.status || "").toLowerCase();
                  return (
                    s.includes("deliver") ||
                    s.includes("complete") ||
                    s.includes("closed") ||
                    s === "paid" ||
                    s === "settled"
                  );
                }).length,
              },
              {
                id: "Cancelled",
                label: "Cancelled",
                count: orders.filter((o) => (o.status || "").toLowerCase().includes("cancel")).length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`orders-tab-btn ${statusFilter === tab.id ? "active" : ""}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
                <span className="orders-tab-count">{tab.count}</span>
              </button>
            ))}
          </div>

          {/* Search & Payment Filter */}
          <div className="orders-search-inputs-group">
            <div className="orders-search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="orders-search-input"
                placeholder="Search by Order #, Customer, Table..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="orders-select-filter"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <option value="All">All Payments</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Online POS">Online POS</option>
            </select>
          </div>
        </div>
      </div>

      {/* ================= ORDERS TABLE ================= */}
      <div className="orders-table-card">
        <div className="overflow-x-auto">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order ID & Date</th>
                <th>Customer & Table</th>
                <th>Order Items</th>
                <th className="text-right">Total Amount</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-muted-foreground">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2 text-blue-600" />
                    <span>Loading live orders from server...</span>
                  </td>
                </tr>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((ord) => {
                  const s = (ord.status || "").toLowerCase();
                  const isKitchen = s.includes("kitchen");
                  const isReady = s.includes("ready");
                  const isDelivered = s.includes("deliver") || s.includes("complete");
                  const isCancelled = s.includes("cancel");
                  const statusClass = isDelivered
                    ? "status-delivered"
                    : isReady
                      ? "status-ready"
                      : isKitchen
                        ? "status-kitchen"
                        : isCancelled
                          ? "status-cancelled"
                          : "status-pending";

                  const itemCount = (ord.order_items || []).reduce(
                    (sum, it) => sum + (it.quantity || 1),
                    0,
                  );
                  const itemsSnippet = (ord.order_items || [])
                    .map((it) => `${it.product?.name || "Dish"} × ${it.quantity}`)
                    .join(", ");

                  return (
                    <tr key={ord.id}>
                      {/* Order ID & Date */}
                      <td>
                        <div className="order-id-cell">
                          <button
                            type="button"
                            className="order-id-btn"
                            onClick={() => setSelectedOrder(ord)}
                          >
                            #{ord.order_number}
                          </button>
                          <span className="order-date-text">
                            {new Date(ord.created_at || Date.now()).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Customer & Destination */}
                      <td>
                        <div className="order-customer-cell">
                          <div className="customer-avatar-circle">
                            {(ord.customer_name || "G")[0]?.toUpperCase() || "G"}
                          </div>
                          <div className="customer-meta">
                            <span className="customer-name-text">
                              {ord.customer_name || "Walk-In Guest"}
                            </span>
                            <span className="customer-sub-text">
                              <span className="destination-tag">
                                {ord.table_number || "Dine-In"}
                              </span>
                              {ord.customer_phone && <span>• {ord.customer_phone}</span>}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Order Items */}
                      <td>
                        <div className="order-items-preview">
                          <span className="order-items-summary-badge">
                            {itemCount} {itemCount === 1 ? "item" : "items"}
                          </span>
                          <span className="order-items-snippet" title={itemsSnippet}>
                            {itemsSnippet || "No items registered"}
                          </span>
                        </div>
                      </td>

                      {/* Amount & Payment */}
                      <td className="text-right">
                        <div className="order-amount-cell">
                          <span className="order-amount-val">
                            PKR {Number(ord.grand_total || 0).toLocaleString()}
                          </span>
                          <span className="payment-method-chip">
                            {ord.payment_method || "Cash"}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`status-pill ${statusClass}`}>
                          <span className="status-dot" />
                          {ord.status || "Pending"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="text-right">
                        <div className="order-row-actions">
                          <button
                            type="button"
                            className="order-view-btn"
                            onClick={() => setSelectedOrder(ord)}
                            title="Open ShopZen Order Detail"
                          >
                            <Eye size={13} /> View Detail
                          </button>

                          <button
                            type="button"
                            className="modal-icon-btn text-rose-500 hover:text-rose-700"
                            onClick={() => handleDeleteOrderClick(ord)}
                            title="Delete Order"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ShoppingCart size={36} className="text-slate-300 stroke-[1.5]" />
                      <p className="font-semibold text-base text-foreground">
                        No orders matching your filter
                      </p>
                      <span className="text-xs text-muted-foreground max-w-sm">
                        Try clearing search query or refreshing to view new live orders.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================
          SHOPZEN ORDER DETAIL MODAL / DRAWER
          Inspired by Filllo Dribbble Shot
          ============================================================ */}
      {selectedOrder && (
        <div className="shopzen-modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="shopzen-modal-container" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="shopzen-modal-header">
              <div className="modal-header-left">
                <h3 className="modal-order-number">Order #{selectedOrder.order_number}</h3>
                <span
                  className={`status-pill ${
                    selectedOrder.status.toLowerCase().includes("deliver")
                      ? "status-delivered"
                      : selectedOrder.status.toLowerCase().includes("ready")
                        ? "status-ready"
                        : selectedOrder.status.toLowerCase().includes("kitchen")
                          ? "status-kitchen"
                          : selectedOrder.status.toLowerCase().includes("cancel")
                            ? "status-cancelled"
                            : "status-pending"
                  }`}
                >
                  <span className="status-dot" />
                  {selectedOrder.status}
                </span>
              </div>

              <div className="modal-header-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePrintReceipt(selectedOrder)}
                  className="gap-1.5"
                >
                  <Printer size={14} /> Print Receipt
                </Button>
                <button
                  type="button"
                  className="modal-icon-btn"
                  onClick={() => setSelectedOrder(null)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="shopzen-modal-body">
              {/* Stepper Timeline */}
              <div className="shopzen-stepper-wrap">
                <div className="shopzen-stepper-title">Fulfillment Progress Tracker</div>
                <div className="shopzen-stepper">
                  {[
                    { step: 0, label: "Order Placed" },
                    { step: 1, label: "Confirmed" },
                    { step: 2, label: "In Kitchen" },
                    { step: 3, label: "Ready for Pickup" },
                    { step: 4, label: "Delivered" },
                  ].map((st) => {
                    const currentIdx = getTimelineStepIndex(selectedOrder.status);
                    const isDone = currentIdx >= st.step;
                    const isCurrent = currentIdx === st.step;
                    return (
                      <div
                        key={st.step}
                        className={`stepper-step ${isDone ? "completed" : ""} ${isCurrent ? "active" : ""}`}
                      >
                        <div className="stepper-node">
                          {isDone ? <Check size={13} strokeWidth={3} /> : st.step + 1}
                        </div>
                        <span className="stepper-label">{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2-Column Split Details */}
              <div className="shopzen-detail-grid">
                {/* Left Column: Customer Info & Items List */}
                <div className="flex flex-col gap-4">
                  {/* Customer Info Card */}
                  <div className="shopzen-sub-card">
                    <span className="sub-card-title">
                      <User size={14} /> Customer & Destination
                    </span>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground block font-medium">
                          Customer Name
                        </span>
                        <strong className="text-foreground text-sm">
                          {selectedOrder.customer_name || "Walk-In"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">
                          Table / Channel
                        </span>
                        <strong className="text-foreground text-sm">
                          {selectedOrder.table_number || "Dine-In"}
                        </strong>
                      </div>
                      {selectedOrder.customer_phone && (
                        <div>
                          <span className="text-muted-foreground block font-medium">
                            Phone Number
                          </span>
                          <span className="text-foreground">{selectedOrder.customer_phone}</span>
                        </div>
                      )}
                      {selectedOrder.delivery_address && (
                        <div>
                          <span className="text-muted-foreground block font-medium">
                            Delivery Address
                          </span>
                          <span className="text-foreground">{selectedOrder.delivery_address}</span>
                        </div>
                      )}
                    </div>
                    {selectedOrder.notes && (
                      <div className="mt-1 pt-2 border-t border-border text-xs">
                        <span className="text-muted-foreground font-semibold block">
                          Kitchen Special Notes:
                        </span>
                        <span className="italic text-foreground">{selectedOrder.notes}</span>
                      </div>
                    )}
                  </div>

                  {/* Itemized Products Card */}
                  <div className="shopzen-sub-card">
                    <span className="sub-card-title">
                      <Utensils size={14} /> Ordered Dishes (
                      {selectedOrder.order_items?.length || 0})
                    </span>
                    <table className="shopzen-items-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Qty</th>
                          <th>Unit Price</th>
                          <th className="text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedOrder.order_items || []).map((it) => (
                          <tr key={it.id}>
                            <td>
                              <div className="item-thumb-row">
                                <img
                                  src={
                                    it.product?.image_url ||
                                    getOnlineAiFoodPhoto(
                                      it.product?.name || "Dish",
                                      it.product?.category?.name,
                                    )
                                  }
                                  alt={it.product?.name || "Product"}
                                  className="item-thumb-img"
                                />
                                <div className="item-details-wrap">
                                  <h4>{it.product?.name || "Dish"}</h4>
                                  <span>{it.product?.category?.name || "Main Menu"}</span>
                                </div>
                              </div>
                            </td>
                            <td>×{it.quantity}</td>
                            <td>PKR {Number(it.unit_price).toLocaleString()}</td>
                            <td className="text-right font-bold text-foreground">
                              PKR {(Number(it.unit_price) * it.quantity).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Column: Financial Breakdown & Status Controller */}
                <div className="flex flex-col gap-4">
                  <div className="shopzen-sub-card">
                    <span className="sub-card-title">
                      <CreditCard size={14} /> Payment Breakdown
                    </span>
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="receipt-line">
                        <span>Items Subtotal</span>
                        <span>PKR {Number(selectedOrder.subtotal || 0).toLocaleString()}</span>
                      </div>
                      <div className="receipt-line">
                        <span>Tax / GST (5%)</span>
                        <span>PKR {Number(selectedOrder.tax || 0).toLocaleString()}</span>
                      </div>
                      {Number(selectedOrder.delivery_fee) > 0 && (
                        <div className="receipt-line">
                          <span>Delivery Fee</span>
                          <span>PKR {Number(selectedOrder.delivery_fee).toLocaleString()}</span>
                        </div>
                      )}
                      {Number(selectedOrder.discount) > 0 && (
                        <div className="receipt-line discount">
                          <span>Special Discount</span>
                          <span>-PKR {Number(selectedOrder.discount).toLocaleString()}</span>
                        </div>
                      )}
                      <div className="receipt-line grand">
                        <span>Grand Total</span>
                        <span className="text-blue-600 dark:text-blue-400">
                          PKR {Number(selectedOrder.grand_total || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs">
                        <span className="text-muted-foreground font-semibold">Payment Mode:</span>
                        <span className="font-bold text-foreground bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                          {selectedOrder.payment_method}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Order Metadata */}
                  <div className="shopzen-sub-card text-xs">
                    <span className="sub-card-title">
                      <FileText size={14} /> Audit & Timestamps
                    </span>
                    <div className="flex flex-col gap-1.5 text-muted-foreground">
                      <div>
                        Created:{" "}
                        <b className="text-foreground">
                          {new Date(selectedOrder.created_at || Date.now()).toLocaleString()}
                        </b>
                      </div>
                      <div>
                        Status: <b className="text-foreground">{selectedOrder.status}</b>
                      </div>
                      <div>
                        Terminal: <b className="text-foreground">Multani POS Master Terminal</b>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer with Live Status Updater */}
            <div className="shopzen-modal-footer">
              <div className="status-change-control">
                <span className="text-xs font-semibold text-muted-foreground">Update Status:</span>
                <select
                  className="status-change-select"
                  value={selectedOrder.status}
                  disabled={isUpdatingStatus}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Kitchen">In Kitchen</option>
                  <option value="Ready">Ready</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                {isUpdatingStatus && <Loader2 size={14} className="animate-spin text-blue-600" />}
              </div>

              <Button variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>
                Close Details
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          QUICK "+ NEW ORDER" MODAL
          ============================================================ */}
      {isCreateModalOpen && (
        <div className="shopzen-modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div className="shopzen-modal-container !max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="shopzen-modal-header">
              <h3 className="modal-order-number">+ Create New Live Order</h3>
              <button
                type="button"
                className="modal-icon-btn"
                onClick={() => setIsCreateModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className="flex flex-col">
              <div className="shopzen-modal-body !gap-4">
                {/* Customer Details Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      className="orders-search-input !pl-3"
                      placeholder="e.g. Asad Rauf"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Table / Destination
                    </label>
                    <input
                      type="text"
                      className="orders-search-input !pl-3"
                      placeholder="e.g. Table 5 or Takeaway"
                      value={newTable}
                      onChange={(e) => setNewTable(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      className="orders-search-input !pl-3"
                      placeholder="+92 300 1234567"
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Payment Method
                    </label>
                    <select
                      className="orders-select-filter w-full"
                      value={newPaymentMethod}
                      onChange={(e) => setNewPaymentMethod(e.target.value)}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card">Credit / Debit Card</option>
                      <option value="Online POS">Online POS</option>
                    </select>
                  </div>
                </div>

                {/* Dish Picker */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Select Dishes to Order <span className="text-rose-500">*</span>
                  </label>
                  <div className="border border-border rounded-xl p-3 max-h-48 overflow-y-auto flex flex-col gap-2 bg-background">
                    {products.map((prod) => {
                      const item = newOrderItems.find((x) => x.productId === prod.id);
                      const qty = item?.quantity || 0;
                      return (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-card border border-border/60 hover:border-blue-400 transition-colors"
                        >
                          <div>
                            <strong className="text-xs text-foreground block">{prod.name}</strong>
                            <span className="text-[11px] text-muted-foreground">
                              PKR {Number(prod.price).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="w-6 h-6 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs"
                              onClick={() => {
                                if (qty <= 1) {
                                  setNewOrderItems(
                                    newOrderItems.filter((x) => x.productId !== prod.id),
                                  );
                                } else {
                                  setNewOrderItems(
                                    newOrderItems.map((x) =>
                                      x.productId === prod.id
                                        ? { ...x, quantity: x.quantity - 1 }
                                        : x,
                                    ),
                                  );
                                }
                              }}
                            >
                              -
                            </button>
                            <span className="w-6 text-center text-xs font-bold">{qty}</span>
                            <button
                              type="button"
                              className="w-6 h-6 rounded bg-blue-600 text-white flex items-center justify-center font-bold text-xs"
                              onClick={() => {
                                if (qty === 0) {
                                  setNewOrderItems([
                                    ...newOrderItems,
                                    { productId: prod.id, quantity: 1 },
                                  ]);
                                } else {
                                  setNewOrderItems(
                                    newOrderItems.map((x) =>
                                      x.productId === prod.id
                                        ? { ...x, quantity: x.quantity + 1 }
                                        : x,
                                    ),
                                  );
                                }
                              }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Special Instructions / Notes
                  </label>
                  <textarea
                    className="orders-search-input !pl-3 h-16 resize-none"
                    placeholder="e.g. Less oil, extra cutlery..."
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="shopzen-modal-footer">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  disabled={isSubmittingOrder || newOrderItems.length === 0}
                >
                  {isSubmittingOrder ? (
                    <>
                      <Loader2 size={14} className="animate-spin mr-1.5" /> Submitting...
                    </>
                  ) : (
                    "Place Live Order"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          DELETE ORDER CONFIRMATION MODAL (Replaces native browser alert)
          ============================================================ */}
      {orderToDelete && typeof document !== "undefined" && createPortal(
        <div
          className="shopzen-modal-backdrop"
          onClick={() => !isDeletingOrder && setOrderToDelete(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="shopzen-modal-container !max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="shopzen-modal-header !border-b border-rose-500/20 bg-rose-500/5">
              <div className="modal-header-left flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0 shadow-sm">
                  <Trash2 size={19} />
                </div>
                <div>
                  <h3 className="modal-order-number text-rose-600 dark:text-rose-400 font-bold text-base">
                    Delete Order #{orderToDelete.order_number || orderToDelete.id}
                  </h3>
                  <span className="text-xs text-muted-foreground font-medium">
                    Permanent Record Removal
                  </span>
                </div>
              </div>

              <div className="modal-header-actions">
                <button
                  type="button"
                  className="modal-icon-btn"
                  onClick={() => !isDeletingOrder && setOrderToDelete(null)}
                  title="Close Dialog"
                  disabled={isDeletingOrder}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-left">
              <p className="text-sm text-foreground/90 leading-relaxed">
                Are you sure you want to delete order{" "}
                <strong className="text-foreground font-semibold">
                  #{orderToDelete.order_number || orderToDelete.id}
                </strong>
                ? This will permanently remove the order for{" "}
                <strong className="text-foreground">
                  {orderToDelete.customer_name || "Walk-in Guest"}
                </strong>{" "}
                ({orderToDelete.table_number ? `Table ${orderToDelete.table_number}` : "Takeaway"}) with
                total amount{" "}
                <strong className="text-rose-600 dark:text-rose-400 font-bold">
                  PKR {Number(orderToDelete.grand_total || 0).toLocaleString()}
                </strong>
                .
              </p>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>
                  <strong>Notice:</strong> This order will be permanently erased from your database and cannot be recovered.
                </span>
              </div>
            </div>

            {/* Modal Footer with Two Buttons with Icons */}
            <div className="shopzen-modal-footer flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-border">
              <Button
                type="button"
                variant="outline"
                className="gap-2 text-xs font-semibold px-4 h-9"
                onClick={() => setOrderToDelete(null)}
                disabled={isDeletingOrder}
              >
                <X size={14} className="text-slate-500" />
                <span>Cancel</span>
              </Button>

              <Button
                type="button"
                className="gap-2 text-xs font-semibold px-4 h-9 bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/25"
                onClick={handleConfirmDeleteOrder}
                disabled={isDeletingOrder}
              >
                {isDeletingOrder ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Check size={14} />
                    <span>OK</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export default OrdersPage;
