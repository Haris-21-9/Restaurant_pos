'use client';

import React, { useState, useMemo } from 'react';
import {
  UtensilsCrossed,
  ArrowLeft,
  Search,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { KdsOrder } from '@/app/page';

interface PrepSummaryViewProps {
  orders: KdsOrder[];
  isDark: boolean;
  onBackToKds: () => void;
}

export default function PrepSummaryView({
  orders,
  isDark,
  onBackToKds,
}: PrepSummaryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('All');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  // Active orders (Pending & Preparing)
  const activeOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        o.status === 'Pending' ||
        !o.status ||
        o.status === 'Preparing' ||
        o.status === 'In Kitchen'
    );
  }, [orders]);

  // Aggregate items
  const consolidatedItems = useMemo(() => {
    const map: Record<
      string,
      {
        name: string;
        station: string;
        totalQty: number;
        pendingQty: number;
        processQty: number;
        orderNumbers: string[];
      }
    > = {};

    activeOrders.forEach((order) => {
      const isPending = order.status === 'Pending' || !order.status;
      (order.order_items || []).forEach((item) => {
        const name = item.product?.name || item.product_name || `Dish #${item.product_id}`;
        const station = item.product?.category?.station || item.product?.category?.name || 'Main Kitchen';

        if (!map[name]) {
          map[name] = {
            name,
            station,
            totalQty: 0,
            pendingQty: 0,
            processQty: 0,
            orderNumbers: [],
          };
        }

        map[name].totalQty += item.quantity;
        if (isPending) {
          map[name].pendingQty += item.quantity;
        } else {
          map[name].processQty += item.quantity;
        }
        if (!map[name].orderNumbers.includes(order.order_number)) {
          map[name].orderNumbers.push(order.order_number);
        }
      });
    });

    return Object.values(map).sort((a, b) => b.totalQty - a.totalQty);
  }, [activeOrders]);

  const stations = useMemo(() => {
    const set = new Set<string>();
    consolidatedItems.forEach((i) => set.add(i.station));
    return ['All', ...Array.from(set)];
  }, [consolidatedItems]);

  const filteredItems = useMemo(() => {
    return consolidatedItems.filter((item) => {
      if (selectedStation !== 'All' && item.station !== selectedStation) return false;
      if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())) {
        return false;
      }
      return true;
    });
  }, [consolidatedItems, selectedStation, searchQuery]);

  const toggleCheck = (name: string) => {
    setCheckedItems((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none">
      {/* Top Header */}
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
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight leading-tight flex items-center gap-2">
                Live Kitchen Prep Summary
                <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-black text-indigo-400 border border-indigo-500/30 font-mono">
                  {consolidatedItems.reduce((acc, i) => acc + i.totalQty, 0)} Total Dishes
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Consolidated batch cooking count across all active kitchen tickets
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-56">
          <Search
            className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          />
          <input
            type="text"
            placeholder="Search dish name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full rounded-xl border py-1.5 pl-8 pr-2.5 text-xs font-medium focus:border-indigo-500 focus:outline-none transition ${
              isDark
                ? 'border-slate-700 bg-slate-800/90 text-white placeholder:text-slate-500'
                : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-xs'
            }`}
          />
        </div>
      </div>

      {/* Station Pills */}
      <div
        className={`px-6 py-2.5 border-b flex items-center gap-1.5 overflow-x-auto text-xs ${
          isDark ? 'bg-[#0e1422] border-slate-800' : 'bg-slate-100/80 border-slate-200'
        }`}
      >
        <span className="font-bold text-slate-400 mr-2 flex items-center gap-1">
          <Layers className="h-3.5 w-3.5" /> Station:
        </span>
        {stations.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setSelectedStation(st)}
            className={`rounded-lg px-3 py-1 font-bold transition whitespace-nowrap ${
              selectedStation === st
                ? 'bg-indigo-600 text-white shadow-xs'
                : isDark
                ? 'bg-slate-800/80 text-slate-400 hover:text-white'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Dishes List */}
      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        <div className="max-w-4xl mx-auto space-y-3">
          {filteredItems.length === 0 ? (
            <div
              className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-16 text-center ${
                isDark ? 'border-slate-800 text-slate-500' : 'border-slate-300 text-slate-400'
              }`}
            >
              <UtensilsCrossed className="h-10 w-10 mb-2 stroke-1 opacity-70" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No Prep Dishes Active
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                New incoming orders from POS will aggregate cooking portions here.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isChecked = !!checkedItems[item.name];
              return (
                <div
                  key={item.name}
                  onClick={() => toggleCheck(item.name)}
                  className={`rounded-2xl border p-4 shadow-xs flex items-center justify-between cursor-pointer transition ${
                    isChecked
                      ? 'border-emerald-500/40 bg-emerald-500/5 opacity-60'
                      : isDark
                      ? 'border-slate-800 bg-[#111726] hover:border-slate-700'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-lg font-black transition ${
                        isChecked
                          ? 'bg-emerald-500 text-white'
                          : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      }`}
                    >
                      {item.totalQty}x
                    </div>

                    <div>
                      <h3
                        className={`text-sm font-bold flex items-center gap-2 ${
                          isChecked
                            ? 'line-through text-slate-400'
                            : isDark
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {item.name}
                        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-400">
                          {item.station}
                        </span>
                      </h3>

                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span>Orders: {item.orderNumbers.join(', ')}</span>
                        {item.pendingQty > 0 && (
                          <span className="text-rose-400 font-bold">({item.pendingQty} New)</span>
                        )}
                        {item.processQty > 0 && (
                          <span className="text-amber-400 font-bold">({item.processQty} Cooking)</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${
                        isChecked
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {isChecked ? 'Batch Done' : 'Cooking'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
