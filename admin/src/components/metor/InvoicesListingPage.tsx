import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Receipt,
  Search,
  Plus,
  Download,
  Printer,
  Eye,
  Trash2,
  CheckCircle2,
  Clock,
  RotateCcw,
  CreditCard,
  Banknote,
  Smartphone,
  Building2,
  Utensils,
  ShoppingBag,
  Bike,
  User,
  X,
  Check,
  Percent,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Invoice, InvoiceItem, formatPKR, orderToInvoice } from "@/lib/metor/invoicesData";
import { supabase } from "@/lib/supabase";
import { api, ApiOrder, ApiEmployee } from "@/lib/api";
import "./InvoicesListingPage.css";

export function InvoicesListingPage() {
  const navigate = useNavigate();

  // Real Database State
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [selectedOrderType, setSelectedOrderType] = useState<string>("All");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("All");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("All");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Thermal Slip Modal State
  const [slipModalOpen, setSlipModalOpen] = useState(false);
  const [activeSlipInvoice, setActiveSlipInvoice] = useState<Invoice | null>(null);

  // Delete Order Confirmation Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  // Create Invoice Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newOrderType, setNewOrderType] = useState<"Dine-In" | "Takeaway" | "Delivery">("Dine-In");
  const [newTable, setNewTable] = useState("Table 5");
  const [newPaymentMethod, setNewPaymentMethod] = useState<"Cash" | "Credit Card" | "UPI / QR">("Cash");
  const [newCashier, setNewCashier] = useState("");
  const [newItemName, setNewItemName] = useState("Italian Burrata Pizza 12-Inch");
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState(2400);

  /**
   * Load real data from Supabase and Backend API in parallel
   */
  const loadRealData = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      // 1. Parallel fetch orders from Supabase & Backend API
      const supaOrdersPromise = (async () => {
        try {
          const { data, error } = await supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false });
          if (!error && Array.isArray(data)) return data;
        } catch {
          // ignore
        }
        return [];
      })();

      const supaEmployeesPromise = (async () => {
        try {
          const { data, error } = await supabase
            .from("employees")
            .select("*")
            .order("id", { ascending: true });
          if (!error && Array.isArray(data)) return data;
        } catch {
          // ignore
        }
        return [];
      })();

      const backendOrdersPromise = (async () => {
        try {
          const res = await api.getOrders();
          return Array.isArray(res) ? res : [];
        } catch {
          return [];
        }
      })();

      const backendEmployeesPromise = (async () => {
        try {
          const res = await api.getEmployees();
          return Array.isArray(res) ? res : [];
        } catch {
          return [];
        }
      })();

      const [supaOrders, supaEmployees, backendOrders, backendEmployees] = await Promise.all([
        supaOrdersPromise,
        supaEmployeesPromise,
        backendOrdersPromise,
        backendEmployeesPromise,
      ]);

      // Merge employees
      const mergedEmployeesMap = new Map<string, any>();
      (supaEmployees || []).forEach((e: any) => {
        mergedEmployeesMap.set(String(e.id), e);
      });
      (backendEmployees || []).forEach((e: any) => {
        const key = String(e.id);
        if (!mergedEmployeesMap.has(key)) {
          mergedEmployeesMap.set(key, e);
        } else {
          mergedEmployeesMap.set(key, { ...mergedEmployeesMap.get(key), ...e });
        }
      });
      const resolvedEmployees = Array.from(mergedEmployeesMap.values());
      setEmployees(resolvedEmployees);

      // Default new cashier to first available cashier or employee
      if (!newCashier && resolvedEmployees.length > 0) {
        const firstCashier = resolvedEmployees.find((e) =>
          (e.role || "").toLowerCase().includes("cashier")
        );
        setNewCashier(firstCashier ? firstCashier.name : resolvedEmployees[0].name);
      }

      // Merge orders (deduplicate by order_number or id)
      const mergedOrdersMap = new Map<string, any>();
      (supaOrders || []).forEach((o: any) => {
        const key = String(o.order_number || o.id);
        mergedOrdersMap.set(key, o);
      });
      (backendOrders || []).forEach((o: any) => {
        const key = String(o.order_number || o.id);
        if (!mergedOrdersMap.has(key)) {
          mergedOrdersMap.set(key, o);
        } else {
          mergedOrdersMap.set(key, { ...mergedOrdersMap.get(key), ...o });
        }
      });

      const rawOrders = Array.from(mergedOrdersMap.values());
      // Sort orders descending by created_at / id
      rawOrders.sort((a, b) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return dateB - dateA || Number(b.id || 0) - Number(a.id || 0);
      });

      // Transform raw orders into typed Invoices with full employee attribution
      const realInvoices = rawOrders.map((ord) => orderToInvoice(ord, resolvedEmployees));
      setInvoices(realInvoices);
    } catch (err) {
      console.error("Error loading real invoices data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [newCashier]);

  // Initial load
  useEffect(() => {
    loadRealData();
  }, [loadRealData]);

  // Supabase Realtime and window broadcast listener
  useEffect(() => {
    const handleSync = () => loadRealData(true);
    window.addEventListener("multani_orders_updated", handleSync);
    window.addEventListener("multani_settlement_updated", handleSync);

    const channel = supabase
      .channel("invoices_page_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => handleSync()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "employees" },
        () => handleSync()
      )
      .subscribe();

    return () => {
      window.removeEventListener("multani_orders_updated", handleSync);
      window.removeEventListener("multani_settlement_updated", handleSync);
      supabase.removeChannel(channel);
    };
  }, [loadRealData]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.tokenNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q) ||
        inv.cashierName.toLowerCase().includes(q) ||
        (inv.employeeCode && inv.employeeCode.toLowerCase().includes(q)) ||
        (inv.tableNumber && inv.tableNumber.toLowerCase().includes(q)) ||
        inv.items.some((i) => i.name.toLowerCase().includes(q));

      const matchesStatus = selectedStatus === "All" || inv.paymentStatus === selectedStatus;
      const matchesOrderType = selectedOrderType === "All" || inv.orderType === selectedOrderType;
      const matchesMethod = selectedPaymentMethod === "All" || inv.paymentMethod === selectedPaymentMethod;

      const matchesEmployee =
        selectedEmployee === "All" ||
        inv.cashierName.toLowerCase() === selectedEmployee.toLowerCase() ||
        String(inv.employeeId || "") === selectedEmployee ||
        (inv.employeeCode && inv.employeeCode.toLowerCase() === selectedEmployee.toLowerCase());

      return matchesSearch && matchesStatus && matchesOrderType && matchesMethod && matchesEmployee;
    });
  }, [invoices, searchTerm, selectedStatus, selectedOrderType, selectedPaymentMethod, selectedEmployee]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage) || 1;
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredInvoices.slice(start, start + itemsPerPage);
  }, [filteredInvoices, currentPage]);

  // Top KPI Metric Calculations
  const totalBilledAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  }, [invoices]);

  const paidInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.paymentStatus === "Paid");
  }, [invoices]);

  const paidAmount = useMemo(() => {
    return paidInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  }, [paidInvoices]);

  const pendingInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.paymentStatus === "Pending");
  }, [invoices]);

  const pendingAmount = useMemo(() => {
    return pendingInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  }, [pendingInvoices]);

  const refundedInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.paymentStatus === "Refunded");
  }, [invoices]);

  const refundedAmount = useMemo(() => {
    return refundedInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  }, [refundedInvoices]);

  // Distinct Employees who have invoices
  const invoiceEmployees = useMemo(() => {
    const empMap = new Map<string, { name: string; role: string; count: number }>();
    invoices.forEach((inv) => {
      const name = inv.cashierName || "Counter Express";
      if (!empMap.has(name)) {
        const found = employees.find((e) => e.name.toLowerCase() === name.toLowerCase());
        empMap.set(name, {
          name,
          role: found?.role || inv.serverName || "Staff",
          count: 1,
        });
      } else {
        empMap.get(name)!.count += 1;
      }
    });
    return Array.from(empMap.values());
  }, [invoices, employees]);

  // Color generator for avatar initials
  const getAvatarGradient = (name: string) => {
    const gradients = [
      "linear-gradient(135deg, #4f46e5, #7c3aed)",
      "linear-gradient(135deg, #059669, #10b981)",
      "linear-gradient(135deg, #d97706, #f59e0b)",
      "linear-gradient(135deg, #0284c7, #38bdf8)",
      "linear-gradient(135deg, #db2777, #f43f5e)",
      "linear-gradient(135deg, #7c2d12, #ea580c)",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  // Status badge renderer
  const renderStatusBadge = (status: Invoice["paymentStatus"]) => {
    switch (status) {
      case "Paid":
        return (
          <span className="inv-badge inv-badge-paid">
            <CheckCircle2 size={12} className="inline mr-1" />
            Paid
          </span>
        );
      case "Pending":
        return (
          <span className="inv-badge inv-badge-pending">
            <Clock size={12} className="inline mr-1" />
            Pending
          </span>
        );
      case "Refunded":
        return (
          <span className="inv-badge inv-badge-refunded">
            <RotateCcw size={12} className="inline mr-1" />
            Refunded
          </span>
        );
      case "Partially Paid":
        return (
          <span className="inv-badge inv-badge-partial">
            <Percent size={12} className="inline mr-1" />
            Partial
          </span>
        );
    }
  };

  // Order type badge renderer
  const renderOrderTypeBadge = (inv: Invoice) => {
    switch (inv.orderType) {
      case "Dine-In":
        return (
          <span className="inv-type-pill inv-type-dinein">
            <Utensils size={11} className="inline mr-1" />
            {inv.tableNumber
              ? inv.tableNumber.split(" ")[0] + " " + (inv.tableNumber.split(" ")[1] || "")
              : "Dine-In"}
          </span>
        );
      case "Takeaway":
        return (
          <span className="inv-type-pill inv-type-takeaway">
            <ShoppingBag size={11} className="inline mr-1" />
            Takeaway
          </span>
        );
      case "Delivery":
        return (
          <span className="inv-type-pill inv-type-delivery">
            <Bike size={11} className="inline mr-1" />
            Delivery
          </span>
        );
      case "Catering":
        return (
          <span className="inv-type-pill inv-type-catering">
            <Building2 size={11} className="inline mr-1" />
            Catering
          </span>
        );
    }
  };

  // Payment method badge renderer
  const renderPaymentMethodIcon = (method: Invoice["paymentMethod"]) => {
    switch (method) {
      case "Cash":
        return (
          <span className="inv-tender-chip">
            <Banknote size={13} className="text-emerald-500" />
            Cash
          </span>
        );
      case "Credit Card":
      case "Debit Card":
        return (
          <span className="inv-tender-chip">
            <CreditCard size={13} className="text-blue-500" />
            {method}
          </span>
        );
      case "UPI / QR":
        return (
          <span className="inv-tender-chip">
            <Smartphone size={13} className="text-amber-500" />
            UPI / QR
          </span>
        );
      case "Online Bank":
        return (
          <span className="inv-tender-chip">
            <Building2 size={13} className="text-purple-500" />
            Bank Transfer
          </span>
        );
    }
  };

  // Handler: Status toggle (Syncs with Supabase & Backend)
  const handleToggleStatus = async (id: string) => {
    const targetInv = invoices.find((inv) => inv.id === id);
    if (!targetInv) return;

    const nextPaymentStatus = targetInv.paymentStatus === "Paid" ? "Pending" : "Paid";
    const nextOrderStatus = nextPaymentStatus === "Paid" ? "Delivered" : "In Kitchen";

    // Optimistic UI update
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? {
              ...inv,
              paymentStatus: nextPaymentStatus,
              amountPaid: nextPaymentStatus === "Paid" ? inv.grandTotal : 0,
            }
          : inv
      )
    );

    try {
      // 1. Update in Supabase
      const numId = Number(id);
      if (!isNaN(numId)) {
        await supabase
          .from("orders")
          .update({
            status: nextOrderStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", numId);
      }

      // 2. Update in Backend API
      if (!isNaN(numId)) {
        api.updateOrderStatus(numId, nextOrderStatus).catch(() => {});
      }

      // 3. Notify app components
      window.dispatchEvent(new CustomEvent("multani_orders_updated"));
      toast.success(`Invoice ${targetInv.invoiceNumber} status set to ${nextPaymentStatus}`);
    } catch (err) {
      console.error("Error toggling invoice status:", err);
      toast.error("Failed to update status on server");
      loadRealData(true);
    }
  };

  // Handler: Prompt Delete Order Modal
  const handlePromptDelete = (inv: Invoice) => {
    setInvoiceToDelete(inv);
    setDeleteModalOpen(true);
  };

  // Handler: Confirm Void & Delete Order (Syncs with Supabase)
  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) return;
    const invNum = invoiceToDelete.invoiceNumber;
    const targetId = invoiceToDelete.id;

    // Optimistic UI - remove from state so it immediately disappears and does not show
    setInvoices((prev) => prev.filter((inv) => inv.id !== targetId && inv.invoiceNumber !== invNum));
    setDeleteModalOpen(false);
    setInvoiceToDelete(null);

    try {
      const numId = Number(targetId);
      if (!isNaN(numId)) {
        // Permanently delete from Supabase orders & all child associations
        await supabase.from("order_items").delete().eq("order_id", numId);
        await supabase.from("order_cashiers").delete().eq("order_id", numId);
        await supabase.from("orders").delete().eq("id", numId);

        // Delete from backend API
        api.deleteOrder(numId).catch(() => {});
      }

      // Clear session dashboard & orders caches
      sessionStorage.removeItem("multani_dashboard_orders");
      sessionStorage.removeItem("multani_dashboard_metrics");

      // Broadcast event so Employee Management & Orders recalculate instantly
      window.dispatchEvent(new CustomEvent("multani_orders_updated"));
      toast.success(`Invoice ${invNum} deleted and removed from employee records`);
    } catch (err) {
      console.error("Error deleting invoice:", err);
      toast.error("Failed to delete invoice from database");
      loadRealData(true);
    }
  };

  // Handler: Open Thermal Slip Preview
  const handleOpenSlip = (inv: Invoice) => {
    setActiveSlipInvoice(inv);
    setSlipModalOpen(true);
  };

  // Handler: Export CSV of Real Data
  const handleExportCSV = () => {
    const headers = [
      "Invoice #",
      "Token",
      "Order Type",
      "Customer Name",
      "Phone",
      "Date",
      "Time",
      "Cashier / Employee",
      "Terminal",
      "Payment Method",
      "Status",
      "Subtotal (PKR)",
      "Discount (PKR)",
      "Tax 16% (PKR)",
      "Grand Total (PKR)",
    ];

    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.tokenNumber,
      inv.orderType,
      `"${inv.customerName}"`,
      `"${inv.customerPhone}"`,
      inv.date,
      inv.time,
      `"${inv.cashierName}${inv.employeeCode ? ` (${inv.employeeCode})` : ""}"`,
      `"${inv.posTerminal}"`,
      inv.paymentMethod,
      inv.paymentStatus,
      inv.subtotal.toFixed(2),
      inv.discountAmount.toFixed(2),
      inv.taxAmount.toFixed(2),
      inv.grandTotal.toFixed(2),
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `restaurant_real_invoices_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Real employee invoices exported to CSV successfully");
  };

  // Handler: Create Invoice Form Submit (Inserts real order into Supabase)
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim()) {
      toast.error("Please enter customer name");
      return;
    }

    const sub = newItemPrice * newItemQty;
    const tax = Math.round(sub * 0.16);
    const deliveryFee = newOrderType === "Delivery" ? 150 : 0;
    const grand = sub + tax + deliveryFee;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const newOrderNumber = `ORD-${randomSuffix}`;

    const cashierObj = employees.find((emp) => emp.name === newCashier) || employees[0];
    const cashierLabel = cashierObj ? cashierObj.name : newCashier || "Billing Counter";
    const cashierIdVal = cashierObj ? cashierObj.id : undefined;

    const newOrderPayload: any = {
      order_number: newOrderNumber,
      customer_name: newCustomerName.trim(),
      customer_phone: newCustomerPhone.trim() || "+92 300 0000000",
      table_number: newOrderType === "Dine-In" ? newTable : newOrderType,
      subtotal: sub,
      tax: tax,
      discount: 0,
      delivery_fee: deliveryFee,
      grand_total: grand,
      payment_method: newPaymentMethod === "Cash" ? "COD" : newPaymentMethod,
      status: "Completed",
      notes: `[Cashier: ${cashierLabel}] Fresh order punched via Invoices Manager • 1x ${newItemName} (Qty: ${newItemQty})`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const { data, error } = await supabase
        .from("orders")
        .insert([newOrderPayload])
        .select()
        .single();

      if (error) {
        throw error;
      }

      // If order_items table is accessible, optionally link order item
      if (data && data.id) {
        try {
          await supabase.from("order_items").insert([
            {
              order_id: data.id,
              name: newItemName,
              quantity: newItemQty,
              unit_price: newItemPrice,
              total_price: sub,
            },
          ]);
        } catch {
          // ignore
        }
      }

      toast.success(`Invoice for ${newOrderNumber} created and recorded in database!`);
      setCreateModalOpen(false);
      setNewCustomerName("");
      setNewCustomerPhone("");

      // Trigger sync across all open pages
      window.dispatchEvent(new CustomEvent("multani_orders_updated"));
      loadRealData(true);
    } catch (err: any) {
      console.error("Failed to create real invoice:", err);
      toast.error(`Database error: ${err.message || "Could not save invoice"}`);
    }
  };

  return (
    <div className="invoices-mgmt-container">
      {/* 1. TOP STATS OVERVIEW CARDS */}
      <div className="invoices-stats-grid">
        <div className="invoices-stat-card">
          <div className="invoices-stat-icon-wrap stat-icon-blue">
            <Receipt size={22} />
          </div>
          <div className="invoices-stat-info">
            <span className="invoices-stat-label">Total Invoices</span>
            <div className="invoices-stat-val">
              {loading ? "..." : invoices.length}
              <small className="invoices-stat-sub">({formatPKR(totalBilledAmount)})</small>
            </div>
          </div>
        </div>

        <div className="invoices-stat-card">
          <div className="invoices-stat-icon-wrap stat-icon-emerald">
            <CheckCircle2 size={22} />
          </div>
          <div className="invoices-stat-info">
            <span className="invoices-stat-label">Paid & Settled</span>
            <div className="invoices-stat-val">
              {loading ? "..." : paidInvoices.length}
              <small className="invoices-stat-sub">({formatPKR(paidAmount)})</small>
            </div>
          </div>
        </div>

        <div className="invoices-stat-card">
          <div className="invoices-stat-icon-wrap stat-icon-amber">
            <Clock size={22} />
          </div>
          <div className="invoices-stat-info">
            <span className="invoices-stat-label">Pending / Open Tabs</span>
            <div className="invoices-stat-val">
              {loading ? "..." : pendingInvoices.length}
              <small className="invoices-stat-sub">({formatPKR(pendingAmount)})</small>
            </div>
          </div>
        </div>

        <div className="invoices-stat-card">
          <div className="invoices-stat-icon-wrap stat-icon-rose">
            <RotateCcw size={22} />
          </div>
          <div className="invoices-stat-info">
            <span className="invoices-stat-label">Refunded / Voids</span>
            <div className="invoices-stat-val">
              {loading ? "..." : refundedInvoices.length}
              <small className="invoices-stat-sub">({formatPKR(refundedAmount)})</small>
            </div>
          </div>
        </div>
      </div>

      {/* 2. FILTER & ACTION TOOLBAR */}
      <div className="invoices-toolbar">
        <div className="invoices-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search by Invoice #, Token, Customer, Phone, Employee, or Table..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
          {searchTerm && (
            <button
              className="clear-search-btn"
              onClick={() => setSearchTerm("")}
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="invoices-toolbar-filters">
          {/* Employee Filter */}
          <div className="filter-select-wrap">
            <label>Employee:</label>
            <select
              value={selectedEmployee}
              onChange={(e) => {
                setSelectedEmployee(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Employees ({invoices.length})</option>
              {invoiceEmployees.map((emp) => (
                <option key={emp.name} value={emp.name}>
                  {emp.name} ({emp.count} {emp.count === 1 ? "inv" : "invs"})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="filter-select-wrap">
            <label>Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Statuses ({invoices.length})</option>
              <option value="Paid">Paid ({paidInvoices.length})</option>
              <option value="Pending">Pending ({pendingInvoices.length})</option>
              <option value="Refunded">Refunded ({refundedInvoices.length})</option>
            </select>
          </div>

          {/* Order Type Filter */}
          <div className="filter-select-wrap">
            <label>Type:</label>
            <select
              value={selectedOrderType}
              onChange={(e) => {
                setSelectedOrderType(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Types</option>
              <option value="Dine-In">Dine-In</option>
              <option value="Takeaway">Takeaway</option>
              <option value="Delivery">Delivery</option>
            </select>
          </div>

          {/* Payment Method Filter */}
          <div className="filter-select-wrap">
            <label>Tender:</label>
            <select
              value={selectedPaymentMethod}
              onChange={(e) => {
                setSelectedPaymentMethod(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Tenders</option>
              <option value="Cash">Cash / COD</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="UPI / QR">UPI / QR Code</option>
              <option value="Online Bank">Online Bank</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="invoices-toolbar-actions">
            <Button
              variant="outline"
              size="sm"
              className="export-btn cursor-pointer"
              disabled={refreshing}
              onClick={() => loadRealData()}
              title="Refresh live data from server"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              Sync
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="export-btn cursor-pointer"
              onClick={handleExportCSV}
              disabled={filteredInvoices.length === 0}
            >
              <Download size={15} />
              Export CSV
            </Button>

            <Button
              size="sm"
              className="create-btn cursor-pointer"
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus size={16} />
              New Invoice
            </Button>
          </div>
        </div>
      </div>

      {/* 3. INVOICES DATA TABLE */}
      <div className="invoices-table-card">
        <div className="invoices-table-wrap">
          <table className="invoices-table">
            <thead className="bg-slate-900 text-slate-200">
              <tr>
                <th className="bg-slate-900 text-slate-200">INVOICE & TOKEN</th>
                <th className="bg-slate-900 text-slate-200">CUSTOMER / GUEST</th>
                <th className="bg-slate-900 text-slate-200">DATE & TIME</th>
                <th className="bg-slate-900 text-slate-200">POS TERMINAL / EMPLOYEE</th>
                <th className="bg-slate-900 text-slate-200">ITEMS ORDERED</th>
                <th className="bg-slate-900 text-slate-200">SUBTOTAL & TAX</th>
                <th className="bg-slate-900 text-slate-200">GRAND TOTAL</th>
                <th className="bg-slate-900 text-slate-200">STATUS & TENDER</th>
                <th className="text-right bg-slate-900 text-slate-200">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="invoices-empty-row py-12">
                    <Loader2 size={32} className="animate-spin text-primary inline mb-2" />
                    <p className="empty-title">Loading live employee invoices...</p>
                    <p className="empty-desc">Fetching authenticated restaurant receipts</p>
                  </td>
                </tr>
              ) : paginatedInvoices.length > 0 ? (
                paginatedInvoices.map((inv) => (
                  <tr key={inv.id} className="invoices-table-row">
                    {/* Invoice ID & Order Type */}
                    <td>
                      <div className="inv-code-block">
                        <Link
                          to="/invoice-details"
                          search={{ id: inv.id }}
                          className="inv-number-link"
                          title="Open full tax invoice folio"
                        >
                          <strong>{inv.invoiceNumber}</strong>
                        </Link>
                        <div className="inv-meta-sub">
                          <span className="inv-token-badge">{inv.tokenNumber}</span>
                          {renderOrderTypeBadge(inv)}
                        </div>
                      </div>
                    </td>

                    {/* Customer Info */}
                    <td>
                      <div className="inv-customer-cell">
                        <div
                          className="inv-customer-avatar"
                          style={{ background: getAvatarGradient(inv.customerName) }}
                        >
                          {getInitials(inv.customerName)}
                        </div>
                        <div className="inv-customer-details">
                          <div className="inv-customer-name">
                            {inv.customerName}
                            {inv.vipStatus && (
                              <span className="inv-vip-tag" title="VIP Guest">
                                ★ VIP
                              </span>
                            )}
                          </div>
                          <span className="inv-customer-phone">{inv.customerPhone}</span>
                        </div>
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td>
                      <div className="inv-datetime-cell">
                        <span className="inv-date">{inv.date}</span>
                        <span className="inv-time">
                          <Clock size={11} className="inline mr-1" />
                          {inv.time}
                        </span>
                      </div>
                    </td>

                    {/* POS Terminal & Employee */}
                    <td>
                      <div className="inv-terminal-cell">
                        <strong className="inv-cashier flex items-center gap-1">
                          <User size={12} className="text-primary inline shrink-0" />
                          {inv.cashierName}
                        </strong>
                        <span className="inv-terminal-tag">
                          {inv.employeeCode ? `${inv.employeeCode} • ` : ""}
                          {inv.posTerminal ? (inv.posTerminal.split("(")[0] || "").trim() : "POS Station"}
                        </span>
                      </div>
                    </td>

                    {/* Items Ordered */}
                    <td>
                      <div className="inv-items-cell">
                        <span className="inv-items-count">
                          {inv.items.reduce((s, i) => s + i.quantity, 0)} Items
                        </span>
                        <p
                          className="inv-items-preview"
                          title={inv.items.map((i) => `${i.name} (x${i.quantity})`).join(", ")}
                        >
                          {inv.items
                            .slice(0, 2)
                            .map((i) => i.name)
                            .join(", ")}
                          {inv.items.length > 2 && ` +${inv.items.length - 2} more`}
                        </p>
                      </div>
                    </td>

                    {/* Subtotal & Tax */}
                    <td>
                      <div className="inv-subtotal-cell">
                        <span className="inv-subtotal-val">{formatPKR(inv.subtotal)}</span>
                        <span className="inv-tax-sub">
                          {inv.deliveryFee && inv.deliveryFee > 0
                            ? `Fee: ${formatPKR(inv.deliveryFee)}`
                            : `Tax (16%): ${formatPKR(inv.taxAmount)}`}
                        </span>
                      </div>
                    </td>

                    {/* Grand Total */}
                    <td>
                      <div className="inv-grandtotal-cell">
                        <strong className="inv-grandtotal-val">{formatPKR(inv.grandTotal)}</strong>
                        {inv.discountAmount > 0 && (
                          <span className="inv-discount-sub">
                            -{formatPKR(inv.discountAmount)} Off
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status & Payment Method */}
                    <td>
                      <div className="inv-status-cell">
                        {renderStatusBadge(inv.paymentStatus)}
                        {renderPaymentMethodIcon(inv.paymentMethod)}
                      </div>
                    </td>

                    {/* Actions */}
                    <td>
                      <div className="inv-actions-cell">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="inv-act-btn inv-act-view"
                          title="View Full Invoice Folio"
                          asChild
                        >
                          <Link to="/invoice-details" search={{ id: inv.id }}>
                            <Eye size={15} />
                          </Link>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="inv-act-btn inv-act-print"
                          title="Print 80mm Thermal Receipt Slip"
                          onClick={() => handleOpenSlip(inv)}
                        >
                          <Printer size={15} />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="inv-act-btn inv-act-toggle"
                          title={inv.paymentStatus === "Paid" ? "Mark as Pending" : "Mark as Paid"}
                          onClick={() => handleToggleStatus(inv.id)}
                        >
                          {inv.paymentStatus === "Paid" ? (
                            <RotateCcw size={15} />
                          ) : (
                            <Check size={15} />
                          )}
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="inv-act-btn inv-act-del"
                          title="Void / Cancel Order"
                          onClick={() => handlePromptDelete(inv)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="invoices-empty-row">
                    <Receipt size={40} className="empty-icon" />
                    <p className="empty-title">No invoices found for this employee / filter</p>
                    <p className="empty-desc">
                      Try resetting your filters or creating a new invoice below.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedStatus("All");
                        setSelectedOrderType("All");
                        setSelectedPaymentMethod("All");
                        setSelectedEmployee("All");
                      }}
                    >
                      Reset All Filters
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. TABLE PAGINATION FOOTER */}
        <div className="invoices-pagination">
          <div className="invoices-pagination-info">
            Showing{" "}
            <strong>
              {filteredInvoices.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
            </strong>{" "}
            to <strong>{Math.min(currentPage * itemsPerPage, filteredInvoices.length)}</strong> of{" "}
            <strong>{filteredInvoices.length}</strong> real invoices
          </div>

          <div className="invoices-pagination-controls">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                className={`page-num-btn ${currentPage === page ? "active" : ""}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </Button>
            ))}

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* 5. MODAL: THERMAL POS RECEIPT SLIP PREVIEW (80mm) */}
      <Dialog open={slipModalOpen} onOpenChange={setSlipModalOpen}>
        <DialogContent className="thermal-slip-dialog">
          {activeSlipInvoice && (
            <div className="thermal-slip-wrap">
              <div className="thermal-slip-paper" id="printable-thermal-slip">
                <div className="slip-header">
                  <h2 className="slip-brand">MULTANI RESTAURANT & BBQ</h2>
                  <p className="slip-tagline">Authentic Cuisine & Live Grill</p>
                  <p className="slip-sub">Gulgasht Colony, Bosan Road, Multan</p>
                  <p className="slip-sub">PRA / STRN: 3274981-9</p>
                  <p className="slip-sub">Phone: +92 61 6524000</p>
                </div>

                <div className="slip-divider">================================</div>

                <div className="slip-meta-grid">
                  <div>
                    <span>INVOICE:</span>
                    <strong>{activeSlipInvoice.invoiceNumber}</strong>
                  </div>
                  <div>
                    <span>TOKEN:</span>
                    <strong>{activeSlipInvoice.tokenNumber}</strong>
                  </div>
                  <div>
                    <span>DATE:</span>
                    <span>
                      {activeSlipInvoice.date} {activeSlipInvoice.time}
                    </span>
                  </div>
                  <div>
                    <span>TYPE:</span>
                    <span>
                      {activeSlipInvoice.orderType}{" "}
                      {activeSlipInvoice.tableNumber ? `(${activeSlipInvoice.tableNumber})` : ""}
                    </span>
                  </div>
                  <div>
                    <span>EMPLOYEE:</span>
                    <span>
                      {activeSlipInvoice.cashierName}
                      {activeSlipInvoice.employeeCode ? ` (${activeSlipInvoice.employeeCode})` : ""}
                    </span>
                  </div>
                  <div>
                    <span>GUEST:</span>
                    <span>{activeSlipInvoice.customerName}</span>
                  </div>
                </div>

                <div className="slip-divider">--------------------------------</div>

                <div className="slip-items-table">
                  <div className="slip-items-head">
                    <span>ITEM</span>
                    <span>QTY</span>
                    <span>PRICE</span>
                    <span>TOTAL</span>
                  </div>
                  {activeSlipInvoice.items.map((item, idx) => (
                    <div key={idx} className="slip-item-row">
                      <span className="slip-item-name">{item.name}</span>
                      <span className="slip-item-qty">{item.quantity}</span>
                      <span className="slip-item-price">{item.unitPrice}</span>
                      <span className="slip-item-total">{item.totalPrice}</span>
                    </div>
                  ))}
                </div>

                <div className="slip-divider">--------------------------------</div>

                <div className="slip-totals-block">
                  <div className="slip-tot-row">
                    <span>Subtotal:</span>
                    <span>PKR {activeSlipInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  {activeSlipInvoice.discountAmount > 0 && (
                    <div className="slip-tot-row discount">
                      <span>Discount:</span>
                      <span>-PKR {activeSlipInvoice.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {activeSlipInvoice.deliveryFee && activeSlipInvoice.deliveryFee > 0 && (
                    <div className="slip-tot-row">
                      <span>Delivery Surcharge:</span>
                      <span>PKR {activeSlipInvoice.deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  {activeSlipInvoice.taxAmount > 0 && (
                    <div className="slip-tot-row">
                      <span>PRA / GST (16%):</span>
                      <span>PKR {activeSlipInvoice.taxAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="slip-tot-row grand">
                    <strong>TOTAL PAYABLE:</strong>
                    <strong>PKR {activeSlipInvoice.grandTotal.toFixed(2)}</strong>
                  </div>
                  <div className="slip-tot-row">
                    <span>Tender Mode:</span>
                    <span>{activeSlipInvoice.paymentMethod}</span>
                  </div>
                  <div className="slip-tot-row">
                    <span>Payment Status:</span>
                    <strong className="uppercase">{activeSlipInvoice.paymentStatus}</strong>
                  </div>
                </div>

                <div className="slip-divider">================================</div>

                <div className="slip-footer">
                  <p>*** THANK YOU FOR VISITING ***</p>
                  <p>Computer Generated Guest Receipt</p>
                  <p>Follow us @multanirestaurant</p>
                  <div className="slip-barcode">|||||||| | ||||| |||| |||||| ||||||| |||</div>
                </div>
              </div>

              <div className="thermal-slip-actions">
                <Button
                  className="slip-print-btn cursor-pointer"
                  onClick={() => {
                    window.print();
                    toast.success("Printing 80mm thermal receipt slip...");
                  }}
                >
                  <Printer size={16} />
                  Print Receipt Slip
                </Button>
                <Button variant="outline" asChild onClick={() => setSlipModalOpen(false)}>
                  <Link to="/invoice-details" search={{ id: activeSlipInvoice.id }}>
                    <Eye size={15} />
                    View A4 Tax Folio
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 6. MODAL: CREATE NEW INVOICE (Punches directly into Supabase orders) */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="create-invoice-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="text-primary" size={20} />
              Generate Authentic Restaurant Invoice
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateInvoice} className="create-invoice-form">
            <div className="create-inv-grid">
              <label className="create-field">
                <span>Customer / Guest Name *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Daniyal Ahmed"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                />
              </label>

              <label className="create-field">
                <span>Contact Phone</span>
                <input
                  type="text"
                  placeholder="e.g. +92 300 1234567"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                />
              </label>

              <label className="create-field">
                <span>Order Type</span>
                <select
                  value={newOrderType}
                  onChange={(e) => setNewOrderType(e.target.value as any)}
                >
                  <option value="Dine-In">Dine-In</option>
                  <option value="Takeaway">Takeaway</option>
                  <option value="Delivery">Delivery</option>
                </select>
              </label>

              {newOrderType === "Dine-In" && (
                <label className="create-field">
                  <span>Table Number</span>
                  <select value={newTable} onChange={(e) => setNewTable(e.target.value)}>
                    <option value="Table 1">Table 1 (Indoor)</option>
                    <option value="Table 5">Table 5 (Main Floor)</option>
                    <option value="Table 12">Table 12 (Window)</option>
                    <option value="Table 14">Table 14 (VIP Deck)</option>
                  </select>
                </label>
              )}

              <label className="create-field">
                <span>Employee on Shift</span>
                <select value={newCashier} onChange={(e) => setNewCashier(e.target.value)}>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>
                      {emp.name} ({emp.role || emp.department || "Staff"})
                    </option>
                  ))}
                  {employees.length === 0 && (
                    <option value="Billing Counter">Billing Counter</option>
                  )}
                </select>
              </label>

              <label className="create-field wide">
                <span>Dish / Item Name</span>
                <select
                  value={newItemName}
                  onChange={(e) => {
                    setNewItemName(e.target.value);
                    if (e.target.value.includes("Pizza")) setNewItemPrice(2400);
                    else if (e.target.value.includes("Burger")) setNewItemPrice(1450);
                    else if (e.target.value.includes("Steak")) setNewItemPrice(4200);
                    else if (e.target.value.includes("Pasta")) setNewItemPrice(1800);
                    else if (e.target.value.includes("Platter")) setNewItemPrice(2800);
                    else setNewItemPrice(850);
                  }}
                >
                  <option value="Italian Burrata Pizza 12-Inch">
                    Italian Burrata Pizza 12-Inch (PKR 2,400)
                  </option>
                  <option value="Gourmet Beef Smash Burger">
                    Gourmet Beef Smash Burger (PKR 1,450)
                  </option>
                  <option value="Prime Grilled Angus Ribeye Steak">
                    Prime Grilled Angus Ribeye Steak (PKR 4,200)
                  </option>
                  <option value="Pasta & Spaghetti Carbonara">
                    Pasta & Spaghetti Carbonara (PKR 1,800)
                  </option>
                  <option value="Multani Special BBQ Platter">
                    Multani Special BBQ Platter (PKR 2,800)
                  </option>
                  <option value="Chocolate Molten Lava Cake">
                    Chocolate Molten Lava Cake (PKR 850)
                  </option>
                </select>
              </label>

              <label className="create-field">
                <span>Quantity</span>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(Number(e.target.value))}
                />
              </label>

              <label className="create-field">
                <span>Unit Price (PKR)</span>
                <input
                  type="number"
                  min="100"
                  step="50"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(Number(e.target.value))}
                />
              </label>

              <label className="create-field">
                <span>Payment Tender</span>
                <select
                  value={newPaymentMethod}
                  onChange={(e) => setNewPaymentMethod(e.target.value as any)}
                >
                  <option value="Cash">Cash / Cash on Delivery</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="UPI / QR">UPI / QR Code</option>
                </select>
              </label>
            </div>

            <div className="create-inv-summary">
              <div className="calc-row">
                <span>Subtotal:</span>
                <strong>PKR {(newItemPrice * newItemQty).toLocaleString()}</strong>
              </div>
              <div className="calc-row">
                <span>PRA / GST (16%):</span>
                <strong>PKR {Math.round(newItemPrice * newItemQty * 0.16).toLocaleString()}</strong>
              </div>
              {newOrderType === "Delivery" && (
                <div className="calc-row">
                  <span>Delivery Surcharge:</span>
                  <strong>PKR 150</strong>
                </div>
              )}
              <div className="calc-row grand">
                <span>Total Amount:</span>
                <strong>
                  PKR{" "}
                  {Math.round(
                    newItemPrice * newItemQty * 1.16 + (newOrderType === "Delivery" ? 150 : 0)
                  ).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="create-inv-buttons">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Check size={16} />
                Generate & Save Real Invoice
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 7. MODAL: DELETE / VOID ORDER CONFIRMATION */}
      <Dialog
        open={deleteModalOpen}
        onOpenChange={(open) => {
          setDeleteModalOpen(open);
          if (!open) setInvoiceToDelete(null);
        }}
      >
        <DialogContent className="delete-order-dialog">
          {invoiceToDelete && (
            <div className="delete-order-content">
              <div className="delete-order-header">
                <div className="delete-order-icon-wrap">
                  <Trash2 size={24} className="delete-order-icon" />
                </div>
                <div className="delete-order-header-text">
                  <DialogTitle className="delete-order-title">
                    Void Invoice {invoiceToDelete.invoiceNumber}
                  </DialogTitle>
                  <p className="delete-order-subtitle">
                    Are you sure you want to void this customer transaction?
                  </p>
                </div>
              </div>

              <div className="delete-order-details-card">
                <div className="delete-order-row">
                  <span className="text-muted-foreground">Customer:</span>
                  <strong>{invoiceToDelete.customerName}</strong>
                </div>
                <div className="delete-order-row">
                  <span className="text-muted-foreground">Handled By:</span>
                  <strong>{invoiceToDelete.cashierName}</strong>
                </div>
                <div className="delete-order-row">
                  <span className="text-muted-foreground">Total Value:</span>
                  <strong className="text-rose-600 font-bold">
                    {formatPKR(invoiceToDelete.grandTotal)}
                  </strong>
                </div>
              </div>

              <div className="delete-order-actions">
                <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
                  Keep Invoice
                </Button>
                <Button variant="destructive" onClick={handleConfirmDelete}>
                  <Trash2 size={15} />
                  Confirm Void & Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
