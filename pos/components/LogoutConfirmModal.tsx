'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut,
  X,
  Check,
  Clock,
  Receipt,
  User,
  ShieldAlert,
  Loader2,
  Calendar,
} from 'lucide-react';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  cashierName: string;
  cashierRole: string;
  cashierCode?: string;
  cashierAvatar?: string;
  cashierInitials?: string;
  shiftClockIn?: string;
  shiftDuration?: string;
  ordersCount?: number;
}

export default function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  cashierName,
  cashierRole,
  cashierCode = 'EMP-001',
  cashierAvatar,
  cashierInitials = 'CA',
  shiftClockIn,
  shiftDuration = 'Active',
  ordersCount = 0,
}: LogoutConfirmModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const handleConfirmClick = async () => {
    try {
      setIsSubmitting(true);
      await onConfirm();
    } catch {
      setIsSubmitting(false);
    }
  };

  const formattedClockIn = shiftClockIn
    ? new Date(shiftClockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    : '01:37 PM';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Blur Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => !isSubmitting && onClose()}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: 'spring', damping: 26, stiffness: 340 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 select-none z-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
          >
            {/* Top Close Button (Favicon X) */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
              title="Close (Esc)"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header with Glowing Icon & Titles */}
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/60 dark:bg-rose-950/60 dark:text-rose-400 dark:ring-rose-950/30">
                <LogOut className="h-7 w-7" />
              </div>

              <h3 id="logout-modal-title" className="text-xl font-black text-slate-900 dark:text-white">
                End Shift & Logout
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs">
                Are you sure you want to end your current cashier shift and sign out from this POS terminal?
              </p>
            </div>

            {/* Cashier Identity & Shift Summary Card */}
            <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800/80 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full overflow-hidden bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-sm shadow-sm">
                  {cashierAvatar ? (
                    <img src={cashierAvatar} alt={cashierName} className="h-full w-full object-cover" />
                  ) : (
                    cashierInitials
                  )}
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                </div>

                <div className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                      {cashierName}
                    </h4>
                    <span className="rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                      Active
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {cashierRole} {cashierCode ? `• ${cashierCode}` : ''}
                  </p>
                </div>
              </div>

              {/* Quick Shift Stats Row */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-700/60 text-left">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Clocked In</p>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                      {formattedClockIn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Receipt className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Shift Orders</p>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                      {ordersCount} {ordersCount === 1 ? 'Order' : 'Orders'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Shift Notice */}
            <p className="mt-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
              Shift summary and ledger records will be automatically submitted to Admin.
            </p>

            {/* Action Buttons: Cancel and Ok */}
            <div className="mt-6 flex items-center gap-3">
              {/* Cancel Button with X favicon */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 px-4 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 hover:border-slate-300 active:scale-[0.98] transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 shadow-2xs cursor-pointer"
              >
                <X className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span>Cancel</span>
              </button>

              {/* Ok Button with LogOut favicon */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmClick}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-md shadow-rose-500/25 hover:from-rose-500 hover:to-red-500 active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing Out...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-4 w-4" />
                    <span>Ok, Logout</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
