'use client';

import React, { useRef, useState, useEffect, useMemo } from 'react';
import useSWR from 'swr';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Wine,
  ShoppingBag,
  Car,
  Bell,
  CheckCircle2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { Order, fetchOrders } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import OrderSettlementModal from './OrderSettlementModal';

export default function RecentOrdersBar() {
  const {
    activeRecentOrderFilter,
    setActiveRecentOrderFilter,
    activeOrderNumber,
    setActiveOrderNumber,
    setCustomerName,
    setTableNumber,
    currencySymbol,
    cashierName,
  } = useCart();

  const { data: ordersData, mutate } = useSWR<Order[]>('/orders', fetchOrders, {
    revalidateOnFocus: true,
    refreshInterval: 8000,
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const [settlementOrder, setSettlementOrder] = useState<Order | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Listen for custom event from CashierRealtimeListener toast action
  useEffect(() => {
    const handleOpenSettlementEvent = (e: any) => {
      const orderToSettle = e.detail;
      if (orderToSettle) {
        setSettlementOrder(orderToSettle);
        setIsModalOpen(true);
      }
    };

    window.addEventListener('open-order-settlement', handleOpenSettlementEvent);
    return () => window.removeEventListener('open-order-settlement', handleOpenSettlementEvent);
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -300 : 300;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const orders = ordersData || [];

  // Filter tabs matching DreamsPOS reference: All Orders, Dine In, Take Away, Delivery, Table
  const filterTabs = [
    { id: 'all', label: 'All Orders' },
    { id: 'dine-in', label: 'Dine In' },
    { id: 'takeaway', label: 'Take Away' },
    { id: 'delivery', label: 'Delivery' },
    { id: 'table', label: 'Table' },
  ];

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const status = (ord.status || 'Pending').toLowerCase().trim();
      const deliveryStatus = ((ord as any).delivery_status || '').toLowerCase().trim();
      const paymentStatus = ((ord as any).payment_status || '').toLowerCase().trim();
      const notes = (ord.notes || '').toLowerCase();
      const tableStr = (ord.table_number || '').toLowerCase();
      const isDineIn = tableStr.includes('dine') || (tableStr.includes('table') && !tableStr.includes('take'));
      const isDelivery = tableStr.includes('delivery') || ((ord as any).order_type || '').toLowerCase().includes('delivery');
      const isTakeaway = tableStr.includes('take') || tableStr.includes('to go') || (!isDineIn && !isDelivery && !tableStr);
      const isTable = Boolean(ord.table_number && ord.table_number.toLowerCase().includes('table'));

      const isCompleted =
        status === 'completed' ||
        status === 'served' ||
        status === 'delivered' ||
        status === 'cancelled' ||
        status === 'void' ||
        status === 'paid' ||
        deliveryStatus === 'delivered' ||
        deliveryStatus === 'completed' ||
        deliveryStatus === 'cancelled' ||
        (isDelivery && paymentStatus === 'paid') ||
        notes.includes('order cancelled') ||
        notes.includes('payment received') ||
        notes.includes('delivered & completed');

      // Exclude completed/delivered/cancelled orders from active carousel
      if (isCompleted) return false;

      if (activeRecentOrderFilter === 'all') return true;
      if (activeRecentOrderFilter === 'dine-in') return isDineIn;
      if (activeRecentOrderFilter === 'takeaway') return isTakeaway;
      if (activeRecentOrderFilter === 'delivery') return isDelivery;
      if (activeRecentOrderFilter === 'table') return isTable;
      return true;
    });
  }, [orders, activeRecentOrderFilter]);

  const getChannelDetails = (ord: Order) => {
    const tableStr = (ord.table_number || '').toLowerCase();
    if (tableStr.includes('delivery')) {
      return { label: 'Delivery', icon: Car };
    }
    if (tableStr.includes('take') || tableStr.includes('to go')) {
      return { label: 'Take Away', icon: ShoppingBag };
    }
    if (tableStr.includes('table')) {
      return { label: 'Table', icon: Bell };
    }
    if (ord.table_number) {
      return { label: 'Dine In', icon: Wine };
    }
    return { label: 'Take Away', icon: ShoppingBag };
  };

  const formatOrderTime = (isoString?: string) => {
    if (!isoString) return '12:00 PM';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return '12:00 PM';
    }
  };

  const getOrderElapsedInfo = (ord: Order) => {
    const createdAt = ord.created_at ? new Date(ord.created_at).getTime() : Date.now() - 15 * 60 * 1000;
    const elapsedMinutes = Math.max(1, Math.floor((Date.now() - createdAt) / (60 * 1000)));
    const isReady = (ord.status || '').toLowerCase() === 'ready';
    const isCompleted = (ord.status || '').toLowerCase() === 'completed';

    const isDelivery =
      (ord.table_number || '').toLowerCase().includes('delivery') ||
      ((ord as any).order_type || '').toLowerCase().includes('delivery');
    const orderNotes = ord.notes || '';

    const isPendingClaim =
      (ord.status || '').toUpperCase() === 'OPEN_FOR_CLAIM' ||
      ((ord as any).delivery_status || '').toUpperCase() === 'OPEN_FOR_CLAIM' ||
      (orderNotes.includes('Unassigned (Open Pool)') && (ord.status || '').toUpperCase() !== 'COMPLETED');

    if (isPendingClaim) {
      return {
        badgeText: 'Pending Claim',
        badgeBg: 'bg-amber-500 text-white animate-pulse',
        progressWidth: '40%',
        progressBarBg: 'bg-amber-500',
        timerStr: 'Pool Live',
        isOverdue: false,
      };
    }

    const isPickedUp =
      isDelivery &&
      (((ord as any).delivery_status || '').toUpperCase() === 'PICKED_UP' ||
        ((ord as any).delivery_status || '').toUpperCase() === 'OUT_FOR_DELIVERY' ||
        (ord.status || '').toUpperCase() === 'PICKED_UP' ||
        (ord.status || '').toUpperCase() === 'OUT_FOR_DELIVERY' ||
        Boolean((ord as any).picked_up_at) ||
        orderNotes.includes('[Bag Picked Up at'));

    if (isPickedUp) {
      const estimatedTripMinutes: number =
        Number((ord as any).estimated_minutes) ||
        (orderNotes.match(/Maps Est:\s*(\d+)m/i)?.[1]
          ? Number(orderNotes.match(/Maps Est:\s*(\d+)m/i)![1])
          : 25);

      const pickedUpTime = (() => {
        if ((ord as any).picked_up_at) {
          const t = new Date((ord as any).picked_up_at).getTime();
          if (!isNaN(t) && t > 0) return t;
        }
        const noteMatch = orderNotes.match(/\[Bag Picked Up at [^•]+•\s*([^\]]+)\]/);
        if (noteMatch?.[1]) {
          const t = new Date(noteMatch[1].trim()).getTime();
          if (!isNaN(t) && t > 0) return t;
        }
        const t = new Date(ord.updated_at || ord.created_at).getTime();
        return !isNaN(t) && t > 0 ? t : Date.now();
      })();

      const transitMin = Math.max(0, Math.floor((Date.now() - pickedUpTime) / 60000));
      const remainingMin = Math.max(0, estimatedTripMinutes - transitMin);
      const isOverdue = transitMin > estimatedTripMinutes;
      const pct = Math.min(100, Math.max(10, Math.round((transitMin / estimatedTripMinutes) * 100)));

      return {
        badgeText: isOverdue ? `+${transitMin - estimatedTripMinutes}m Late` : `~${remainingMin}m Left`,
        badgeBg: isOverdue ? 'bg-rose-500 text-white' : 'bg-sky-500 text-white',
        progressWidth: `${pct}%`,
        progressBarBg: isOverdue ? 'bg-rose-500' : 'bg-sky-500',
        timerStr: `${transitMin}m Transit`,
        isOverdue: isOverdue,
      };
    }

    if (isReady) {
      return {
        badgeText: 'Ready',
        badgeBg: 'bg-emerald-500 text-white',
        progressWidth: '100%',
        progressBarBg: 'bg-emerald-500',
        timerStr: `${elapsedMinutes} Mins`,
        isOverdue: false,
      };
    }

    if (elapsedMinutes > 25) {
      return {
        badgeText: `-${elapsedMinutes - 20} Mins`,
        badgeBg: 'bg-rose-500 text-white',
        progressWidth: '100%',
        progressBarBg: 'bg-rose-500',
        timerStr: `${elapsedMinutes}:00`,
        isOverdue: true,
      };
    }

    const pct = Math.min(100, Math.max(15, Math.round((elapsedMinutes / 20) * 100)));
    return {
      badgeText: `${Math.max(5, 20 - elapsedMinutes)} Mins`,
      badgeBg: 'bg-emerald-500 text-white',
      progressWidth: `${pct}%`,
      progressBarBg: 'bg-emerald-500',
      timerStr: `${elapsedMinutes}:00`,
      isOverdue: false,
    };
  };

  return (
    <div className="w-full space-y-3 select-none pb-3 border-b border-slate-200/80 dark:border-slate-800">
      {/* Header: Recent Orders Title, Tabs, and Arrow Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans">
            Recent Orders
          </h3>

          {/* DreamsPOS Styled Filter Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {filterTabs.map((tab) => {
              const isActive =
                activeRecentOrderFilter === tab.id ||
                (tab.id === 'all' && (!activeRecentOrderFilter || activeRecentOrderFilter === 'all'));

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveRecentOrderFilter(tab.id as any)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1366D9] text-white shadow-xs font-bold'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Carousel Arrow Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scroll('left')}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            title="Previous Orders"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            title="Next Orders"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel of DreamsPOS Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white/60 p-4 text-center dark:border-slate-800 dark:bg-slate-900/40">
          <p className="text-xs font-medium text-slate-400">
            No active orders for this filter.
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex items-center gap-3 overflow-x-auto scrollbar-none pb-1 scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {filteredOrders.map((ord) => {
            const channel = getChannelDetails(ord);
            const ChannelIcon = channel.icon;
            const timeStr = formatOrderTime(ord.created_at);
            const timing = getOrderElapsedInfo(ord);
            const isSelected = activeOrderNumber === ord.order_number;

            return (
              <motion.div
                key={ord.id}
                whileHover={{ y: -2 }}
                onClick={() => {
                  setActiveOrderNumber(ord.order_number);
                  if (ord.customer_name) setCustomerName(ord.customer_name);
                  if (ord.table_number) setTableNumber(ord.table_number);
                  setSettlementOrder(ord);
                  setIsModalOpen(true);
                }}
                className={`min-w-[220px] max-w-[240px] shrink-0 rounded-xl border bg-white p-3 shadow-2xs transition-all duration-150 cursor-pointer dark:bg-slate-900 ${
                  isSelected
                    ? 'border-[#1366D9] ring-2 ring-[#1366D9]/20'
                    : 'border-slate-200/90 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                {/* Top Row: Info & Badges */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 font-mono block">
                      #{ord.order_number || ord.id}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[110px] mt-0.5">
                      {ord.customer_name || 'Walk-in Guest'}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {timeStr}
                      {ord.table_number && ` • ${ord.table_number}`}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {/* Order Type Badge */}
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                      <ChannelIcon className="h-3 w-3" />
                      <span>{channel.label}</span>
                    </span>

                    {/* Time pill */}
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${timing.badgeBg}`}>
                      <Clock className="h-2.5 w-2.5" />
                      <span>{timing.badgeText}</span>
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Progress bar & duration */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${timing.progressBarBg}`}
                      style={{ width: timing.progressWidth }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-medium text-slate-400 shrink-0 flex items-center gap-0.5">
                    <Clock className="h-2.5 w-2.5" />
                    {timing.timerStr}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Order Settlement Modal */}
      <OrderSettlementModal
        order={settlementOrder}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSettlementOrder(null);
        }}
        onSettled={() => {
          mutate();
        }}
        onCancelled={() => {
          mutate();
        }}
        currencySymbol={currencySymbol}
        cashierName={cashierName}
      />
    </div>
  );
}
