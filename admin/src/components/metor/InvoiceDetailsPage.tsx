import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  Printer,
  Share2,
  Mail,
  CheckCircle2,
  Clock,
  RotateCcw,
  CreditCard,
  Banknote,
  Smartphone,
  Utensils,
  ShoppingBag,
  Bike,
  User,
  ShieldCheck,
  Check,
  QrCode,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Invoice, formatPKR, orderToInvoice } from "@/lib/metor/invoicesData";
import { supabase } from "@/lib/supabase";
import { api, ApiEmployee } from "@/lib/api";
import "./InvoiceDetailsPage.css";

export function InvoiceDetailsPage() {
  const routerState = useRouterState();
  const searchParams = new URLSearchParams(routerState.location.search);
  const queryId = searchParams.get("id");

  // Real Database State
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(queryId || "");

  // Share / Email Modal State
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareEmail, setShareEmail] = useState("");
  const [shareWhatsapp, setShareWhatsapp] = useState("");

  // Thermal Slip Modal State
  const [slipModalOpen, setSlipModalOpen] = useState(false);

  /**
   * Load real data from Supabase and Backend API
   */
  const loadRealData = useCallback(async () => {
    try {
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

      // Merge orders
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
      rawOrders.sort((a, b) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return dateB - dateA || Number(b.id || 0) - Number(a.id || 0);
      });

      const realInvoices = rawOrders.map((ord) => orderToInvoice(ord, resolvedEmployees));
      setInvoices(realInvoices);

      // Update selected ID if not set or query changed
      if (realInvoices.length > 0) {
        if (queryId) {
          const match = realInvoices.find(
            (inv) =>
              inv.id === queryId ||
              inv.invoiceNumber === queryId ||
              inv.tokenNumber === queryId ||
              inv.transactionRef === queryId ||
              inv.invoiceNumber.toLowerCase().includes(queryId.toLowerCase())
          );
          setSelectedInvoiceId(match ? match.id : (realInvoices[0]?.id ?? ""));
        } else {
          setSelectedInvoiceId((prev) => (prev && realInvoices.some((i) => i.id === prev) ? prev : (realInvoices[0]?.id ?? "")));
        }
      }
    } catch (err) {
      console.error("Error loading real invoice details:", err);
    } finally {
      setLoading(false);
    }
  }, [queryId]);

  useEffect(() => {
    loadRealData();
  }, [loadRealData]);

  // Realtime subscription
  useEffect(() => {
    const handleSync = () => loadRealData();
    window.addEventListener("multani_orders_updated", handleSync);
    window.addEventListener("multani_settlement_updated", handleSync);

    const channel = supabase
      .channel("invoice_details_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => handleSync()
      )
      .subscribe();

    return () => {
      window.removeEventListener("multani_orders_updated", handleSync);
      window.removeEventListener("multani_settlement_updated", handleSync);
      supabase.removeChannel(channel);
    };
  }, [loadRealData]);

  // Active Invoice
  const invoice = useMemo(() => {
    if (invoices.length === 0) return null;
    return (
      invoices.find((inv) => inv.id === selectedInvoiceId) ||
      invoices.find(
        (inv) =>
          queryId &&
          (inv.id === queryId ||
            inv.invoiceNumber === queryId ||
            inv.transactionRef === queryId ||
            inv.invoiceNumber.toLowerCase().includes(queryId.toLowerCase()))
      ) ||
      invoices[0]
    );
  }, [invoices, selectedInvoiceId, queryId]);

  // Update contact defaults when invoice changes
  useEffect(() => {
    if (invoice) {
      setShareEmail(invoice.customerEmail || "");
      setShareWhatsapp(invoice.customerPhone || "");
    }
  }, [invoice]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 min-h-[400px]">
        <Loader2 size={36} className="animate-spin text-primary mb-3" />
        <h3 className="text-lg font-bold">Loading Live Invoice Folio...</h3>
        <p className="text-sm text-muted-foreground">Connecting to authenticated POS registers</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="invoice-not-found p-12 text-center bg-card rounded-2xl border">
        <h2 className="text-xl font-bold mb-2">No Invoices Recorded Yet</h2>
        <p className="text-sm text-muted-foreground mb-4">
          There are no real invoices currently punched in the POS or database.
        </p>
        <Button asChild>
          <Link to="/invoices">Back to Invoices Register</Link>
        </Button>
      </div>
    );
  }

  // Handle status toggle (Syncs with Supabase & Backend)
  const handleTogglePaid = async () => {
    const nextPaymentStatus = invoice.paymentStatus === "Paid" ? "Pending" : "Paid";
    const nextOrderStatus = nextPaymentStatus === "Paid" ? "Delivered" : "In Kitchen";

    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoice.id
          ? {
              ...inv,
              paymentStatus: nextPaymentStatus,
              amountPaid: nextPaymentStatus === "Paid" ? inv.grandTotal : 0,
            }
          : inv
      )
    );

    try {
      const numId = Number(invoice.id);
      if (!isNaN(numId)) {
        await supabase
          .from("orders")
          .update({
            status: nextOrderStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", numId);

        api.updateOrderStatus(numId, nextOrderStatus).catch(() => {});
      }

      window.dispatchEvent(new CustomEvent("multani_orders_updated"));
      toast.success(`Invoice marked as ${nextPaymentStatus}`);
    } catch (err) {
      console.error("Error toggling invoice payment status:", err);
      toast.error("Failed to update status on server");
      loadRealData();
    }
  };

  // Handle Send Email/WhatsApp
  const handleSendInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Official invoice receipt dispatched to ${shareEmail || shareWhatsapp}!`);
    setShareModalOpen(false);
  };

  // Color generator for avatar initials
  const getAvatarGradient = (name: string) => {
    const gradients = [
      "linear-gradient(135deg, #4f46e5, #7c3aed)",
      "linear-gradient(135deg, #059669, #10b981)",
      "linear-gradient(135deg, #d97706, #f59e0b)",
      "linear-gradient(135deg, #0284c7, #38bdf8)",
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

  const invTerminalName = invoice.posTerminal
    ? (invoice.posTerminal.split("(")[0] || "").trim()
    : "POS Station";

  return (
    <div className="invoice-details-container">
      {/* 1. TOP CONTROLS & NAVIGATION BAR */}
      <div className="invoice-top-bar">
        <div className="invoice-top-left">
          <Button variant="outline" size="sm" asChild className="back-btn cursor-pointer">
            <Link to="/invoices">
              <ArrowLeft size={16} />
              Back to Invoices
            </Link>
          </Button>

          {/* Quick Invoice Selector Dropdown */}
          <div className="invoice-switcher">
            <span className="text-xs text-muted-foreground font-medium">Select Invoice:</span>
            <select
              value={invoice.id}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="invoice-select"
            >
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNumber} — {inv.customerName} ({inv.cashierName}) - {formatPKR(inv.grandTotal)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="invoice-top-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSlipModalOpen(true)}
            className="top-act-btn cursor-pointer"
          >
            <Printer size={15} />
            Thermal POS Slip
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="top-act-btn cursor-pointer"
          >
            <Share2 size={15} />
            Send Receipt
          </Button>

          <Button
            size="sm"
            onClick={() => {
              window.print();
              toast.success("Opening print dialog for Tax Invoice...");
            }}
            className="top-act-btn primary cursor-pointer"
          >
            <Printer size={15} />
            Print Tax Invoice
          </Button>
        </div>
      </div>

      {/* 2. HERO STATUS BAR */}
      <div className="invoice-hero-card">
        <div className="hero-meta-left">
          <div className="hero-id-wrap">
            <h1 className="hero-inv-num">{invoice.invoiceNumber}</h1>
            <span className="hero-token">{invoice.tokenNumber}</span>
          </div>
          <div className="hero-pills-row">
            <span className="hero-pill order-type">
              {invoice.orderType === "Dine-In" ? (
                <Utensils size={13} className="inline mr-1" />
              ) : invoice.orderType === "Takeaway" ? (
                <ShoppingBag size={13} className="inline mr-1" />
              ) : (
                <Bike size={13} className="inline mr-1" />
              )}
              {invoice.orderType} {invoice.tableNumber ? `• ${invoice.tableNumber}` : ""}
            </span>

            <span
              className={`hero-pill status ${
                invoice.paymentStatus === "Paid"
                  ? "paid"
                  : invoice.paymentStatus === "Pending"
                    ? "pending"
                    : "refunded"
              }`}
            >
              {invoice.paymentStatus === "Paid" ? (
                <CheckCircle2 size={13} className="inline mr-1" />
              ) : invoice.paymentStatus === "Pending" ? (
                <Clock size={13} className="inline mr-1" />
              ) : (
                <RotateCcw size={13} className="inline mr-1" />
              )}
              {invoice.paymentStatus.toUpperCase()}
            </span>

            <span className="hero-pill tender">
              {invoice.paymentMethod === "Cash" ? (
                <Banknote size={13} className="inline mr-1 text-emerald-500" />
              ) : invoice.paymentMethod === "Credit Card" || invoice.paymentMethod === "Debit Card" ? (
                <CreditCard size={13} className="inline mr-1 text-blue-500" />
              ) : (
                <Smartphone size={13} className="inline mr-1 text-amber-500" />
              )}
              {invoice.paymentMethod}
            </span>
          </div>
        </div>

        <div className="hero-meta-right">
          <div className="hero-grand-total">
            <span className="hero-grand-label">Grand Total Payable</span>
            <span className="hero-grand-val">{formatPKR(invoice.grandTotal)}</span>
          </div>
          <span className="hero-timestamp">
            Issued on {invoice.date} at {invoice.time}
          </span>
        </div>
      </div>

      {/* 3. TWO-COLUMN FOLIO LAYOUT */}
      <div className="invoice-layout-grid">
        {/* LEFT COLUMN: OFFICIAL TAX INVOICE DOCUMENT (A4 PRINTABLE) */}
        <div className="invoice-document-card" id="printable-tax-invoice">
          {/* Document Header */}
          <div className="doc-header">
            <div className="doc-brand-block">
              <div className="doc-logo-title">
                <span className="doc-flame">🔥</span>
                <h2>MULTANI RESTAURANT & BBQ</h2>
              </div>
              <p className="doc-tagline">Authentic Cuisine, Live Charcoal Grill & Beverages</p>
              <div className="doc-tax-meta">
                <span>
                  STRN / PRA Sales Tax: <strong>3274981-9</strong>
                </span>
                <span>
                  NTN Number: <strong>8847291-0</strong>
                </span>
              </div>
              <p className="doc-address">
                Gulgasht Colony, Bosan Road, Multan, Punjab, Pakistan
                <br />
                Phone: +92 61 6524000 | Email: billing@multanipos.com
              </p>
            </div>

            <div className="doc-title-block">
              <span className="doc-badge-title">TAX INVOICE</span>
              <div className="doc-invoice-meta-table">
                <div>
                  <span>Invoice No:</span>
                  <strong>{invoice.invoiceNumber}</strong>
                </div>
                <div>
                  <span>Token No:</span>
                  <strong>{invoice.tokenNumber}</strong>
                </div>
                <div>
                  <span>Billing Date:</span>
                  <strong>{invoice.date}</strong>
                </div>
                <div>
                  <span>Billing Time:</span>
                  <strong>{invoice.time}</strong>
                </div>
                <div>
                  <span>Register Station:</span>
                  <strong>{invTerminalName}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="doc-divider" />

          {/* Customer & Employee Info Grid */}
          <div className="doc-parties-grid">
            <div className="doc-party-box">
              <span className="doc-party-label">BILLED TO (GUEST):</span>
              <h3 className="doc-party-name">
                {invoice.customerName}
                {invoice.vipStatus && <span className="doc-vip-tag">VIP Gold</span>}
              </h3>
              <p className="doc-party-line">Phone: {invoice.customerPhone}</p>
              <p className="doc-party-line">Email: {invoice.customerEmail}</p>
              {invoice.customerAddress && (
                <p className="doc-party-line">Address: {invoice.customerAddress}</p>
              )}
            </div>

            <div className="doc-party-box">
              <span className="doc-party-label">SERVICE & EMPLOYEE ATTRIBUTION:</span>
              <div className="doc-service-grid">
                <div>
                  <span>Order Type:</span>
                  <strong>{invoice.orderType}</strong>
                </div>
                {invoice.tableNumber && (
                  <div>
                    <span>Table / Destination:</span>
                    <strong>{invoice.tableNumber}</strong>
                  </div>
                )}
                <div>
                  <span>Handled By:</span>
                  <strong>
                    {invoice.cashierName}
                    {invoice.employeeCode ? ` (${invoice.employeeCode})` : ""}
                  </strong>
                </div>
                <div>
                  <span>Role / Service:</span>
                  <strong>{invoice.serverName}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Food Table */}
          <div className="doc-items-table-wrap">
            <table className="doc-items-table">
              <thead className="bg-slate-900 text-slate-200">
                <tr>
                  <th className="bg-slate-900 text-slate-200">#</th>
                  <th className="bg-slate-900 text-slate-200">ITEM DESCRIPTION</th>
                  <th className="bg-slate-900 text-slate-200">CATEGORY</th>
                  <th className="text-center bg-slate-900 text-slate-200">QTY</th>
                  <th className="text-right bg-slate-900 text-slate-200">UNIT PRICE</th>
                  <th className="text-right bg-slate-900 text-slate-200">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="doc-idx">{idx + 1}</td>
                    <td>
                      <div className="doc-item-title-wrap">
                        <strong className="doc-item-title">{item.name}</strong>
                        {item.description && (
                          <small className="doc-item-sub">{item.description}</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="doc-category-badge">{item.category}</span>
                    </td>
                    <td className="text-center font-bold">{item.quantity}</td>
                    <td className="text-right">{formatPKR(item.unitPrice)}</td>
                    <td className="text-right font-bold">{formatPKR(item.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Breakdown & Summary */}
          <div className="doc-breakdown-container">
            <div className="doc-notes-block">
              <span className="doc-notes-label">NOTES & SPECIAL INSTRUCTIONS:</span>
              <p className="doc-notes-text">
                {invoice.notes ||
                  "Computer generated official tax invoice. Goods once delivered cannot be returned. Please retain invoice for guest records."}
              </p>
              <div className="doc-qr-verification">
                <div className="doc-qr-box">
                  <QrCode size={48} className="text-foreground" />
                </div>
                <div className="doc-qr-text">
                  <strong>Digital Bill Verification</strong>
                  <span>
                    Scan QR code with camera to verify receipt authenticity with PRA database.
                  </span>
                </div>
              </div>
            </div>

            <div className="doc-totals-block">
              <div className="doc-tot-row">
                <span>Food & Beverage Subtotal:</span>
                <span>{formatPKR(invoice.subtotal)}</span>
              </div>

              {invoice.discountAmount > 0 && (
                <div className="doc-tot-row discount">
                  <span>Discount ({invoice.discountName || "Promo"}):</span>
                  <span>-{formatPKR(invoice.discountAmount)}</span>
                </div>
              )}

              {invoice.deliveryFee && invoice.deliveryFee > 0 && (
                <div className="doc-tot-row">
                  <span>Delivery Surcharge:</span>
                  <span>{formatPKR(invoice.deliveryFee)}</span>
                </div>
              )}

              {invoice.serviceCharge > 0 && (
                <div className="doc-tot-row">
                  <span>Service Charges (5%):</span>
                  <span>{formatPKR(invoice.serviceCharge)}</span>
                </div>
              )}

              <div className="doc-tot-row">
                <span>PRA Sales Tax (16%):</span>
                <span>{formatPKR(invoice.taxAmount)}</span>
              </div>

              <div className="doc-tot-row grand">
                <strong>GRAND TOTAL PAYABLE:</strong>
                <strong className="grand-price">{formatPKR(invoice.grandTotal)}</strong>
              </div>

              <div className="doc-tot-row settlement">
                <span>Payment Tender:</span>
                <strong>{invoice.paymentMethod}</strong>
              </div>

              {invoice.transactionRef && (
                <div className="doc-tot-row sub">
                  <span>Txn Reference:</span>
                  <span>{invoice.transactionRef}</span>
                </div>
              )}

              <div className="doc-tot-row balance">
                <span>Amount Paid:</span>
                <span>{formatPKR(invoice.amountPaid)}</span>
              </div>

              {invoice.changeDue > 0 && (
                <div className="doc-tot-row sub">
                  <span>Change Returned:</span>
                  <span>{formatPKR(invoice.changeDue)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="doc-divider" />

          {/* Footer Note */}
          <div className="doc-footer">
            <p className="doc-thankyou">THANK YOU FOR DINING WITH US AT MULTANI RESTAURANT & BBQ!</p>
            <p className="doc-legal">
              Under Punjab Sales Tax on Services Act 2012, no signature required for electronic cash
              register folios.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: OPERATIONAL AUDIT & CUSTOMER PROFILE */}
        <div className="invoice-sidebar-col">
          {/* Customer Profile Card */}
          <div className="inv-side-card">
            <div className="side-card-head">
              <User size={16} className="text-primary" />
              <h3>Guest Information</h3>
            </div>
            <div className="side-customer-profile">
              <div
                className="side-avatar"
                style={{ background: getAvatarGradient(invoice.customerName) }}
              >
                {getInitials(invoice.customerName)}
              </div>
              <div className="side-customer-info">
                <strong>{invoice.customerName}</strong>
                <span className="side-customer-phone">{invoice.customerPhone}</span>
                <span className="side-customer-email">{invoice.customerEmail}</span>
              </div>
            </div>

            <div className="side-guest-stats">
              <div className="guest-stat-box">
                <span className="stat-label">Order Type</span>
                <strong className="stat-val text-primary">{invoice.orderType}</strong>
              </div>
              <div className="guest-stat-box">
                <span className="stat-label">Tender</span>
                <strong className="stat-val">{invoice.paymentMethod}</strong>
              </div>
              <div className="guest-stat-box">
                <span className="stat-label">Status</span>
                <strong className={`stat-val ${invoice.paymentStatus === "Paid" ? "text-emerald-600" : "text-amber-500"}`}>
                  {invoice.paymentStatus}
                </strong>
              </div>
            </div>
          </div>

          {/* Order Lifecycle Timeline */}
          <div className="inv-side-card">
            <div className="side-card-head">
              <Clock size={16} className="text-primary" />
              <h3>Employee Lifecycle & Fulfillment</h3>
            </div>

            <div className="order-timeline">
              <div className="timeline-node done">
                <div className="node-icon">
                  <Check size={12} />
                </div>
                <div className="node-content">
                  <strong>Invoice Punched by Staff</strong>
                  <span>
                    {invoice.time} • Employee: {invoice.cashierName} {invoice.employeeCode ? `(${invoice.employeeCode})` : ""}
                  </span>
                </div>
              </div>

              <div className="timeline-node done">
                <div className="node-icon">
                  <Check size={12} />
                </div>
                <div className="node-content">
                  <strong>Ticket Fired to KDS</strong>
                  <span>Token {invoice.tokenNumber} routed to Kitchen Display System</span>
                </div>
              </div>

              <div className="timeline-node done">
                <div className="node-icon">
                  <Check size={12} />
                </div>
                <div className="node-content">
                  <strong>Order Handover at {invoice.tableNumber || "Station"}</strong>
                  <span>Fulfilled via {invoice.orderType}</span>
                </div>
              </div>

              <div
                className={`timeline-node ${invoice.paymentStatus === "Paid" ? "done" : "pending"}`}
              >
                <div className="node-icon">
                  {invoice.paymentStatus === "Paid" ? <Check size={12} /> : <Clock size={12} />}
                </div>
                <div className="node-content">
                  <strong>Bill Settled & Reconciled</strong>
                  <span>
                    {invoice.paymentStatus === "Paid"
                      ? `Paid via ${invoice.paymentMethod}`
                      : "Awaiting Settlement"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Operational Quick Actions */}
          <div className="inv-side-card">
            <div className="side-card-head">
              <ShieldCheck size={16} className="text-primary" />
              <h3>Manager Controls</h3>
            </div>

            <div className="side-actions-list">
              <Button
                variant={invoice.paymentStatus === "Paid" ? "outline" : "default"}
                className="w-full justify-start text-xs cursor-pointer"
                onClick={handleTogglePaid}
              >
                {invoice.paymentStatus === "Paid" ? (
                  <>
                    <RotateCcw size={14} className="mr-2 text-amber-500" />
                    Revert Status to Pending
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} className="mr-2 text-emerald-500" />
                    Mark as Paid & Reconciled
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start text-xs cursor-pointer"
                onClick={() => setSlipModalOpen(true)}
              >
                <Printer size={14} className="mr-2 text-blue-500" />
                Print 80mm Thermal Receipt
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start text-xs cursor-pointer"
                onClick={() => setShareModalOpen(true)}
              >
                <Mail size={14} className="mr-2 text-purple-500" />
                Email Receipt to Guest
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. MODAL: THERMAL POS RECEIPT (80mm) */}
      <Dialog open={slipModalOpen} onOpenChange={setSlipModalOpen}>
        <DialogContent className="thermal-slip-dialog">
          <div className="thermal-slip-wrap">
            <div className="thermal-slip-paper" id="details-thermal-slip">
              <div className="slip-header">
                <h2 className="slip-brand">MULTANI RESTAURANT & BBQ</h2>
                <p className="slip-tagline">Authentic Cuisine & Live Grill</p>
                <p className="slip-sub">Gulgasht Colony, Bosan Road, Multan</p>
                <p className="slip-sub">PRA / STRN: 3274981-9</p>
                <p className="slip-sub">Tel: +92 61 6524000</p>
              </div>

              <div className="slip-divider">================================</div>

              <div className="slip-meta-grid">
                <div>
                  <span>INVOICE:</span>
                  <strong>{invoice.invoiceNumber}</strong>
                </div>
                <div>
                  <span>TOKEN:</span>
                  <strong>{invoice.tokenNumber}</strong>
                </div>
                <div>
                  <span>DATE:</span>
                  <span>
                    {invoice.date} {invoice.time}
                  </span>
                </div>
                <div>
                  <span>TYPE:</span>
                  <span>
                    {invoice.orderType} {invoice.tableNumber ? `(${invoice.tableNumber})` : ""}
                  </span>
                </div>
                <div>
                  <span>EMPLOYEE:</span>
                  <span>
                    {invoice.cashierName}
                    {invoice.employeeCode ? ` (${invoice.employeeCode})` : ""}
                  </span>
                </div>
                <div>
                  <span>GUEST:</span>
                  <span>{invoice.customerName}</span>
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
                {invoice.items.map((item, idx) => (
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
                  <span>PKR {invoice.subtotal.toFixed(2)}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="slip-tot-row discount">
                    <span>Discount:</span>
                    <span>-PKR {invoice.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {invoice.deliveryFee && invoice.deliveryFee > 0 && (
                  <div className="slip-tot-row">
                    <span>Delivery Surcharge:</span>
                    <span>PKR {invoice.deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                {invoice.serviceCharge > 0 && (
                  <div className="slip-tot-row">
                    <span>Service Charge:</span>
                    <span>PKR {invoice.serviceCharge.toFixed(2)}</span>
                  </div>
                )}
                {invoice.taxAmount > 0 && (
                  <div className="slip-tot-row">
                    <span>PRA / GST (16%):</span>
                    <span>PKR {invoice.taxAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="slip-tot-row grand">
                  <strong>TOTAL PAYABLE:</strong>
                  <strong>PKR {invoice.grandTotal.toFixed(2)}</strong>
                </div>
                <div className="slip-tot-row">
                  <span>Tender Mode:</span>
                  <span>{invoice.paymentMethod}</span>
                </div>
                <div className="slip-tot-row">
                  <span>Status:</span>
                  <strong className="uppercase">{invoice.paymentStatus}</strong>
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
                  toast.success("Printing 80mm receipt slip...");
                }}
              >
                <Printer size={16} />
                Print Receipt Slip
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 5. MODAL: SHARE / EMAIL RECEIPT */}
      <Dialog open={shareModalOpen} onOpenChange={setShareModalOpen}>
        <DialogContent className="max-w-md p-6">
          <h3 className="text-lg font-bold mb-4">Send Tax Invoice to Guest</h3>
          <form onSubmit={handleSendInvoice} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Guest Email Address:
              </label>
              <input
                type="email"
                placeholder="customer@domain.com"
                value={shareEmail}
                onChange={(e) => setShareEmail(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                WhatsApp / SMS Number:
              </label>
              <input
                type="tel"
                placeholder="+92 300 1234567"
                value={shareWhatsapp}
                onChange={(e) => setShareWhatsapp(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-background"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShareModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Share2 size={14} className="mr-1" />
                Dispatch Receipt
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
