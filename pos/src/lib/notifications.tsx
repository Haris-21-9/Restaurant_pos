import React from 'react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import {
  ChefHat,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Bell,
  X,
  ExternalLink,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export interface PosNotification {
  id: string;
  type: 'kitchen' | 'table' | 'inventory' | 'online' | 'shift' | 'system';
  title: string;
  message: string;
  table?: string;
  orderNumber?: string;
  time: string;
  isRead: boolean;
  priority: 'high' | 'normal' | 'low';
}

/**
 * Web Audio API synthesizer for clean, zero-latency feedback sound cues
 */
export function playNotificationSound(type: 'kitchen' | 'warning' | 'error' | 'success' = 'kitchen') {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'kitchen') {
      // Pleasant dual chime (F5 -> C6)
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(698.46, now); // F5
      osc1.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12); // C6
      gain1.gain.setValueAtTime(0.3, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.5);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1046.5, now + 0.1); // C6
      osc2.frequency.exponentialRampToValueAtTime(1396.91, now + 0.28); // F6
      gain2.gain.setValueAtTime(0.25, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.7);
    } else if (type === 'warning') {
      // Low dual warning pulse (440Hz -> 370Hz)
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(370, now + 0.15);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'error') {
      // Descending buzzer tone
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.35);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else {
      // Crisp bell
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (err) {
    console.debug('Web Audio feedback omitted:', err);
  }
}

/**
 * Dispatch notification event into POS global inbox
 */
function recordInGlobalInbox(notif: PosNotification) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('pos:add-notification', { detail: notif })
    );
  }
}

/**
 * 1. Kitchen Ready Toast Notification
 * Triggered when kitchen display marks an order 'Ready'
 */
export function notifyKitchenReady(
  orderId: string | number,
  options?: {
    table?: string;
    orderNumber?: string;
    itemsSummary?: string;
    duration?: number;
    onAction?: () => void;
  }
) {
  playNotificationSound('kitchen');

  const formattedOrderNum = options?.orderNumber
    ? options.orderNumber.startsWith('#')
      ? options.orderNumber
      : `#${options.orderNumber}`
    : `#ORD-${orderId}`;

  const tableText = options?.table ? options.table : undefined;

  // Add to internal notification inbox
  recordInGlobalInbox({
    id: `kitchen-${orderId}-${Date.now()}`,
    type: 'kitchen',
    title: `Order ${formattedOrderNum} is Ready`,
    message: options?.itemsSummary
      ? `Dishes prepared: ${options.itemsSummary}. Ready for customer pickup.`
      : `Main Kitchen completed preparation${tableText ? ` for ${tableText}` : ''}. Hand over package to customer.`,
    table: tableText,
    orderNumber: formattedOrderNum,
    time: 'Just now',
    isRead: false,
    priority: 'high',
  });

  return toast.custom(
    (t) => (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 400 }}
        className="group relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-emerald-500/40 bg-slate-950/95 p-4 text-white shadow-2xl shadow-emerald-950/70 backdrop-blur-2xl ring-1 ring-white/10"
      >
        {/* Glowing emerald accent top bar */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-500/0 via-emerald-400 to-emerald-500/0" />

        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/15 blur-2xl" />

        <div className="flex items-start gap-3.5">
          {/* Radiant Kitchen Icon Badge */}
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 shadow-inner">
            <ChefHat className="h-6 w-6 transition-transform group-hover:scale-110" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
          </div>

          {/* Toast Message Body */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-emerald-300 uppercase border border-emerald-500/30">
                <Sparkles className="h-2.5 w-2.5" />
                Kitchen Pass Ready
              </span>
              {tableText && (
                <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-slate-300 border border-slate-800">
                  {tableText}
                </span>
              )}
            </div>

            <h4 className="mt-1 text-sm font-black tracking-tight text-white">
              Order {formattedOrderNum} is Ready!
            </h4>
            <p className="mt-0.5 text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {options?.itemsSummary ||
                `Dishes are freshly prepared and waiting at the pass. Hand over to waiter or customer.`}
            </p>

            {/* Quick Action Footer */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t);
                  if (options?.onAction) {
                    options.onAction();
                  } else {
                    window.dispatchEvent(
                      new CustomEvent('open-order-settlement', {
                        detail: {
                          id: orderId,
                          order_number: formattedOrderNum,
                          table_number: tableText,
                        },
                      })
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:from-emerald-400 hover:to-emerald-500 active:scale-95"
              >
                <span>Settle & Handover</span>
                <ArrowRight className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() => toast.dismiss(t)}
                className="rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:bg-slate-800 transition"
              >
                Dismiss
              </button>
            </div>
          </div>

          {/* Close X Button */}
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
            title="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    ),
    {
      duration: options?.duration || 9000,
      id: `toast-order-${orderId}`,
    }
  );
}

/**
 * 2. Low Stock Warning Toast
 * Triggered when inventory count reaches 0 or falls below reorder threshold
 */
export function notifyStockLow(
  productName: string,
  options?: {
    remaining?: number;
    threshold?: number;
    duration?: number;
    onViewCatalog?: () => void;
  }
) {
  playNotificationSound('warning');

  const remainingCount = options?.remaining ?? 0;
  const isOutOfStock = remainingCount <= 0;

  // Add to inbox
  recordInGlobalInbox({
    id: `stock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'inventory',
    title: isOutOfStock ? `Out of Stock: ${productName}` : `Low Stock: ${productName}`,
    message: isOutOfStock
      ? `${productName} is completely sold out (0 units in stock). Please replenish or toggle item off.`
      : `${productName} has only ${remainingCount} portions remaining in storage. Reorder required soon.`,
    time: 'Just now',
    isRead: false,
    priority: isOutOfStock ? 'high' : 'normal',
  });

  return toast.custom(
    (t) => (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 400 }}
        className="group relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-950/95 p-4 text-white shadow-2xl shadow-amber-950/70 backdrop-blur-2xl ring-1 ring-white/10"
      >
        {/* Amber accent top bar */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500/0 via-amber-400 to-amber-500/0" />

        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-500/15 blur-2xl" />

        <div className="flex items-start gap-3.5">
          {/* Amber Alert Icon Badge */}
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400 shadow-inner">
            <AlertTriangle className="h-6 w-6 transition-transform group-hover:scale-110" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500" />
            </span>
          </div>

          {/* Toast Message Body */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-300 uppercase border border-amber-500/30">
                {isOutOfStock ? 'Depleted' : 'Low Inventory'}
              </span>
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-mono font-bold text-amber-400 border border-slate-800">
                {remainingCount} in stock
              </span>
            </div>

            <h4 className="mt-1 text-sm font-black tracking-tight text-white truncate">
              {productName}
            </h4>
            <p className="mt-0.5 text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {isOutOfStock
                ? 'Item count reached 0. Cashiers should inform dine-in guests or offer alternatives.'
                : `Item inventory is running low. Please alert the kitchen storage supervisor.`}
            </p>

            {/* Actions */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t);
                  if (options?.onViewCatalog) {
                    options.onViewCatalog();
                  } else {
                    window.dispatchEvent(
                      new CustomEvent('pos:filter-product', { detail: { search: productName } })
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/30 transition active:scale-95"
              >
                <span>Locate Item</span>
              </button>

              <button
                type="button"
                onClick={() => toast.dismiss(t)}
                className="rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:bg-slate-800 transition"
              >
                Acknowledge
              </button>
            </div>
          </div>

          {/* Close X Button */}
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
            title="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    ),
    {
      duration: options?.duration || 8000,
      id: `toast-stock-${productName}`,
    }
  );
}

/**
 * 3. System Error / Critical Alert Toast
 */
export function notifyError(
  message: string,
  options?: {
    title?: string;
    details?: string;
    duration?: number;
  }
) {
  playNotificationSound('error');

  const title = options?.title || 'System Alert';

  // Add to inbox
  recordInGlobalInbox({
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'system',
    title,
    message,
    time: 'Just now',
    isRead: false,
    priority: 'high',
  });

  return toast.custom(
    (t) => (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 400 }}
        className="group relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-rose-500/40 bg-slate-950/95 p-4 text-white shadow-2xl shadow-rose-950/70 backdrop-blur-2xl ring-1 ring-white/10"
      >
        {/* Rose accent top bar */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500/0 via-rose-400 to-rose-500/0" />

        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-rose-500/15 blur-2xl" />

        <div className="flex items-start gap-3.5">
          {/* Rose Alert Icon Badge */}
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-400 shadow-inner">
            <ShieldAlert className="h-6 w-6 transition-transform group-hover:scale-110" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
            </span>
          </div>

          {/* Toast Message Body */}
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-rose-300 uppercase border border-rose-500/30">
              Terminal Notice
            </span>

            <h4 className="mt-1 text-sm font-black tracking-tight text-white">
              {title}
            </h4>
            <p className="mt-0.5 text-xs text-rose-200/90 leading-relaxed">
              {message}
            </p>
            {options?.details && (
              <p className="mt-1 font-mono text-[11px] text-slate-400 bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
                {options.details}
              </p>
            )}

            <div className="mt-3">
              <button
                type="button"
                onClick={() => toast.dismiss(t)}
                className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:bg-slate-800 transition"
              >
                Dismiss
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    ),
    {
      duration: options?.duration || 7000,
    }
  );
}

/**
 * 4. General Positive Success Toast
 */
export function notifySuccess(
  title: string,
  message?: string,
  duration = 4000
) {
  playNotificationSound('success');
  return toast.custom(
    (t) => (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        className="w-full max-w-[380px] rounded-2xl border border-emerald-500/30 bg-slate-950/95 p-3.5 text-white shadow-xl backdrop-blur-xl ring-1 ring-white/10"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-white">{title}</div>
            {message && <div className="text-[11px] text-slate-300 mt-0.5">{message}</div>}
          </div>
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    ),
    { duration }
  );
}

/**
 * 5. General Info Toast
 */
export function notifyInfo(
  title: string,
  message?: string,
  duration = 5000
) {
  playNotificationSound('success');
  return toast.custom(
    (t) => (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        className="w-full max-w-[380px] rounded-2xl border border-sky-500/30 bg-slate-950/95 p-3.5 text-white shadow-xl backdrop-blur-xl ring-1 ring-white/10"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
            <Bell className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-white">{title}</div>
            {message && <div className="text-[11px] text-slate-300 mt-0.5">{message}</div>}
          </div>
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    ),
    { duration }
  );
}
