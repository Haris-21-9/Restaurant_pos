'use client';

import React, { useState, useMemo } from 'react';
import {
  Layers,
  ArrowLeft,
  Flame,
  ChefHat,
  Pizza,
  Coffee,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { KdsOrder } from '@/app/page';

interface StationRoutingViewProps {
  orders: KdsOrder[];
  isDark: boolean;
  onBackToKds: () => void;
}

export default function StationRoutingView({
  orders,
  isDark,
  onBackToKds,
}: StationRoutingViewProps) {
  const stationDefs = [
    { id: 'Grill & Curry Station', label: 'Grill & Curry', icon: Flame, color: 'from-amber-500 to-red-600' },
    { id: 'Burger & Fryer Station', label: 'Burger & Fryer', icon: ChefHat, color: 'from-orange-500 to-amber-600' },
    { id: 'Pizza Oven', label: 'Pizza Oven', icon: Flame, color: 'from-red-500 to-rose-600' },
    { id: 'Kitchen', label: 'Main Kitchen', icon: ChefHat, color: 'from-emerald-500 to-teal-600' },
    { id: 'Bar & Counter', label: 'Bar & Counter', icon: Coffee, color: 'from-blue-500 to-indigo-600' },
  ];

  // Active tickets
  const activeOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        o.status === 'Pending' ||
        !o.status ||
        o.status === 'Preparing' ||
        o.status === 'Ready'
    );
  }, [orders]);

  const getStationOrders = (stationName: string) => {
    return activeOrders.filter((ord) => {
      return (ord.order_items || []).some((item) => {
        const st = item.product?.category?.station || item.product?.category?.name || 'Kitchen';
        return st.toLowerCase().includes(stationName.toLowerCase().split(' ')[0]);
      });
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none">
      {/* Top Header */}
      <div
        className={`flex items-center justify-between px-6 py-3.5 border-b shadow-xs ${
          isDark ? 'bg-[#111726] border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToKds}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Live KDS</span>
          </button>

          <div>
            <h2 className="text-base font-black tracking-tight leading-tight flex items-center gap-2">
              Station Routing Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Dishes dispatched across dedicated cook lines
            </p>
          </div>
        </div>
      </div>

      {/* 5-Column Station Grid */}
      <div className="flex-1 overflow-x-auto overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 min-w-[1100px]">
          {stationDefs.map((station) => {
            const stationOrders = getStationOrders(station.id);
            const Icon = station.icon;

            return (
              <div
                key={station.id}
                className={`flex flex-col rounded-3xl border overflow-hidden shadow-xs ${
                  isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
                }`}
              >
                {/* Station Column Header */}
                <div
                  className={`p-3.5 border-b flex items-center justify-between ${
                    isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr ${station.color} text-white shadow-sm`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                        {station.label}
                      </h3>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {stationOrders.length} active tickets
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tickets in Station */}
                <div className="p-3 space-y-2.5 flex-1 overflow-y-auto max-h-[70vh]">
                  {stationOrders.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      Line Clear
                    </div>
                  ) : (
                    stationOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className={`rounded-2xl border p-3 space-y-1.5 shadow-2xs ${
                          isDark
                            ? 'border-slate-800 bg-slate-900/50'
                            : 'border-slate-200/80 bg-slate-50/70'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[11px] font-mono font-bold">
                          <span className="text-orange-500">{ord.order_number}</span>
                          <span className="text-slate-400">{ord.table_number || 'To Go'}</span>
                        </div>

                        <div className="space-y-1 text-xs">
                          {(ord.order_items || [])
                            .filter((it) => {
                              const itStation =
                                it.product?.category?.station ||
                                it.product?.category?.name ||
                                'Kitchen';
                              return itStation
                                .toLowerCase()
                                .includes(station.id.toLowerCase().split(' ')[0]);
                            })
                            .map((it) => (
                              <div key={it.id} className="flex justify-between font-semibold">
                                <span>
                                  {it.quantity}x {it.product?.name || it.product_name}
                                </span>
                              </div>
                            ))}
                        </div>

                        <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 font-mono">
                          <span>Status: {ord.status || 'Pending'}</span>
                          <span>{ord.created_at ? ord.created_at.slice(11, 16) : ''}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
