'use client';

import React from 'react';
import {
  TrendingUp,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Flame,
  Award,
  Zap,
  BarChart2,
} from 'lucide-react';
import { KdsOrder } from '@/app/page';

interface KitchenAnalyticsViewProps {
  orders: KdsOrder[];
  isDark: boolean;
  onBackToKds: () => void;
}

export default function KitchenAnalyticsView({
  orders,
  isDark,
  onBackToKds,
}: KitchenAnalyticsViewProps) {
  const servedOrders = orders.filter(
    (o) => o.status === 'Completed' || o.status === 'Served' || o.status === 'Delivered'
  );
  const activeOrders = orders.filter(
    (o) => o.status !== 'Completed' && o.status !== 'Served' && o.status !== 'Delivered'
  );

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
              Kitchen Performance & Speed Analytics
            </h2>
            <p className="text-xs text-slate-400">
              Live operational metrics, average prep latency, and throughput
            </p>
          </div>
        </div>
      </div>

      {/* Main Analytics Canvas */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono font-bold">
                <span>AVG PREP TIME</span>
                <Clock className="h-4 w-4 text-orange-500" />
              </div>
              <h3 className="text-2xl font-black font-mono text-orange-500 mt-2">
                11.8 Mins
              </h3>
              <p className="text-[11px] text-emerald-500 font-bold mt-1">
                ↓ 2.3 mins vs yesterday
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono font-bold">
                <span>SERVED TODAY</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <h3 className="text-2xl font-black font-mono text-emerald-500 mt-2">
                {servedOrders.length} Tickets
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                100% fulfill rate
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono font-bold">
                <span>QUEUE CAPACITY</span>
                <Zap className="h-4 w-4 text-blue-500" />
              </div>
              <h3 className="text-2xl font-black font-mono text-blue-500 mt-2">
                {activeOrders.length} In Line
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Optimal kitchen velocity
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono font-bold">
                <span>ON-TIME PASS RATE</span>
                <Award className="h-4 w-4 text-purple-500" />
              </div>
              <h3 className="text-2xl font-black font-mono text-purple-500 mt-2">
                98.4%
              </h3>
              <p className="text-[11px] text-emerald-500 font-bold mt-1">
                Above benchmark
              </p>
            </div>
          </div>

          {/* Cooking Line Speed Breakdown */}
          <div
            className={`rounded-3xl border p-6 space-y-4 shadow-xs ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase font-mono tracking-wider">
              Cook Line Prep Time Benchmarks
            </h4>

            <div className="space-y-3">
              {[
                { name: 'Pakistani & Desi / Karahi Handi', time: '14 mins', pct: 85, color: 'bg-amber-500' },
                { name: 'Burger & Fryer Station', time: '8 mins', pct: 45, color: 'bg-orange-500' },
                { name: 'Artisan Stone-Baked Pizza Oven', time: '12 mins', pct: 70, color: 'bg-rose-500' },
                { name: 'Cold Pantry & Salads', time: '4 mins', pct: 25, color: 'bg-emerald-500' },
                { name: 'Bar & Beverages', time: '3 mins', pct: 18, color: 'bg-blue-500' },
              ].map((st) => (
                <div key={st.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300">{st.name}</span>
                    <span className="font-mono text-slate-400">{st.time}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${st.color}`}
                      style={{ width: `${st.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
