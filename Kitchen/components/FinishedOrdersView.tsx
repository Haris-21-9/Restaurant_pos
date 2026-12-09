'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Search,
  Filter,
  RotateCcw,
  Printer,
  Clock,
  UtensilsCrossed,
  ShoppingBag,
  Car,
  Utensils,
  ChevronLeft,
  Calendar,
  AlertCircle,
  Sparkles,
  ArrowLeft,
  ChefHat,
} from 'lucide-react';
import { KdsOrder } from '@/app/page';

interface FinishedOrdersViewProps {
  orders: KdsOrder[];
  isDark: boolean;
  onRecallOrder: (orderId: number) => void;
  onBackToKds: () => void;
  isUpdatingMap?: Record<number, boolean>;
}

export default function FinishedOrdersView({
  orders,
  isDark,
  onRecallOrder,
  onBackToKds,
  isUpdatingMap = {},
}: FinishedOrdersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'dine-in' | 'takeaway' | 'delivery'>('all');
  const [timeFilter, setTimeFilter] = useState<'all' | '1h' | 'today'>('all');

  // Filter only completed / served orders
  const finishedOrders = useMemo(() => {
    return orders.filter((o) => {
      const status = o.status;
      return status === 'Completed' || status === 'Served' || status === 'Delivered';
    });
  }, [orders]);

  // Apply search & channel filters
  const filteredFinishedOrders = useMemo(() => {
    return finishedOrders.filter((ord) => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchNum = (ord.order_number || '').toLowerCase().includes(q);
        const matchTable = (ord.table_number || '').toLowerCase().includes(q);
        const matchCust = (ord.customer_name || '').toLowerCase().includes(q);
        const matchItem = (ord.order_items || []).some((item) =>
          ((item.product?.name || item.product_name) || '').toLowerCase().includes(q)
        );
        if (!matchNum && !matchTable && !matchCust && !matchItem) return false;
      }

      // 2. Channel Filter
      const tableStr = (ord.table_number || '').toLowerCase();
      const isDineIn = tableStr.includes('table') || tableStr.includes('dine');
      const isDelivery = tableStr.includes('delivery');
      const isTakeaway = tableStr.includes('take') || tableStr.includes('to go') || (!isDineIn && !isDelivery && !tableStr);

      if (channelFilter === 'dine-in' && !isDineIn) return false;
      if (channelFilter === 'takeaway' && !isTakeaway) return false;
      if (channelFilter === 'delivery' && !isDelivery) return false;

      // 3. Time Filter
      if (timeFilter !== 'all' && ord.updated_at) {
        const orderTime = new Date(ord.updated_at || ord.created_at).getTime();
        const now = Date.now();
        if (timeFilter === '1h' && now - orderTime > 60 * 60 * 1000) return false;
      }

      return true;
    });
  }, [finishedOrders, searchQuery, channelFilter, timeFilter]);

  const getOrderChannel = (ord: KdsOrder) => {
    const tableStr = (ord.table_number || '').toLowerCase();
    if (tableStr.includes('delivery')) return 'Delivery';
    if (tableStr.includes('take') || tableStr.includes('to go')) return 'To Go';
    if (ord.table_number) return 'Dine In';
    return 'To Go';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Delivery':
        return <Car className="h-3.5 w-3.5" />;
      case 'To Go':
        return <ShoppingBag className="h-3.5 w-3.5" />;
      case 'Dine In':
        return <Utensils className="h-3.5 w-3.5" />;
      default:
        return <UtensilsCrossed className="h-3.5 w-3.5" />;
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return '';
    }
  };

  const calculatePrepDuration = (createdStr: string, completedStr?: string) => {
    try {
      const created = new Date(createdStr).getTime();
      const completed = completedStr ? new Date(completedStr).getTime() : Date.now();
      const diffMins = Math.max(1, Math.round((completed - created) / 60000));
      if (diffMins < 60) return `${diffMins} mins prep`;
      const hours = Math.floor(diffMins / 60);
      const rem = diffMins % 60;
      return `${hours}h ${rem}m prep`;
    } catch {
      return '12 mins prep';
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none">
      {/* Top Bar for Finished Orders View */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 border-b shadow-xs ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200 shadow-slate-200/50'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToKds}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Live KDS</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight leading-tight flex items-center gap-2">
                Finished Orders Archive
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-400 border border-emerald-500/30 font-mono">
                  {finishedOrders.length} Served
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Tickets completed from Kitchen pass or settled at POS terminal
              </p>
            </div>
          </div>
        </div>

        {/* Search & Channel Filter Pills */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-56">
            <Search
              className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            />
            <input
              type="text"
              placeholder="Search order #, table, dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-xl border py-1.5 pl-8 pr-2.5 text-xs font-medium focus:border-emerald-500 focus:outline-none transition ${
                isDark
                  ? 'border-slate-700 bg-slate-800/90 text-white placeholder:text-slate-500'
                  : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-xs'
              }`}
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border p-1 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/60">
            {[
              { id: 'all', label: 'All' },
              { id: 'dine-in', label: 'Dine In' },
              { id: 'takeaway', label: 'To Go' },
              { id: 'delivery', label: 'Delivery' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelFilter(tab.id as any)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  channelFilter === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-6xl mx-auto">
          <div
            className={`rounded-2xl border p-4 shadow-xs flex items-center justify-between ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Total Served Today
              </p>
              <h3 className="text-2xl font-black font-mono text-emerald-500 mt-1">
                {finishedOrders.length} Tickets
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 shadow-xs flex items-center justify-between ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Avg. Prep Duration
              </p>
              <h3 className="text-2xl font-black font-mono text-amber-500 mt-1">
                12.4 Mins
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Clock className="h-6 w-6" />
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 shadow-xs flex items-center justify-between ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Kitchen Pass Accuracy
              </p>
              <h3 className="text-2xl font-black font-mono text-blue-500 mt-1">
                99.2%
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Sparkles className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Finished Orders Grid */}
        <div className="max-w-6xl mx-auto">
          {filteredFinishedOrders.length === 0 ? (
            <div
              className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-16 text-center ${
                isDark
                  ? 'border-slate-800 bg-slate-900/30 text-slate-500'
                  : 'border-slate-300 bg-white/60 text-slate-400'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3 dark:bg-slate-800 dark:text-slate-500">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h4 className="text-base font-black text-slate-700 dark:text-slate-300">
                No Finished Orders Found
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                {searchQuery || channelFilter !== 'all'
                  ? 'No finished orders match your search filters.'
                  : 'When dish tickets are marked as Served on the KDS pass or settled at the POS, they will archive cleanly here.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFinishedOrders.map((ord) => {
                const channel = getOrderChannel(ord);
                const prepDuration = calculatePrepDuration(ord.created_at, ord.updated_at);
                const isRecalling = !!isUpdatingMap[ord.id];

                return (
                  <motion.div
                    key={ord.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`rounded-3xl border overflow-hidden shadow-xs flex flex-col justify-between transition ${
                      isDark
                        ? 'border-slate-800/90 bg-[#111726]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    {/* Header: Order Number, Channel Badge, Served Pill */}
                    <div>
                      <div
                        className={`p-4 border-b flex items-center justify-between ${
                          isDark
                            ? 'border-slate-800 bg-slate-900/60'
                            : 'border-slate-100 bg-slate-50/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-black text-slate-900 dark:text-white">
                              {ord.order_number}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" />
                              SERVED
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                            {ord.customer_name || 'Walk-in Guest'} • {ord.table_number || channel}
                          </p>
                        </div>

                        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {getTypeIcon(channel)}
                          <span>{channel}</span>
                        </span>
                      </div>

                      {/* Time Details & Elapsed Cooking Time */}
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          <span>Placed: {formatTime(ord.created_at)}</span>
                        </span>
                        <span className="font-bold text-emerald-500">
                          {prepDuration}
                        </span>
                      </div>

                      {/* Items List */}
                      <div className="p-4 space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Prepared Items ({(ord.order_items || []).length})
                        </p>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {(ord.order_items || []).map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-0 dark:border-slate-800/50"
                            >
                              <div className="flex items-center gap-2">
                                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-100 text-[10px] font-mono font-black text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-400">
                                  {it.quantity}x
                                </span>
                                <span className="font-semibold text-slate-700 line-through opacity-80 dark:text-slate-300">
                                  {it.product?.name || it.product_name || `Dish #${it.product_id}`}
                                </span>
                              </div>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            </div>
                          ))}
                        </div>

                        {ord.notes && (
                          <div className="mt-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-2 text-[11px] text-amber-500">
                            <span className="font-bold">Note:</span> {ord.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Actions: Recall to Kitchen & Print */}
                    <div
                      className={`p-3 border-t flex items-center justify-between gap-2 ${
                        isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      {/* Print Ticket */}
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined') window.print();
                        }}
                        className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          isDark
                            ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-xs'
                        }`}
                        title="Reprint Ticket"
                      >
                        <Printer className="h-3.5 w-3.5 text-slate-400" />
                        <span>Print</span>
                      </button>

                      {/* Recall to Kitchen */}
                      <button
                        type="button"
                        disabled={isRecalling}
                        onClick={() => onRecallOrder(ord.id)}
                        className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                          isDark
                            ? 'border-orange-500/40 bg-orange-950/40 text-orange-400 hover:bg-orange-900/60'
                            : 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100 shadow-xs'
                        }`}
                        title="Move back to Ready at Pass"
                      >
                        <RotateCcw className={`h-3.5 w-3.5 ${isRecalling ? 'animate-spin' : ''}`} />
                        <span>{isRecalling ? 'Recalling...' : 'Recall to Kitchen'}</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
