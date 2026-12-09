'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Shield,
  Clock,
  DollarSign,
  Receipt,
  Printer,
  LogOut,
  Lock,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Sparkles,
  Building,
  CreditCard,
  Banknote,
  Search,
  Filter,
  X,
  FileText,
  Utensils,
  ChevronRight,
  TrendingUp,
  Mail,
  Fingerprint,
  BadgeCheck,
  Phone,
  Briefcase,
  Calendar,
  RefreshCw,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  History,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCart, CashierOrderRecord } from '@/context/CartContext';
import ThermalReceipt from '@/components/ThermalReceipt';

export default function PosProfileView() {
  const {
    setActiveNavbarTab,
    cashierName,
    setCashierName,
    cashierRole,
    setCashierRole,
    cashierEmail,
    setCashierEmail,
    cashierPhone,
    setCashierPhone,
    cashierDepartment,
    setCashierDepartment,
    cashierShiftTiming,
    setCashierShiftTiming,
    cashierCode,
    setCashierCode,
    cashierHourlyRate,
    setCashierHourlyRate,
    cashierId,
    setCashierId,
    cashierAvatar,
    cashierInitials,
    currencySymbol,
    terminalId,
    playBeep,
    cashierOrders,
    clearCashierHistory,
    taxRate,
    openReceiptModal,
    receiptConfig,
    shiftClockIn,
    shiftDuration,
    cashierPastShifts,
    endShiftAndLogout,
    openLogoutModal,
    refreshCashierProfileFromApi,
    syncCashierOrdersFromApi,
    syncCashierShiftsFromApi,
    deleteCashierShift,
    clearAllCashierShifts,
    updateMyPassword,
  } = useCart();

  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(cashierName);
  const [tempRole, setTempRole] = useState(cashierRole);
  const [tempEmail, setTempEmail] = useState(cashierEmail || '');
  const [tempPhone, setTempPhone] = useState(cashierPhone || '');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState<'orders' | 'shifts'>('orders');

  // Synchronize local edit fields when cashier credentials change
  useEffect(() => {
    setTempName(cashierName);
    setTempRole(cashierRole);
    setTempEmail(cashierEmail || '');
    setTempPhone(cashierPhone || '');
  }, [cashierName, cashierRole, cashierEmail, cashierPhone]);

  // Order ledger state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'In Kitchen' | 'Ready'>('All');
  const [selectedInvoice, setSelectedInvoice] = useState<CashierOrderRecord | null>(null);

  // Dynamic Shift Financial Metrics
  const shiftRevenue = useMemo(() => {
    return cashierOrders.reduce((sum, o) => sum + (Number(o.grand_total) || 0), 0);
  }, [cashierOrders]);

  const ticketsCount = cashierOrders.length;

  const cashTotal = useMemo(() => {
    const cashOrders = cashierOrders.filter(
      (o) => (o.payment_method || '').toLowerCase() === 'cash'
    );
    return cashOrders.reduce((sum, o) => sum + (Number(o.grand_total) || 0), 0);
  }, [cashierOrders]);

  const digitalTotal = useMemo(() => {
    const digitalOrders = cashierOrders.filter(
      (o) => (o.payment_method || '').toLowerCase() !== 'cash'
    );
    return digitalOrders.reduce((sum, o) => sum + (Number(o.grand_total) || 0), 0);
  }, [cashierOrders]);

  const avgTicket = useMemo(() => {
    if (ticketsCount === 0) return 0;
    return shiftRevenue / ticketsCount;
  }, [shiftRevenue, ticketsCount]);

  // Filtered orders for this cashier
  const filteredOrders = useMemo(() => {
    return cashierOrders.filter((o) => {
      const matchSearch =
        o.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (o.customer_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (o.table_number || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'In Kitchen'
          ? o.status === 'In Kitchen' || o.status === 'Placed' || o.status === 'Pending'
          : o.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [cashierOrders, searchQuery, statusFilter]);

  const handleSaveProfile = () => {
    if (tempName.trim()) {
      setCashierName(tempName.trim());
      setCashierRole(tempRole.trim());
      if (tempEmail.trim()) setCashierEmail(tempEmail.trim());
      if (tempPhone.trim()) setCashierPhone(tempPhone.trim());
      setIsEditing(false);
      playBeep('add');
      toast.success('Profile details updated locally!');
    }
  };

  const handleRefreshProfile = async () => {
    setIsRefreshingProfile(true);
    playBeep('add');
    try {
      await refreshCashierProfileFromApi();
      await syncCashierOrdersFromApi();
      await syncCashierShiftsFromApi();
      toast.success('Cashier profile, orders ledger, and shift history synchronized!');
    } catch {
      toast.error('Could not connect to Admin API');
    } finally {
      setIsRefreshingProfile(false);
    }
  };

  const handleDeleteShift = async (shiftId: string | number) => {
    if (confirm('Are you sure you want to delete this shift record? This will permanently remove it from your history.')) {
      playBeep('remove');
      try {
        await deleteCashierShift(shiftId);
        toast.success('Shift record deleted');
      } catch {
        toast.error('Failed to delete shift');
      }
    }
  };

  const handleClearAllShifts = async () => {
    if (confirm('Are you sure you want to clear all completed shift history for this cashier?')) {
      playBeep('remove');
      try {
        await clearAllCashierShifts();
        toast.success('All shift records cleared');
      } catch {
        toast.error('Failed to clear shifts');
      }
    }
  };

  const handleEndShift = () => {
    openLogoutModal();
  };

  const handlePrintXReport = () => {
    playBeep('checkout');
    setReportStatus('Generating Mid-Shift X-Report (Audited)...');
    setTimeout(() => {
      setReportStatus('X-Report sent to thermal printer [EPSON TM-T88VI]');
      setTimeout(() => setReportStatus(null), 3500);
    }, 700);
  };

  const handlePrintReceiptSlip = () => {
    if (!selectedInvoice) return;
    playBeep('checkout');
    openReceiptModal(
      {
        orderNumber: selectedInvoice.order_number,
        dateTime: selectedInvoice.created_at,
        cashierName: selectedInvoice.cashier_name || cashierName,
        orderType: selectedInvoice.table_number
          ? `${selectedInvoice.table_number} (${selectedInvoice.order_type})`
          : selectedInvoice.order_type,
        tableNumber: selectedInvoice.table_number,
        customerName: selectedInvoice.customer_name,
        customerPhone: selectedInvoice.customer_phone,
        items: (selectedInvoice.items || []).map((it, idx) => ({
          id: idx,
          name: it.name,
          quantity: it.quantity,
          price: Number(it.price),
          totalPrice: Number(it.price) * it.quantity,
          notes: it.itemNotes,
        })),
        totalItems: (selectedInvoice.items || []).reduce(
          (acc, it) => acc + (it.quantity || 1),
          0
        ),
        subtotal: Number(
          selectedInvoice.subtotal || selectedInvoice.grand_total
        ),
        taxRate: taxRate,
        taxAmount: Number(selectedInvoice.tax || 0),
        discountAmount: Number(selectedInvoice.discount || 0),
        grandTotal: Number(selectedInvoice.grand_total),
        paymentMethod: selectedInvoice.payment_method || 'Cash',
        notes: selectedInvoice.notes,
      },
      true
    );
  };

  const formattedShiftStart = useMemo(() => {
    if (!shiftClockIn) return 'Session Active';
    try {
      const d = new Date(shiftClockIn);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return 'Session Active';
    }
  }, [shiftClockIn]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.15 }}
      className="max-w-5xl space-y-6 pb-20 select-none mx-auto"
    >
      {/* 1. Header with Back Button & Shift Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveNavbarTab('pos')}
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            title="Back to POS Catalog"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white font-sans">
              Cashier Profile & Shift Ledger
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live shift register, Admin database credentials, invoice history & audit reports
            </p>
          </div>
        </div>

        {/* Action Buttons: Sync Admin Profile & End Shift */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshProfile}
            disabled={isRefreshingProfile}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 cursor-pointer disabled:opacity-50"
            title="Refresh latest profile from Admin database API"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingProfile ? 'animate-spin text-emerald-500' : 'text-slate-400'}`} />
            <span>Sync with Admin</span>
          </button>

          <button
            type="button"
            onClick={handleEndShift}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-black shadow-sm transition active:scale-95 cursor-pointer"
            title="End shift, clock out via API, and submit shift report to Admin"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>End Shift & Clock Out</span>
          </button>
        </div>
      </div>

      {reportStatus && (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-400 animate-in fade-in">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{reportStatus}</span>
        </div>
      )}

      {/* 2. Official Cashier Profile Card (Fetched from Admin API) */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-4">
            {/* Circular Profile Avatar or Initials */}
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full overflow-hidden border-2 border-emerald-500 shadow-md shadow-emerald-500/20">
              {cashierAvatar ? (
                <img
                  src={cashierAvatar}
                  alt={cashierName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-white font-black text-lg tracking-wider">
                  {cashierInitials}
                </div>
              )}
              {/* Online Dot */}
              <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"></span>
            </div>

            {/* Cashier Primary Identity */}
            <div>
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    placeholder="Cashier Name"
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tempRole}
                      onChange={(e) => setTempRole(e.target.value)}
                      placeholder="Role (e.g. Cashier, Admin)"
                      className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 w-1/2"
                    />
                    <input
                      type="email"
                      value={tempEmail}
                      onChange={(e) => setTempEmail(e.target.value)}
                      placeholder="Email Address"
                      className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 w-1/2"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {cashierName}
                    </h3>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                      Active Shift
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                      <BadgeCheck className="h-3 w-3" />
                      Admin Verified
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{cashierRole}</span>
                    <span>•</span>
                    <span>{cashierDepartment || 'Front Desk / POS'}</span>
                  </div>
                </>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                <span className="flex items-center gap-1">
                  <Fingerprint className="h-3 w-3 text-emerald-500" />
                  <span>Code: {cashierCode || `EMP-${cashierId}`}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building className="h-3 w-3 text-slate-400" />
                  <span>Terminal: {terminalId}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-emerald-500" />
                  <span>Clocked In: {formattedShiftStart} ({shiftDuration})</span>
                </span>
              </div>
            </div>
          </div>

          {/* Edit Profile Button */}
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-black text-white hover:bg-emerald-600 transition cursor-pointer"
                >
                  Save
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTempName(cashierName);
                  setTempRole(cashierRole);
                  setTempEmail(cashierEmail || '');
                  setTempPhone(cashierPhone || '');
                  setIsEditing(true);
                }}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition shadow-2xs dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Edit Details
              </button>
            )}
          </div>
        </div>

        {/* Admin Synchronized Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Mail className="h-3 w-3" />
              <span>Email Address</span>
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate font-mono">
              {cashierEmail || 'cashier@restaurant.com'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Phone className="h-3 w-3" />
              <span>Contact Phone</span>
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate font-mono">
              {cashierPhone || '+92 300 0000000'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>Assigned Shift</span>
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
              {cashierShiftTiming || 'Standard Shift'}
            </p>
          </div>
        </div>
      </div>


      {/* 4. Shift Activity Summary */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black tracking-wider uppercase text-slate-400 font-mono">
            Active Shift Performance
          </h3>
          <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Clocked In: {shiftDuration}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 space-y-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Tickets Processed
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white font-mono">
              {ticketsCount} Orders
            </p>
            <span className="text-[10px] font-medium text-slate-400">
              Avg: {currencySymbol}{avgTicket.toFixed(2)} / ticket
            </span>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 space-y-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Shift Status
            </span>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Active</span>
            </p>
            <span className="text-[10px] font-medium text-slate-400">
              Started: {formattedShiftStart}
            </span>
          </div>
        </div>
      </div>

      {/* 5. TABS: Orders Ledger vs Past Shift History */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-2 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveViewTab('orders')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                activeViewTab === 'orders'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              <span>My Orders Ledger ({cashierOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('shifts')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                activeViewTab === 'shifts'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Completed Shifts History ({cashierPastShifts.length})</span>
            </button>
          </div>

          {activeViewTab === 'shifts' && cashierPastShifts.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllShifts}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-bold transition cursor-pointer"
              title="Delete all shift records"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All Shifts</span>
            </button>
          )}

          {activeViewTab === 'orders' && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search order #, table, customer..."
                  className="h-8 pl-8 pr-3 text-xs rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-emerald-500 w-44 sm:w-56"
                />
              </div>

              <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900 text-xs">
                {(['All', 'Completed', 'In Kitchen'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition text-[11px] cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-emerald-500 text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* TAB 1: Orders List */}
        {activeViewTab === 'orders' && (
          <>
            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                <Utensils className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {cashierOrders.length === 0
                    ? 'Fresh Shift Initialized — Ready for Orders'
                    : 'No orders found matching this filter'}
                </h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  {cashierOrders.length === 0
                    ? `${cashierName} has started a fresh session. As you ring up orders in the POS catalog, they are automatically saved under your cashier profile.`
                    : 'Place new orders or switch filter tabs to inspect your order history.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredOrders.map((order) => {
                  const isCompleted = order.status === 'Completed';
                  const isInKitchen = order.status === 'In Kitchen' || order.status === 'Placed';
                  const itemCount = order.items?.reduce((s, it) => s + (it.quantity || 1), 0) || order.items?.length || 0;

                  return (
                    <div
                      key={order.id || order.order_number}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-emerald-500/60 transition shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      {/* Left: Order Info & Items summary */}
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                            #{order.order_number}
                          </span>
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            {order.table_number || 'Direct Takeaway'}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {order.created_at ? new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                          <span>Guest: <strong className="text-slate-800 dark:text-slate-200">{order.customer_name || 'Walk-in'}</strong></span>
                          <span>•</span>
                          <span>{itemCount} Items</span>
                          <span>•</span>
                          <span>Paid: <strong className="text-slate-800 dark:text-slate-200">{order.payment_method || 'Cash'}</strong></span>
                        </div>
                      </div>

                      {/* Right: Amount & Print Action */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <p className="font-mono font-black text-base text-slate-900 dark:text-white">
                          {currencySymbol}{Number(order.grand_total).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedInvoice(order);
                            setTimeout(handlePrintReceiptSlip, 50);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-500 hover:text-emerald-600 transition text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Reprint Slip</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: Past Shifts History (Calculated for Admin daily/monthly shifts) */}
        {activeViewTab === 'shifts' && (
          <div className="space-y-2.5">
            {cashierPastShifts.length === 0 ? (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                <History className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  No previous closed shifts found for {cashierName}
                </h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  When you end your shift by clicking &quot;End Shift &amp; Clock Out&quot;, your shift hours, order count, and sales are submitted to the Admin API and archived here under your profile.
                </p>
              </div>
            ) : (
              cashierPastShifts.map((shift, idx) => (
                <div
                  key={shift.id || idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                        Shift #{shift.id || `S-${idx + 1}`}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        Submitted to Admin
                      </span>
                      {shift.cashier_name && (
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {shift.cashier_name}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span>Clock In: {shift.clock_in ? new Date(shift.clock_in).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'N/A'}</span>
                      <span>•</span>
                      <span>Clock Out: {shift.clock_out ? new Date(shift.clock_out).toLocaleTimeString([], { timeStyle: 'short' }) : 'Completed'}</span>
                      <span>•</span>
                      <span>Duration: <strong>{shift.total_hours || '1.0'} hrs</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Orders</span>
                      <span className="font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                        {shift.orders_count || 0} tickets
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Shift Revenue</span>
                      <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                        {currencySymbol}{Number(shift.revenue || 0).toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteShift(shift.id || idx)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 text-slate-400 dark:border-slate-800 dark:bg-slate-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 transition cursor-pointer"
                      title="Delete shift record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

