'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  ChefHat,
  AlertTriangle,
  ShoppingBag,
  Users,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  Clock,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCart, PosNotification } from '@/context/CartContext';

export default function PosNotificationsView() {
  const {
    setActiveNavbarTab,
    playBeep,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    toggleNotificationRead,
    dismissNotification,
    clearAllNotifications,
  } = useCart();

  const [filterType, setFilterType] = useState<string>('all');

  const unreadCount = unreadNotificationsCount;

  const filteredNotifications = notifications.filter((n) => {
    if (filterType === 'all') return true;
    if (filterType === 'unread') return !n.isRead;
    return n.type === filterType;
  });

  const markAllRead = () => {
    markAllNotificationsAsRead();
    playBeep('add');
  };

  const clearAll = () => {
    if (confirm('Clear all notifications?')) {
      clearAllNotifications();
      playBeep('remove');
    }
  };

  const toggleRead = (id: string) => {
    toggleNotificationRead(id);
  };

  const dismissItem = (id: string) => {
    dismissNotification(id);
  };

  const getIcon = (type: PosNotification['type']) => {
    switch (type) {
      case 'kitchen':
        return <ChefHat className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
      case 'table':
        return <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
      case 'inventory':
        return <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
      case 'online':
        return <ShoppingBag className="h-5 w-5 text-purple-600 dark:text-purple-400" />;
      case 'shift':
      default:
        return <Clock className="h-5 w-5 text-slate-600 dark:text-slate-400" />;
    }
  };

  const getBadgeStyle = (type: PosNotification['type']) => {
    switch (type) {
      case 'kitchen':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300';
      case 'table':
        return 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-300';
      case 'inventory':
        return 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300';
      case 'online':
        return 'bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-950/50 dark:border-purple-800 dark:text-purple-300';
      default:
        return 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.15 }}
      className="w-full max-w-5xl mx-auto space-y-4 pb-12 select-none"
    >
      {/* 1. Header with Breadcrumb & Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveNavbarTab('pos')}
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
            title="Back to POS Catalog"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white font-sans">
                Notifications & Kitchen Alerts
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-black text-white shadow-xs">
                  {unreadCount} Unread
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time terminal audio and alert feed for kitchen orders and floor calls
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Mark All Read</span>
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Feed</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', label: 'All Alerts' },
          { id: 'unread', label: 'Unread Only' },
          { id: 'kitchen', label: 'Kitchen Ready' },
          { id: 'table', label: 'Table Calls' },
          { id: 'inventory', label: 'Inventory' },
          { id: 'online', label: 'Online Orders' },
        ].map((tab) => {
          const isActive = filterType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                  : 'border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center text-slate-400 rounded-3xl border border-dashed border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-300 mb-3 dark:border-slate-800 dark:bg-slate-800">
            <Bell className="h-7 w-7 stroke-1" />
          </div>
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            No Notifications Found
          </h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            You are all caught up! When the kitchen completes dishes or customers ring for service, notifications will pop up here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence>
            {filteredNotifications.map((n) => (
              <motion.div
                key={n.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -20 }}
                onClick={() => {
                  if (!n.isRead) {
                    markNotificationAsRead(n.id);
                  }
                }}
                className={`relative flex items-start gap-3.5 rounded-3xl border p-4 transition-all cursor-pointer ${
                  !n.isRead
                    ? 'border-emerald-500/60 bg-white shadow-sm ring-1 ring-emerald-500/20 hover:border-emerald-500 dark:border-emerald-500/50 dark:bg-slate-900'
                    : 'border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-900/60'
                }`}
              >
                {/* Type Icon Avatar */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 border border-slate-100 dark:bg-slate-800 dark:border-slate-700">
                  {getIcon(n.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {n.title}
                      </h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold border uppercase tracking-wider ${getBadgeStyle(
                          n.type
                        )}`}
                      >
                        {n.type}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                      <span>{n.time}</span>
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {n.message}
                  </p>

                  {/* Metadata Chips: Table / Order Number */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {n.table && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Users className="h-3 w-3 text-emerald-600" />
                        <span>{n.table}</span>
                      </span>
                    )}

                    {n.orderNumber && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <span>{n.orderNumber}</span>
                      </span>
                    )}

                    {/* Quick Action Button */}
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRead(n.id)}
                        className="rounded-xl px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition"
                      >
                        {n.isRead ? 'Mark Unread' : 'Mark Read'}
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissItem(n.id)}
                        className="rounded-xl px-2.5 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
