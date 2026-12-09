'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Utensils,
  ShoppingBag,
  Bike,
  Bell,
  Wine,
  Flag,
  Plus,
  Minus,
  X,
  Printer,
  FileText,
  FileSpreadsheet,
  Pause,
  RotateCcw,
  Receipt,
  CreditCard,
  Banknote,
  QrCode,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Search,
  Check,
  ChevronDown,
  Trash2,
  UserPlus,
  History,
  Grid2X2,
  ExternalLink,
  Ban,
  Clock,
  Zap,
  Tag,
  Gift,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCart, OrderType, PaymentMethod } from '@/context/CartContext';
import { postFetcher } from '@/lib/fetcher';
import useSWR, { mutate } from 'swr';
import { Order, fetchOrders } from '@/lib/api';
import { toast } from 'sonner';
import DeliveryDispatchModal from '@/components/delivery/DeliveryDispatchModal';
import SupervisorPinModal from './SupervisorPinModal';

interface OrderTicketProps {
  onOrderSuccess?: (order: any) => void;
}

export default function OrderTicket({ onOrderSuccess }: OrderTicketProps) {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    updateItemNotes,
    clearCart,
    orderType,
    setOrderType,
    tableNumber,
    setTableNumber,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    activeOrderNumber,
    isDraftTicket,
    setIsDraftTicket,
    refreshNextReceiptNumber,
    generateNextOrderNumber,
    currencySymbol,
    subtotal,
    tax,
    grandTotal,
    totalItems,
    paymentMethod,
    setPaymentMethod,
    discountPercent,
    setDiscountPercent,
    activeCouponCode,
    appliedPromoName,
    applyCoupon,
    removeCoupon,
    heldOrders,
    holdCurrentOrder,
    recallHeldOrder,
    deleteHeldOrder,
    ticketWidth,
    setTicketWidth,
    isTicketCollapsed,
    setIsTicketCollapsed,
    taxRate,
    cashierName,
    cashierId,
    recordCashierOrder,
    playBeep,
    openReceiptModal,
    autoPrintReceiptOnCheckout,
    setActiveNavbarTab,
  } = useCart();

  const [dateStr, setDateStr] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeNoteModalItem, setActiveNoteModalItem] = useState<number | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [isTableDropdownOpen, setIsTableDropdownOpen] = useState(false);
  const [tableSearchQuery, setTableSearchQuery] = useState('');
  const [tableZoneFilter, setTableZoneFilter] = useState<'all' | 'main' | 'vip' | 'patio' | 'bar' | 'service'>('all');
  const [customTableInput, setCustomTableInput] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [showCouponBar, setShowCouponBar] = useState(false);
  const tableDropdownRef = useRef<HTMLDivElement>(null);

  // Quick Customer Modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [tempCustomerName, setTempCustomerName] = useState('');
  const [tempCustomerPhone, setTempCustomerPhone] = useState('');

  // Supervisor PIN Modal State
  const [supervisorModal, setSupervisorModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    actionType: 'void' | 'discount' | 'refund';
    amount?: number;
    onSuccess: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    actionType: 'void',
    amount: 0,
    onSuccess: () => {},
  });

  // Delivery Dispatch State
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [deliveryData, setDeliveryData] = useState<{
    address?: string;
    riderName?: string | null;
    fee?: number;
  }>({ fee: 150 });

  // Waiter selector
  const [isWaiterDropdownOpen, setIsWaiterDropdownOpen] = useState(false);
  const [selectedWaiter, setSelectedWaiter] = useState('Staff');
  const waiterDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cashierName && cashierName !== 'Cashier') {
      setSelectedWaiter(cashierName);
    }
  }, [cashierName]);

  // Transactions / Held Orders Modal
  const [showHeldOrdersModal, setShowHeldOrdersModal] = useState(false);
  const [completedOrderModal, setCompletedOrderModal] = useState<any | null>(null);
  const [lastPlacedReceipt, setLastPlacedReceipt] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);



  // Draggable Splitter
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(ticketWidth);

  useEffect(() => {
    if (!isDraggingRef.current) {
      startWidthRef.current = ticketWidth;
    }
  }, [ticketWidth]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = ticketWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [ticketWidth]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = startXRef.current - e.clientX;
      const proposedWidth = startWidthRef.current + deltaX;

      if (proposedWidth < 180) {
        setIsTicketCollapsed(true);
      } else {
        if (isTicketCollapsed) {
          setIsTicketCollapsed(false);
        }
        const maxAllowed = Math.min(750, Math.floor(window.innerWidth * 0.65));
        const clamped = Math.max(320, Math.min(maxAllowed, proposedWidth));
        setTicketWidth(clamped);
      }
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isTicketCollapsed, setIsTicketCollapsed, setTicketWidth]);

  const handleDoubleClick = useCallback(() => {
    if (isTicketCollapsed) {
      setIsTicketCollapsed(false);
      setTicketWidth(400);
    } else if (ticketWidth !== 400) {
      setTicketWidth(400);
    } else {
      setIsTicketCollapsed(true);
    }
  }, [isTicketCollapsed, setIsTicketCollapsed, ticketWidth, setTicketWidth]);

  // Real-time clock formatted like DreamsPOS: "08 Oct, 2025, 12:44 PM"
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const datePart = now.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timePart = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      setDateStr(`${datePart}, ${timePart}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tableDropdownRef.current && !tableDropdownRef.current.contains(e.target as Node)) {
        setIsTableDropdownOpen(false);
      }
      if (waiterDropdownRef.current && !waiterDropdownRef.current.contains(e.target as Node)) {
        setIsWaiterDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live orders for table occupancy detection
  const { data: liveOrders = [] } = useSWR<Order[]>('/orders', fetchOrders, {
    revalidateOnFocus: true,
    refreshInterval: 12000,
  });

  const isOrderFinished = (status?: string | null) => {
    const s = (status || '').toLowerCase().trim();
    return s === 'completed' || s === 'served' || s === 'delivered' || s === 'cancelled';
  };

  const occupiedTableMap = useMemo(() => {
    const map = new Map<string, Order>();
    liveOrders.forEach((o) => {
      if (!isOrderFinished(o.status) && o.table_number) {
        const lower = o.table_number.toLowerCase().trim();
        map.set(lower, o);
        const digits = o.table_number.replace(/[^0-9]/g, '');
        if (digits) {
          map.set(`table ${digits}`, o);
          map.set(`table 0${digits}`.slice(-8), o);
          map.set(`t${digits}`, o);
        }
      }
    });
    return map;
  }, [liveOrders]);

  interface TableOption {
    id: string;
    label: string;
    zone: 'main' | 'vip' | 'patio' | 'bar' | 'service';
    zoneLabel: string;
    seats?: number;
    type: 'table' | 'takeaway' | 'delivery' | 'bar';
  }

  const allTableOptions: TableOption[] = useMemo(() => [
    { id: 'Table 01', label: 'Table 01', zone: 'main', zoneLabel: 'Main Dining', seats: 2, type: 'table' },
    { id: 'Table 02', label: 'Table 02', zone: 'main', zoneLabel: 'Main Dining', seats: 2, type: 'table' },
    { id: 'Table 03', label: 'Table 03', zone: 'main', zoneLabel: 'Main Dining', seats: 4, type: 'table' },
    { id: 'Table 04', label: 'Table 04', zone: 'main', zoneLabel: 'Main Dining', seats: 4, type: 'table' },
    { id: 'Table 05', label: 'Table 05', zone: 'main', zoneLabel: 'Main Dining', seats: 4, type: 'table' },
    { id: 'Table 06', label: 'Table 06', zone: 'main', zoneLabel: 'Main Dining', seats: 6, type: 'table' },
    { id: 'Table 07', label: 'Table 07', zone: 'main', zoneLabel: 'Main Dining', seats: 6, type: 'table' },
    { id: 'Table 08', label: 'Table 08', zone: 'main', zoneLabel: 'Main Dining', seats: 8, type: 'table' },
    { id: 'Table 09', label: 'Table 09', zone: 'vip', zoneLabel: 'Family & VIP', seats: 6, type: 'table' },
    { id: 'Table 10', label: 'Table 10', zone: 'vip', zoneLabel: 'Family & VIP', seats: 8, type: 'table' },
    { id: 'Table 11', label: 'Table 11', zone: 'vip', zoneLabel: 'Family & VIP', seats: 10, type: 'table' },
    { id: 'Table 12', label: 'Table 12', zone: 'vip', zoneLabel: 'Family & VIP', seats: 12, type: 'table' },
    { id: 'Table 13', label: 'Table 13', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 2, type: 'table' },
    { id: 'Table 14', label: 'Table 14', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 4, type: 'table' },
    { id: 'Table 15', label: 'Table 15', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 4, type: 'table' },
    { id: 'Table 16', label: 'Table 16', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 6, type: 'table' },
    { id: 'Bar 01', label: 'Bar 01', zone: 'bar', zoneLabel: 'Bar Counter', seats: 1, type: 'bar' },
    { id: 'Bar 02', label: 'Bar 02', zone: 'bar', zoneLabel: 'Bar Counter', seats: 1, type: 'bar' },
    { id: 'Bar 03', label: 'Bar 03', zone: 'bar', zoneLabel: 'Bar Counter', seats: 1, type: 'bar' },
    { id: 'To Go', label: 'Takeaway (To Go)', zone: 'service', zoneLabel: 'Quick Service', type: 'takeaway' },
    { id: 'Delivery', label: 'Delivery', zone: 'service', zoneLabel: 'Online / Courier', type: 'delivery' },
  ], []);

  const filteredTableOptions = useMemo(() => {
    let list = allTableOptions;
    if (tableZoneFilter !== 'all') {
      list = list.filter((t) => t.zone === tableZoneFilter);
    }
    if (tableSearchQuery.trim()) {
      const q = tableSearchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.label.toLowerCase().includes(q) ||
          t.zoneLabel.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allTableOptions, tableZoneFilter, tableSearchQuery]);

  const handleSelectTable = (opt: TableOption | string) => {
    const tableId = typeof opt === 'string' ? opt : opt.id;
    const type = typeof opt === 'string' ? 'table' : opt.type;

    setTableNumber(tableId);

    if (
      type === 'takeaway' ||
      tableId.toLowerCase().includes('take') ||
      tableId.toLowerCase().includes('to go')
    ) {
      setOrderType('takeaway');
    } else if (type === 'delivery' || tableId.toLowerCase().includes('delivery')) {
      setOrderType('delivery');
    } else {
      setOrderType('dine-in');
    }

    playBeep('add');
    setIsTableDropdownOpen(false);
    setTableSearchQuery('');
    toast.success(`Assigned to ${tableId}`);
  };

  const handleApplyCustomTable = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customTableInput.trim();
    if (!trimmed) return;
    handleSelectTable(trimmed);
    setCustomTableInput('');
  };

  // Submit Order to backend
  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    if (orderType === 'delivery') {
      setIsDeliveryModalOpen(true);
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);

    const cashierTag = `[Cashier: ${cashierName || selectedWaiter}]`;
    const itemNotesCombined = cart
      .map((i) => i.itemNotes)
      .filter(Boolean)
      .join(', ');
    const combinedNotes = itemNotesCombined ? `${cashierTag} ${itemNotesCombined}` : cashierTag;

    const resolvedTable =
      tableNumber?.toLowerCase().includes('take') || tableNumber?.toLowerCase().includes('to go')
        ? 'To Go'
        : tableNumber || (orderType === 'takeaway' ? 'To Go' : 'Table 01');
    const resolvedCustomer = customerName || 'Walk-in Guest';

    try {
      const payload = {
        order_number: activeOrderNumber,
        ticket_id: `#${activeOrderNumber}`,
        cashier_id: cashierId ? Number(cashierId) : undefined,
        cashier_name: cashierName || selectedWaiter,
        table_number: resolvedTable,
        customer_name: resolvedCustomer,
        customer_phone: customerPhone || undefined,
        subtotal,
        tax,
        grand_total: grandTotal,
        payment_method: paymentMethod,
        order_channel: orderType,
        notes: combinedNotes,
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: Number(item.product.price),
        })),
      };

      const result = await postFetcher('/orders', payload);
      const confirmed = result.order || result || {
        id: result.id || `ORD-${Date.now()}`,
        order_number: result.order_number || activeOrderNumber,
        grand_total: grandTotal,
        subtotal: subtotal,
        tax: tax,
        table_number: payload.table_number,
        payment_method: paymentMethod,
        created_at: new Date().toISOString(),
        items: payload.items,
      };

      const assignedReceipt =
        result.receipt_number ||
        confirmed.receipt_number ||
        confirmed.order_number ||
        activeOrderNumber;

      playBeep('checkout');

      recordCashierOrder({
        id: confirmed.id,
        order_number: assignedReceipt,
        cashier_name: cashierName || selectedWaiter,
        table_number: resolvedTable,
        customer_name: resolvedCustomer,
        customer_phone: customerPhone,
        order_type: orderType,
        payment_method: paymentMethod,
        subtotal,
        discount: Math.round(subtotal * (discountPercent / 100)),
        tax,
        grand_total: grandTotal,
        status: 'In Kitchen',
        created_at: new Date().toISOString(),
        items: cart.map((i) => ({
          product_id: i.product.id,
          name: i.product.name,
          quantity: i.quantity,
          price: Number(i.product.price),
          itemNotes: i.itemNotes,
        })),
        notes: combinedNotes,
      });

      const receiptData = {
        orderNumber: assignedReceipt,
        dateTime: confirmed.created_at || new Date().toISOString(),
        cashierName: cashierName || selectedWaiter,
        orderType: resolvedTable,
        tableNumber: resolvedTable,
        customerName: resolvedCustomer,
        customerPhone: customerPhone || undefined,
        items: cart.map((i) => ({
          id: i.product.id,
          name: i.product.name,
          quantity: i.quantity,
          price: Number(i.product.price),
          totalPrice: Number(i.product.price) * i.quantity,
          notes: i.itemNotes,
        })),
        totalItems: totalItems,
        subtotal: subtotal,
        taxRate: taxRate,
        taxAmount: tax,
        discountPercent: discountPercent,
        discountAmount: (subtotal * discountPercent) / 100,
        grandTotal: grandTotal,
        paymentMethod: paymentMethod,
        notes: combinedNotes,
      };
      setLastPlacedReceipt(receiptData);

      toast.success(`Order ${assignedReceipt} Placed!`, {
        description: `Sent to Kitchen • ${resolvedTable} • Total: ${currencySymbol}${grandTotal.toFixed(2)}`,
        icon: '🍽️',
        duration: 4000,
      });

      if (autoPrintReceiptOnCheckout) {
        openReceiptModal(receiptData, false);
      }

      setCompletedOrderModal({ ...confirmed, order_number: assignedReceipt });
      if (onOrderSuccess) onOrderSuccess({ ...confirmed, order_number: assignedReceipt });
      setIsDraftTicket(false);
      refreshNextReceiptNumber();
      await Promise.all([mutate('/products'), mutate('/orders'), mutate('/api/orders/next-receipt')]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to place order');
      toast.error('Failed to place order: ' + (err.message || 'Server error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickCustomerSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempCustomerName.trim()) {
      setCustomerName(tempCustomerName.trim());
    }
    if (tempCustomerPhone.trim()) {
      setCustomerPhone(tempCustomerPhone.trim());
    }
    setIsCustomerModalOpen(false);
    toast.success('Customer details updated');
  };

  return (
    <>
      {/* Invisible right-edge slider trigger when ticket is collapsed */}
      {isTicketCollapsed && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Expand Order Details section"
          onMouseDown={(e) => {
            e.preventDefault();
            setIsTicketCollapsed(false);
            setTicketWidth(400);
            handleMouseDown(e);
          }}
          onDoubleClick={() => {
            setIsTicketCollapsed(false);
            setTicketWidth(400);
          }}
          className="group fixed right-0 top-0 bottom-0 w-3 cursor-col-resize z-50 select-none hover:bg-blue-500/20 active:bg-blue-500/50 transition-colors"
          title="Drag left to slide Order Details open • Double-click to reset"
        >
          <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-transparent group-hover:bg-blue-500/60 transition-colors" />
        </div>
      )}

      <aside
        style={{
          width: isTicketCollapsed ? 0 : `${ticketWidth}px`,
          transition: isDragging ? 'none' : 'width 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`relative flex h-full shrink-0 flex-col justify-between border-l border-slate-200/90 bg-white select-none z-20 transition-colors dark:border-slate-800 dark:bg-slate-900 overflow-x-hidden ${
          isTicketCollapsed ? 'border-none overflow-hidden !w-0 pointer-events-none' : ''
        }`}
      >
        {/* Invisible Draggable Splitter Handle */}
        {!isTicketCollapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize Order Details section"
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
            className={`group absolute top-0 bottom-0 -left-1.5 w-3 cursor-col-resize z-40 select-none ${
              isDragging ? 'bg-blue-500/20' : 'hover:bg-blue-500/15'
            } transition-colors`}
            title="Drag to slide width • Double-click to reset"
          >
            <div
              className={`absolute left-1.5 top-0 bottom-0 w-[2px] transition-colors ${
                isDragging
                  ? 'bg-blue-500 shadow-[0_0_8px_rgba(19,102,217,0.6)]'
                  : 'group-hover:bg-blue-500/60 bg-transparent'
              }`}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* DreamsPOS Top Section: Order #, Date, 4 Channels, Waiter */}
        {/* ======================================================== */}
        <div className="border-b border-slate-200/80 p-4 space-y-3 dark:border-slate-800">
          {/* Row 1: Order # on left, Date & Time on right */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base sm:text-lg font-bold text-black dark:text-white font-sans tracking-tight">
                {isDraftTicket
                  ? 'Draft Ticket'
                  : (() => {
                      if (!activeOrderNumber) return 'Order #00001';
                      if (activeOrderNumber.startsWith('Order #')) return activeOrderNumber;
                      const digits = activeOrderNumber.replace(/\D/g, '');
                      if (digits) {
                        const padded = digits.length < 5 ? digits.padStart(5, '0') : digits;
                        return `Order #${padded}`;
                      }
                      return activeOrderNumber.startsWith('#')
                        ? `Order ${activeOrderNumber}`
                        : `Order #${activeOrderNumber}`;
                    })()}
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium font-sans">
              {dateStr}
            </span>
          </div>

          {/* Row 2: DreamsPOS 4 Channel Tabs [ Dine In | Take Away | Delivery | Table ] */}
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'dine-in' as OrderType, label: 'Dine In', icon: Wine },
              { id: 'takeaway' as OrderType, label: 'Take Away', icon: ShoppingBag },
              { id: 'delivery' as OrderType, label: 'Delivery', icon: Bike },
              { id: 'table', label: 'Table', icon: Flag },
            ].map((channel) => {
              const Icon = channel.icon;
              const isActive =
                channel.id === 'table'
                  ? isTableDropdownOpen
                  : orderType === channel.id;

              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => {
                    if (channel.id === 'table') {
                      setIsTableDropdownOpen((prev) => !prev);
                      if (orderType !== 'dine-in') setOrderType('dine-in');
                    } else {
                      setOrderType(channel.id as OrderType);
                      if (channel.id === 'takeaway') {
                        setTableNumber('To Go');
                      } else if (channel.id === 'delivery') {
                        setTableNumber('Delivery');
                        setIsDeliveryModalOpen(true);
                      } else {
                        if (!tableNumber || tableNumber === 'To Go' || tableNumber === 'Delivery') {
                          setTableNumber('Table 01');
                        }
                      }
                      setIsTableDropdownOpen(false);
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1366D9] text-white shadow-sm'
                      : 'border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{channel.label}</span>
                </button>
              );
            })}
          </div>

          {/* Row 3: Waiter dropdown & Select Customer with [+] and [Edit] */}
          <div className="flex items-center gap-2">
            {/* Waiter Dropdown */}
            <div className="relative w-32 shrink-0" ref={waiterDropdownRef}>
              <button
                type="button"
                onClick={() => setIsWaiterDropdownOpen((prev) => !prev)}
                className="w-full flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 transition dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200"
              >
                <span suppressHydrationWarning className="truncate">{selectedWaiter || 'Waiter'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
              </button>

              {isWaiterDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-50 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900 animate-in fade-in zoom-in-95">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Assign Staff / Waiter
                  </div>
                  {['James Smith', 'Maria Gonzalez', 'Liam O\'Connor', 'Sophia Kim', 'Alex Vance', cashierName || 'Lead Cashier'].map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setSelectedWaiter(name);
                        setIsWaiterDropdownOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 text-xs rounded-lg transition ${
                        selectedWaiter === name
                          ? 'bg-blue-50 text-blue-600 font-bold dark:bg-blue-950/60 dark:text-blue-400'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Select Customer Box */}
            <div className="relative flex-1 flex items-center gap-1.5">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Select Customer"
                className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-800 dark:text-white"
              />

              {/* Blue [+] Add Customer Button */}
              <button
                type="button"
                onClick={() => {
                  setTempCustomerName(customerName);
                  setTempCustomerPhone(customerPhone || '');
                  setIsCustomerModalOpen(true);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1366D9] text-white hover:bg-blue-700 transition shrink-0 shadow-xs"
                title="Add New Customer"
              >
                <Plus className="h-4 w-4" />
              </button>

              {/* Edit / Note Pencil Button */}
              <button
                type="button"
                onClick={() => {
                  setTempCustomerName(customerName);
                  setTempCustomerPhone(customerPhone || '');
                  setIsCustomerModalOpen(true);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 transition shrink-0 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
                title="Edit Customer Details"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Table Selector Dropdown (When Table button clicked or open) */}
          {isTableDropdownOpen && (
            <div
              ref={tableDropdownRef}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3 shadow-lg dark:border-slate-800 dark:bg-slate-800/90 animate-in fade-in zoom-in-95"
            >
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/80 dark:border-slate-700">
                <div className="flex items-center gap-1.5">
                  <Grid2X2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Dining Table Selection
                  </span>
                </div>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800">
                  {tableNumber || 'Table 01'}
                </span>
              </div>

              {/* Search & Zone Filters */}
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={tableSearchQuery}
                  onChange={(e) => setTableSearchQuery(e.target.value)}
                  placeholder="Filter tables..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1.5 mb-2 scrollbar-none text-[11px]">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'main', label: 'Main' },
                  { id: 'vip', label: 'VIP' },
                  { id: 'patio', label: 'Patio' },
                  { id: 'bar', label: 'Bar' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTableZoneFilter(tab.id as any)}
                    className={`rounded-lg px-2 py-1 font-bold transition ${
                      tableZoneFilter === tab.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-40 overflow-y-auto grid grid-cols-2 gap-1.5 scrollbar-thin">
                {filteredTableOptions.map((opt) => {
                  const isSelected = tableNumber === opt.id;
                  const lower = opt.label.toLowerCase();
                  const numOnly = opt.label.replace(/[^0-9]/g, '');
                  const occupiedOrder =
                    occupiedTableMap.get(lower) ||
                    (numOnly ? occupiedTableMap.get(`table ${numOnly}`) : undefined);
                  const isOccupied = !!occupiedOrder && opt.type === 'table';

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectTable(opt)}
                      className={`flex flex-col items-start p-2 rounded-xl border text-left transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/80 dark:border-blue-600 dark:bg-blue-950/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-white truncate">
                          {opt.label}
                        </span>
                        {isSelected ? (
                          <Check className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                        ) : isOccupied ? (
                          <span className="h-2 w-2 rounded-full bg-rose-500" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-emerald-500/60" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        {opt.seats ? `${opt.seats} seats` : opt.zoneLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* Ordered Menus Header & Scrollable Item Cards             */}
        {/* ======================================================== */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/60 shrink-0">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Ordered Menus
          </h3>
          <span className="text-xs text-slate-400 font-medium">
            Total Menus : {totalItems}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3.5 space-y-3 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 pb-4">
          {cart.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center text-center text-slate-400">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 border border-slate-100 text-slate-300 mb-2 dark:border-slate-800 dark:bg-slate-800">
                <Receipt className="h-6 w-6 stroke-1" />
              </div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                No menus selected
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 max-w-[190px]">
                Click on any food card to add to this ticket.
              </p>
            </div>
          ) : (
            cart.map((item, index) => {
              const unitPrice = Number(item.product.price);
              const lineTotal = unitPrice * item.quantity;
              const portionDesc = item.product.portion || item.product.category?.name || 'Medium';
              const isSelected = index === 0;

              return (
                <div
                  key={item.product.id}
                  className={`rounded-2xl border bg-white p-3 shadow-2xs transition dark:bg-slate-800/80 w-full ${
                    isSelected
                      ? 'border-[#1366D9] dark:border-blue-500'
                      : 'border-slate-200/90 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Top Row: Thumbnail, Name & Portion, Stepper, Add Note, Delete Button */}
                  <div className="flex items-center gap-2.5 w-full">
                    {/* Item Image */}
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-700 border border-slate-100 dark:border-slate-800">
                      {item.product.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Utensils className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    {/* Name & Variation */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate dark:text-white">
                        {item.product.name}
                      </h4>
                      <div className="mt-1">
                        <span className="inline-block rounded-md bg-slate-100 dark:bg-slate-700/80 px-2 py-0.5 text-xs font-normal text-slate-600 dark:text-slate-300 truncate max-w-full">
                          {item.itemNotes ? `Note: ${item.itemNotes}` : portionDesc}
                        </span>
                      </div>
                    </div>

                    {/* Stepper [-] qty [+] */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <span className="w-4 text-center font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>

                    {/* Add Note Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNoteModalItem(item.product.id);
                        setNoteInput(item.itemNotes || '');
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-normal text-slate-700 hover:bg-slate-50 transition shrink-0 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {item.itemNotes ? 'View Note' : 'Add Note'}
                    </button>

                    {/* Close / Remove ✕ Button */}
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-500 hover:bg-rose-50 transition shrink-0 dark:border-slate-700 dark:hover:bg-rose-950/40"
                      title="Remove Menu"
                    >
                      <X className="h-3 w-3 stroke-[2]" />
                    </button>
                  </div>

                  {/* 3-Column Item Rate, Amount, Total Row */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-3 text-center text-xs">
                    <div className="text-left">
                      <span className="block text-[11px] text-slate-400 font-normal">Item Rate</span>
                      <span className="font-normal text-slate-600 dark:text-slate-300 font-mono text-xs sm:text-sm">
                        {currencySymbol}{unitPrice % 1 === 0 ? unitPrice.toFixed(0) : unitPrice.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-400 font-normal">Amount</span>
                      <span className="font-normal text-slate-600 dark:text-slate-300 font-mono text-xs sm:text-sm">
                        {currencySymbol}{lineTotal % 1 === 0 ? lineTotal.toFixed(0) : lineTotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-slate-400 font-normal">Total</span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono text-xs sm:text-sm">
                        {currencySymbol}{lineTotal % 1 === 0 ? lineTotal.toFixed(0) : lineTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ======================================================== */}
        {/* Payment Summary, Place Order CTA & 3x2 Action Buttons    */}
        {/* ======================================================== */}
        <div className="border-t border-slate-200/90 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900 shadow-lg shrink-0">
          {/* Payment Summary Header & Breakdown */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Payment Summary
              </h4>
              {!showCouponBar && !activeCouponCode && (
                <button
                  type="button"
                  onClick={() => setShowCouponBar(true)}
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  <Tag className="h-3 w-3" />
                  Have promo code?
                </button>
              )}
            </div>

            {/* Quick Coupon Code Input Bar (Collapsible or if active) */}
            {(showCouponBar || activeCouponCode) && (
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/50 my-1 animate-in fade-in">
                {activeCouponCode ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <Tag className="h-2.5 w-2.5" />
                        {activeCouponCode}
                      </span>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 truncate">
                        {appliedPromoName || 'Deal Applied'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setShowCouponBar(false);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700"
                      title="Remove Coupon"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Tag className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && couponInput.trim()) {
                            applyCoupon(couponInput);
                            setCouponInput('');
                          }
                        }}
                        placeholder="Promo code (e.g. BILL10)..."
                        className="w-full rounded-lg border border-slate-200 bg-white py-1 pl-7 pr-2 text-xs font-mono font-medium text-slate-800 uppercase placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (couponInput.trim()) {
                          applyCoupon(couponInput);
                          setCouponInput('');
                        }
                      }}
                      disabled={!couponInput.trim()}
                      className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCouponBar(false)}
                      className="text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Sub Total</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {currencySymbol}{subtotal.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Tax ({taxRate}%)</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {currencySymbol}{tax.toFixed(2)}
              </span>
            </div>

            {discountPercent > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>
                  Discount {activeCouponCode ? `[${activeCouponCode}]` : ''} ({discountPercent}%)
                </span>
                <span className="font-mono">
                  -{currencySymbol}{((subtotal * discountPercent) / 100).toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-baseline pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Amount to be Paid
              </span>
              <span className="text-lg font-black text-slate-900 font-mono dark:text-white">
                {currencySymbol}{grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Quick Payment Method Pills (Cash / Card / Online) */}
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'Cash' as PaymentMethod, label: 'Cash', icon: Banknote },
              { id: 'Card' as PaymentMethod, label: 'Card', icon: CreditCard },
              { id: 'Online' as PaymentMethod, label: 'Online', icon: QrCode },
            ].map((pm) => {
              const Icon = pm.icon;
              const isSelected = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                      : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{pm.label}</span>
                </button>
              );
            })}
          </div>

          {/* Error notice if any */}
          {errorMessage && (
            <p className="text-xs text-rose-500 text-center font-medium">{errorMessage}</p>
          )}

          {/* Main CTA: Place an Order Button */}
          <motion.button
            type="button"
            disabled={cart.length === 0 || isSubmitting}
            whileTap={{ scale: 0.98 }}
            onClick={handlePlaceOrder}
            className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold text-white shadow-md transition-all duration-150 ${
              cart.length > 0 && !isSubmitting
                ? 'bg-[#1366D9] hover:bg-blue-700 shadow-blue-500/25 cursor-pointer'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none dark:bg-slate-800'
            }`}
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Processing Order...</span>
              </div>
            ) : (
              <span>{orderType === 'delivery' ? 'Dispatch Delivery Order' : 'Place an Order'}</span>
            )}
          </motion.button>

          {/* DreamsPOS 3x2 Action Button Grid [Print | Invoice | Draft] [Cancel | Void | Transactions] */}
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            {/* 1. Print */}
            <button
              type="button"
              onClick={() => {
                if (lastPlacedReceipt) {
                  openReceiptModal(lastPlacedReceipt, false);
                } else if (cart.length > 0) {
                  const previewReceipt = {
                    orderNumber: activeOrderNumber,
                    dateTime: new Date().toISOString(),
                    cashierName: cashierName || selectedWaiter,
                    orderType: tableNumber || 'Table 01',
                    tableNumber: tableNumber || 'Table 01',
                    customerName: customerName || 'Walk-in Guest',
                    items: cart.map((i) => ({
                      id: i.product.id,
                      name: i.product.name,
                      quantity: i.quantity,
                      price: Number(i.product.price),
                      totalPrice: Number(i.product.price) * i.quantity,
                      notes: i.itemNotes,
                    })),
                    totalItems,
                    subtotal,
                    taxRate,
                    taxAmount: tax,
                    discountPercent,
                    discountAmount: (subtotal * discountPercent) / 100,
                    grandTotal,
                    paymentMethod,
                  };
                  openReceiptModal(previewReceipt, false);
                } else {
                  window.print();
                }
              }}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>

            {/* 2. Invoice */}
            <button
              type="button"
              onClick={() => {
                if (lastPlacedReceipt) {
                  openReceiptModal(lastPlacedReceipt, false);
                } else if (cart.length > 0) {
                  const previewReceipt = {
                    orderNumber: activeOrderNumber,
                    dateTime: new Date().toISOString(),
                    cashierName: cashierName || selectedWaiter,
                    orderType: tableNumber || 'Table 01',
                    tableNumber: tableNumber || 'Table 01',
                    customerName: customerName || 'Walk-in Guest',
                    items: cart.map((i) => ({
                      id: i.product.id,
                      name: i.product.name,
                      quantity: i.quantity,
                      price: Number(i.product.price),
                      totalPrice: Number(i.product.price) * i.quantity,
                      notes: i.itemNotes,
                    })),
                    totalItems,
                    subtotal,
                    taxRate,
                    taxAmount: tax,
                    discountPercent,
                    discountAmount: (subtotal * discountPercent) / 100,
                    grandTotal,
                    paymentMethod,
                  };
                  openReceiptModal(previewReceipt, false);
                } else {
                  toast.info('No active items to invoice');
                }
              }}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Invoice</span>
            </button>

            {/* 3. Draft */}
            <button
              type="button"
              onClick={() => {
                if (cart.length === 0) {
                  toast.info('Cart is empty. Add items before saving as draft.');
                  return;
                }
                holdCurrentOrder();
                toast.success('Order saved to Drafts!');
              }}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Draft</span>
            </button>

            {/* 4. Cancel */}
            <button
              type="button"
              onClick={() => {
                if (cart.length === 0) return;
                if (confirm('Cancel current order and clear ticket?')) {
                  clearCart();
                  toast.info('Order ticket cleared');
                }
              }}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-950/40 transition"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>

            {/* 5. Void (Requires Supervisor 4-Digit PIN Override) */}
            <button
              type="button"
              onClick={() => {
                if (cart.length === 0) {
                  toast.info('Active ticket is already empty');
                  return;
                }
                setSupervisorModal({
                  isOpen: true,
                  title: 'Supervisor PIN: Void Ticket',
                  description: `Enter 4-digit Manager PIN to void ticket #${activeOrderNumber} (${currencySymbol}${grandTotal.toFixed(2)})`,
                  actionType: 'void',
                  amount: grandTotal,
                  onSuccess: () => {
                    clearCart();
                    setCustomerName('');
                    setTableNumber('Table 01');
                    toast.warning(`Ticket #${activeOrderNumber} voided with Supervisor Authorization`);
                  },
                });
              }}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>Void</span>
            </button>

            {/* 6. Transactions */}
            <button
              type="button"
              onClick={() => setShowHeldOrdersModal(true)}
              className="flex items-center justify-center gap-1 py-2 px-1 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              <History className="h-3.5 w-3.5" />
              <span>Transactions</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* Quick Add / Edit Customer Modal                         */}
        {/* ======================================================== */}
        {isCustomerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Customer Information
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleQuickCustomerSave} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={tempCustomerName}
                    onChange={(e) => setTempCustomerName(e.target.value)}
                    placeholder="e.g. John Doe, Sarah Jenkins..."
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={tempCustomerPhone}
                    onChange={(e) => setTempCustomerPhone(e.target.value)}
                    placeholder="e.g. +1 555-0192"
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCustomerModalOpen(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#1366D9] py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Save Customer
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* Item Note Modal                                         */}
        {/* ======================================================== */}
        {activeNoteModalItem !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 animate-in zoom-in-95 duration-150">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                Special Preparation Note
              </h3>
              <textarea
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g. Less spicy, extra sauce, allergy info..."
                className="w-full h-24 rounded-2xl border border-slate-200 p-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => setActiveNoteModalItem(null)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateItemNotes(activeNoteModalItem, noteInput);
                    setActiveNoteModalItem(null);
                  }}
                  className="flex-1 rounded-xl bg-[#1366D9] py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* Held Orders / Draft Transactions Modal                  */}
        {/* ======================================================== */}
        {showHeldOrdersModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Held Orders & Drafts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHeldOrdersModal(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {heldOrders.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <p className="text-xs">No held orders in draft state.</p>
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-2">
                  {heldOrders.map((held) => (
                    <div
                      key={held.id}
                      className="p-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 flex items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            #{held.orderNumber}
                          </span>
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                            {held.tableNumber}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {held.customerName || 'Walk-in'} • {held.cart?.length || 0} items • {currencySymbol}{held.grandTotal.toFixed(2)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            recallHeldOrder(held.id);
                            setShowHeldOrdersModal(false);
                            toast.success(`Recalled order #${held.orderNumber}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#1366D9] text-xs font-bold text-white hover:bg-blue-700"
                        >
                          Recall
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHeldOrder(held.id)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                          title="Delete draft"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* Order Completed Receipt Modal                           */}
        {/* ======================================================== */}
        {completedOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl text-center space-y-4 dark:border-slate-800 dark:bg-slate-900 animate-in zoom-in-95 duration-150">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Order Successfully Placed!
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ticket dispatched to kitchen station.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs space-y-2 text-left dark:border-slate-700 dark:bg-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order ID:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    #{completedOrderModal.order_number}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Table:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {completedOrderModal.table_number || tableNumber || 'Table 01'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total:</span>
                  <span className="font-bold text-blue-600">
                    {currencySymbol}{Number(completedOrderModal.grand_total).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (lastPlacedReceipt) {
                      openReceiptModal(lastPlacedReceipt, false);
                    } else {
                      window.print();
                    }
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCompletedOrderModal(null);
                    clearCart();
                  }}
                  className="flex-1 rounded-2xl bg-[#1366D9] py-3 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ======================================================== */}
        {/* Delivery Dispatch & Personal Rider Modal                */}
        {/* ======================================================== */}
        <DeliveryDispatchModal
          isOpen={isDeliveryModalOpen}
          onClose={() => setIsDeliveryModalOpen(false)}
          onOrderDispatched={(confirmed) => {
            setDeliveryData({
              address: confirmed.delivery_address,
              riderName: confirmed.rider_name,
              fee: confirmed.delivery_fee,
            });
            generateNextOrderNumber();
            if (onOrderSuccess) onOrderSuccess(confirmed);
          }}
        />

        {/* Supervisor 4-Digit PIN Override Modal */}
        <SupervisorPinModal
          isOpen={supervisorModal.isOpen}
          title={supervisorModal.title}
          description={supervisorModal.description}
          actionType={supervisorModal.actionType}
          amount={supervisorModal.amount}
          cashierName={cashierName || 'Cashier Terminal #01'}
          onSuccess={supervisorModal.onSuccess}
          onClose={() => setSupervisorModal((prev) => ({ ...prev, isOpen: false }))}
        />
      </aside>
    </>
  );
}
