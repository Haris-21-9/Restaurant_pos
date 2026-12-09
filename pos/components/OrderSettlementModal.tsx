'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  CheckCircle2,
  Printer,
  ShoppingBag,
  Utensils,
  Car,
  CreditCard,
  Banknote,
  QrCode,
  PackageCheck,
  Receipt,
  AlertCircle,
  Clock,
  Sparkles,
  Plus,
  Minus,
  User,
  Check,
  XCircle,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { Order, updateOrderStatus } from '@/lib/api';
import { createClient } from '@/utils/supabase/client';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';
import { mutate } from 'swr';

interface OrderSettlementModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSettled?: (order: Order) => void;
  onCancelled?: (order: Order) => void;
  currencySymbol?: string;
  cashierName?: string;
}

export default function OrderSettlementModal({
  order,
  isOpen,
  onClose,
  onSettled,
  onCancelled,
  currencySymbol = 'Rs. ',
  cashierName = 'Head Cashier',
}: OrderSettlementModalProps) {
  const { recordCashierOrder, openReceiptModal, taxRate } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'Online'>('Cash');
  const [tenderedAmount, setTenderedAmount] = useState<string>('');
  const [packagedChecked, setPackagedChecked] = useState<boolean>(true);
  const [cutleryChecked, setCutleryChecked] = useState<boolean>(true);
  const [handedOverChecked, setHandedOverChecked] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [receiptPrinted, setReceiptPrinted] = useState<boolean>(false);

  // Cancel order modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  const supabaseRef = useRef(createClient());

  // Initialize tender amount when order opens
  useEffect(() => {
    if (order) {
      const total = Number(order.grand_total) || 0;
      setTenderedAmount(total.toString());
      setPaymentMethod((order.payment_method as any) || 'Cash');
      setPackagedChecked(true);
      setCutleryChecked(true);
      setHandedOverChecked(true);
      setReceiptPrinted(false);
      setIsCancelModalOpen(false);
      setCancelReason('');
    }
  }, [order]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCancelModalOpen) {
          setIsCancelModalOpen(false);
        } else if (isOpen) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCancelModalOpen, onClose]);

  // Admin-configured discount and grand total calculations
  const adminDiscount = Number(order?.discount) || 0;
  const baseGrandTotal = Number(order?.grand_total) || 0;
  const subtotalNum = Number(order?.subtotal) || 0;
  const taxNum = Number(order?.tax) || 0;
  const finalTotal = baseGrandTotal > 0 ? baseGrandTotal : Math.max(0, subtotalNum + taxNum - adminDiscount);
  const discountAmount = adminDiscount;

  const tenderedNum = Number(tenderedAmount) || 0;
  const changeDue = Math.max(0, tenderedNum - finalTotal);
  const isShortPaid = paymentMethod === 'Cash' && tenderedNum < finalTotal;

  const verifiedCount = [packagedChecked, cutleryChecked, handedOverChecked].filter(Boolean).length;
  const allVerified = verifiedCount === 3;

  // Determine channel
  const tableStr = (order?.table_number || '').toLowerCase();
  const isDelivery = tableStr.includes('delivery');
  const isTakeaway = tableStr.includes('take') || tableStr.includes('to go');
  const isDineIn = !isDelivery && !isTakeaway && !!order?.table_number;
  const channelType = isDelivery ? 'Delivery' : isTakeaway ? 'To Go' : isDineIn ? 'Dine In' : 'To Go';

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

  // Play pleasant cash register chime
  const playCheckoutSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  };

  // Cash Tender Amount Stepper Adjuster (Add / Deduct)
  const handleAdjustCash = (delta: number) => {
    const current = Number(tenderedAmount) || 0;
    const next = Math.max(0, current + delta);
    const rounded = Math.round(next * 100) / 100;
    setTenderedAmount(rounded.toString());
  };

  // Complete Settlement & Hand Over to Customer
  const handleFinalizeSettlement = async () => {
    if (!order) return;
    if (isShortPaid) {
      toast.error('Cash received is less than the bill total!', {
        description: `Please collect at least ${currencySymbol}${finalTotal.toFixed(2)}`,
      });
      return;
    }

    setIsSubmitting(true);
    const cashierTag = `[Cashier: ${cashierName}]`;
    const settlementNote = `${cashierTag} Settled by ${cashierName} via ${paymentMethod}. Handover confirmed.`;

    try {
      // 1. Update Backend API (Laravel DB)
      try {
        await updateOrderStatus(order.id, {
          status: 'Completed',
          payment_method: paymentMethod,
          discount: discountAmount,
          grand_total: finalTotal,
          notes: settlementNote,
        });
      } catch (err: any) {
        console.warn('Backend API update notice:', err.message);
      }

      // 2. Direct Supabase Update (for Realtime Broadcast to Kitchen & POS listeners)
      try {
        await supabaseRef.current
          .from('orders')
          .update({
            status: 'Completed',
            payment_method: paymentMethod,
            grand_total: finalTotal,
            notes: settlementNote,
          })
          .eq('id', order.id);
      } catch (supaErr: any) {
        console.warn('Supabase direct update notice:', supaErr.message);
      }

      // 3. Play checkout audio chime
      playCheckoutSound();

      // 4. Update Cashier Profile History with final settled details
      recordCashierOrder({
        id: order.id,
        order_number: order.order_number,
        cashier_name: cashierName,
        table_number: order.table_number || 'Takeaway',
        customer_name: order.customer_name || 'Walk-in Guest',
        customer_phone: order.customer_phone || undefined,
        payment_method: paymentMethod,
        subtotal: Number(order.subtotal) || finalTotal,
        tax: Number(order.tax) || 0,
        discount: discountAmount,
        grand_total: finalTotal,
        status: 'Completed',
        created_at: order.created_at || new Date().toISOString(),
        items:
          order.order_items?.map((it: any) => ({
            product_id: it.product_id,
            name: it.product?.name || `Product #${it.product_id}`,
            quantity: it.quantity,
            price: Number(it.unit_price),
          })) || [],
        notes: settlementNote,
      });

      // 5. Invalidate SWR Cache so the finished card immediately vanishes from Active Tickets
      await Promise.all([mutate('/orders'), mutate('/api/orders')]);

      // 6. Toast notification
      toast.success(`Order #${order.order_number} Settled & Dispatched!`, {
        description: `Final: ${currencySymbol}${finalTotal.toFixed(2)} via ${paymentMethod}. ${
          changeDue > 0 ? `Change given: ${currencySymbol}${changeDue.toFixed(2)}` : 'Settlement closed.'
        }`,
        icon: '✅',
        duration: 5000,
      });

      if (onSettled) {
        onSettled({
          ...order,
          status: 'Completed',
          payment_method: paymentMethod,
          grand_total: finalTotal,
        });
      }

      onClose();
    } catch (err: any) {
      toast.error('Failed to complete settlement: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Browser Print Thermal Receipt
  const handlePrintReceipt = () => {
    if (!order) return;
    setReceiptPrinted(true);

    const receiptData = {
      orderNumber: order.order_number,
      dateTime: order.created_at || new Date().toISOString(),
      cashierName: cashierName,
      orderType: channelType,
      tableNumber: order.table_number || channelType,
      customerName: order.customer_name || 'Walk-in Guest',
      customerPhone: order.customer_phone || undefined,
      items:
        order.order_items && order.order_items.length > 0
          ? order.order_items.map((it: any) => ({
              id: it.id,
              name: it.product?.name || `Dish #${it.product_id}`,
              quantity: it.quantity,
              price: Number(it.unit_price) || 0,
              totalPrice: (Number(it.unit_price) || 0) * it.quantity,
            }))
          : [
              {
                name: 'Settlement Package',
                quantity: 1,
                price: baseGrandTotal,
                totalPrice: baseGrandTotal,
              },
            ],
      totalItems:
        (order.order_items || []).reduce((acc: number, it: any) => acc + (it.quantity || 1), 0) || 1,
      subtotal: Number(order.subtotal) || baseGrandTotal,
      taxRate: Number(taxRate) || 10,
      taxAmount: Number(order.tax) || 0,
      discountPercent:
        order?.subtotal && Number(order.subtotal) > 0
          ? Math.round((adminDiscount / Number(order.subtotal)) * 100)
          : 0,
      discountAmount: adminDiscount,
      grandTotal: finalTotal,
      paymentMethod: paymentMethod,
      tenderedAmount: paymentMethod === 'Cash' ? tenderedNum : finalTotal,
      changeDue: paymentMethod === 'Cash' ? changeDue : 0,
      notes: order.notes || undefined,
    };

    openReceiptModal(receiptData, false);
  };

  // Handle Cancel Order Confirmation
  const handleConfirmCancelOrder = async () => {
    if (!order) return;
    const resolvedReason = cancelReason.trim() || 'Cancelled by Cashier at POS Terminal';
    setIsCancelling(true);

    const cashierTag = `[Cashier: ${cashierName}]`;
    const cancellationNote = `${order.notes ? order.notes + ' • ' : ''}${cashierTag} Order Cancelled. Reason: ${resolvedReason}`;

    try {
      // 1. Update Backend API (Laravel DB via PATCH /api/orders/{id}/status)
      try {
        await updateOrderStatus(order.id, {
          status: 'Cancelled',
          notes: cancellationNote,
        });
      } catch (err: any) {
        console.warn('Backend API update failed, trying Supabase fallback:', err.message);
      }

      // 2. Direct Supabase Update if connected
      try {
        await supabaseRef.current
          .from('orders')
          .update({
            status: 'Cancelled',
            notes: cancellationNote,
          })
          .eq('id', order.id);
      } catch (supaErr: any) {
        console.warn('Supabase update notice:', supaErr.message);
      }

      // 3. Update Cashier Order Ledger in CartContext
      recordCashierOrder({
        id: order.id,
        order_number: order.order_number,
        cashier_name: cashierName,
        table_number: order.table_number || 'Takeaway',
        customer_name: order.customer_name || 'Walk-in Guest',
        customer_phone: order.customer_phone || undefined,
        payment_method: paymentMethod,
        subtotal: Number(order.subtotal) || finalTotal,
        tax: Number(order.tax) || 0,
        discount: discountAmount,
        grand_total: finalTotal,
        status: 'Cancelled',
        created_at: order.created_at || new Date().toISOString(),
        items:
          order.order_items?.map((it: any) => ({
            product_id: it.product_id,
            name: it.product?.name || `Product #${it.product_id}`,
            quantity: it.quantity,
            price: Number(it.unit_price),
          })) || [],
        notes: cancellationNote,
      });

      // 4. Invalidate SWR Cache so the card disappears from Active Tickets immediately
      await Promise.all([mutate('/orders'), mutate('/api/orders')]);

      // 5. Toast notification
      toast.error(`Order #${order.order_number} Cancelled`, {
        description: `Reason: ${resolvedReason}`,
        icon: '🚫',
        duration: 4000,
      });

      if (onCancelled) {
        onCancelled({
          ...order,
          status: 'Cancelled',
          notes: cancellationNote,
        });
      }

      setIsCancelModalOpen(false);
      onClose();
    } catch (err: any) {
      toast.error('Failed to cancel order: ' + (err.message || 'Server error'));
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-md select-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Top Bar Header - Styled cleanly according to DreamsPOS theme */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-850/60">
              <div className="flex items-center gap-3.5">
                {/* DreamsPOS Blue Accent Icon Badge */}
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1366D9] to-blue-600 text-white shadow-md shadow-blue-500/20">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-mono text-base font-black tracking-tight text-slate-900 dark:text-white">
                      {order.order_number}
                    </h3>
                    {/* Status Badge */}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800/80 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Ready for Handover
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <User className="h-3 w-3 text-slate-400" />
                      {order.customer_name || 'Walk-in Guest'}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      {isDelivery ? (
                        <Car className="h-3 w-3 text-slate-400" />
                      ) : isTakeaway ? (
                        <ShoppingBag className="h-3 w-3 text-slate-400" />
                      ) : (
                        <Utensils className="h-3 w-3 text-slate-400" />
                      )}
                      {order.table_number || channelType}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span className="flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {formatTime(order.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top-Right Cross Button to dismiss */}
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition dark:hover:bg-slate-800 dark:hover:text-white"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Main Content: Split 2-Column Responsive Grid */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column: Dishes & Packaging Checklist */}
                <div className="space-y-4">
                  {/* Items Ordered List */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-850/40">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <span>Order Items</span>
                      <span className="rounded-md bg-slate-200/60 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">
                        {(order.order_items || []).length} items
                      </span>
                    </div>

                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {order.order_items && order.order_items.length > 0 ? (
                        order.order_items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 dark:border-slate-800/80 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-5 min-w-[20px] px-1 items-center justify-center rounded-md bg-[#1366D9]/10 font-mono text-[10px] font-black text-[#1366D9] dark:bg-blue-900/40 dark:text-blue-300 shadow-2xs">
                                {item.quantity}x
                              </span>
                              <div>
                                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                                  {item.product?.name || `Dish #${item.product_id}`}
                                </span>
                                {item.quantity > 1 && (
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {currencySymbol}{Number(item.unit_price).toFixed(2)} each
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                              {currencySymbol}{(Number(item.unit_price) * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-slate-400 py-3 italic text-center">
                          Standard menu package &bull; Total: {currencySymbol}{baseGrandTotal.toFixed(2)}
                        </div>
                      )}
                    </div>

                    {order.notes && (
                      <div className="mt-2 rounded-xl bg-amber-50/80 border border-amber-200/60 p-2.5 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300 flex items-start gap-2">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-bold">Special Note:</span> {order.notes}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Expediter Handover Checklist */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-850/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        <PackageCheck className="h-4 w-4 text-[#1366D9] dark:text-blue-400" />
                        <span>Dispatch Checklist</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          allVerified
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {allVerified && <Check className="h-3 w-3 stroke-[3]" />}
                        {verifiedCount}/3 Done
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {/* Item 1 */}
                      <div
                        onClick={() => setPackagedChecked(!packagedChecked)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                          packagedChecked
                            ? 'border-emerald-200 bg-emerald-50/60 text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-200'
                            : 'border-slate-200/70 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            packagedChecked
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {packagedChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                        <span className="font-semibold leading-snug">
                          Dishes boxed & packaged in takeout bag / plated
                        </span>
                      </div>

                      {/* Item 2 */}
                      <div
                        onClick={() => setCutleryChecked(!cutleryChecked)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                          cutleryChecked
                            ? 'border-emerald-200 bg-emerald-50/60 text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-200'
                            : 'border-slate-200/70 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            cutleryChecked
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {cutleryChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                        <span className="font-semibold leading-snug">
                          Cutlery, tissues & condiments included
                        </span>
                      </div>

                      {/* Item 3 */}
                      <div
                        onClick={() => setHandedOverChecked(!handedOverChecked)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                          handedOverChecked
                            ? 'border-emerald-200 bg-emerald-50/60 text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-200'
                            : 'border-slate-200/70 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            handedOverChecked
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {handedOverChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                        <span className="font-bold leading-snug">
                          Hand over package to customer / dispatch runner
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Bill Finalization & Payment Settlement */}
                <div className="space-y-4">
                  {/* 1. Payment Method Segmented Tabs - Styled with DreamsPOS Blue Accent */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Settlement Payment Method
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { id: 'Cash', label: 'Cash', icon: Banknote },
                        { id: 'Card', label: 'Credit Card', icon: CreditCard },
                        { id: 'Online', label: 'QR / UPI', icon: QrCode },
                      ].map((m) => {
                        const Icon = m.icon;
                        const isSelected = paymentMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMethod(m.id as any)}
                            className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-xs font-bold transition shadow-xs ${
                              isSelected
                                ? 'border-[#1366D9] bg-blue-50/80 text-[#1366D9] ring-2 ring-[#1366D9]/20 dark:bg-blue-950/50 dark:border-blue-500 dark:text-blue-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-850 dark:text-slate-400'
                            }`}
                          >
                            {isSelected && (
                              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#1366D9] ring-2 ring-white dark:ring-slate-900" />
                            )}
                            <div
                              className={`p-2 rounded-xl transition ${
                                isSelected
                                  ? 'bg-[#1366D9] text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className="text-[11px]">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Bill Breakdown */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-2.5 text-xs dark:border-slate-800 dark:bg-slate-850 shadow-xs">
                    <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
                      <span>Order Subtotal</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {currencySymbol}{Number(order.subtotal || baseGrandTotal).toFixed(2)}
                      </span>
                    </div>

                    {Number(order.tax) > 0 && (
                      <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
                        <span>Sales Tax</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {currencySymbol}{Number(order.tax).toFixed(2)}
                        </span>
                      </div>
                    )}

                    {/* Discount Row (Admin controlled) */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                      <div className="flex items-center gap-1.5">
                        <span>Discount</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 uppercase tracking-wide dark:bg-slate-800 dark:text-slate-400">
                          Admin Set
                        </span>
                      </div>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {adminDiscount > 0
                          ? `-${currencySymbol}${adminDiscount.toFixed(2)}`
                          : `${currencySymbol}0.00`}
                      </span>
                    </div>

                    {/* Final Net Payable Total Banner */}
                    <div className="mt-3 rounded-xl bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 p-4 text-white dark:bg-slate-800/90 flex items-center justify-between shadow-xs border border-slate-800/80">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Total Payable
                        </p>
                        <p className="text-[10px] text-slate-400/80">Net after discount & tax</p>
                      </div>
                      <span className="font-mono font-black text-2xl text-emerald-400">
                        {currencySymbol}{finalTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* 3. Cash Tender & Change Calculator (When Cash selected) */}
                  {paymentMethod === 'Cash' && (
                    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-850/80 shadow-xs">
                      <div className="flex justify-between items-center text-xs font-bold text-slate-700 dark:text-slate-300">
                        <span>Cash Tendered by Customer</span>
                        <button
                          type="button"
                          onClick={() => setTenderedAmount(finalTotal.toString())}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1366D9] hover:underline dark:text-blue-400 transition"
                        >
                          <span>Exact:</span>
                          <span className="font-mono">{currencySymbol}{finalTotal.toFixed(0)}</span>
                        </button>
                      </div>

                      {/* Cash Input with Steppers */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Deduct cash"
                          onClick={() => handleAdjustCash(finalTotal >= 500 ? -500 : -50)}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 transition active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-rose-950/40"
                        >
                          <Minus className="h-4 w-4" />
                        </button>

                        <div className="relative flex-1">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                            {currencySymbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={tenderedAmount}
                            onChange={(e) => setTenderedAmount(e.target.value)}
                            placeholder="0"
                            className="w-full h-11 rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-base font-mono font-black text-slate-900 focus:border-[#1366D9] focus:ring-2 focus:ring-[#1366D9]/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white shadow-xs"
                          />
                        </div>

                        <button
                          type="button"
                          title="Add cash"
                          onClick={() => handleAdjustCash(finalTotal >= 500 ? 500 : 50)}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs hover:border-[#1366D9] hover:bg-blue-50 hover:text-[#1366D9] transition active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-blue-950/40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Quick Add / Deduct Denominations */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] font-bold text-slate-400 mr-0.5">Adjust:</span>

                        {/* Deduct Chips */}
                        {(finalTotal >= 500 ? [-1000, -500] : [-100, -50]).map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() => handleAdjustCash(delta)}
                            className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-[11px] font-mono font-bold text-rose-700 hover:bg-rose-100 transition active:scale-95 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            {delta}
                          </button>
                        ))}

                        {/* Add Chips */}
                        {(finalTotal >= 500 ? [500, 1000, 5000, 10000] : [50, 100, 500, 1000]).map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() => handleAdjustCash(delta)}
                            className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-mono font-bold text-[#1366D9] hover:bg-blue-100 transition active:scale-95 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            +{delta >= 1000 ? `${delta / 1000}k` : delta}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setTenderedAmount('0')}
                          className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                        >
                          Clear
                        </button>
                      </div>

                      {/* Live Change Due Badge */}
                      <div
                        className={`rounded-xl p-3 flex items-center justify-between text-xs font-black transition ${
                          isShortPaid
                            ? 'bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-900 dark:text-rose-400'
                            : changeDue === 0
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-300'
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isShortPaid ? (
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          ) : (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                changeDue === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-white'
                              }`}
                            />
                          )}
                          <div>
                            <span className="block leading-tight">
                              {isShortPaid
                                ? 'Short Payment'
                                : changeDue === 0
                                ? 'Exact Amount Tendered'
                                : 'Change Due to Customer'}
                            </span>
                            <span
                              className={`text-[10px] font-normal block ${
                                isShortPaid
                                  ? 'text-rose-600/80 dark:text-rose-400/80'
                                  : changeDue === 0
                                  ? 'text-emerald-600/80 dark:text-emerald-400/80'
                                  : 'text-emerald-100'
                              }`}
                            >
                              {isShortPaid
                                ? 'Collect remaining from guest'
                                : changeDue === 0
                                ? 'No change required'
                                : 'Return cash to guest'}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-base font-black">
                          {isShortPaid
                            ? `Remaining: ${currencySymbol}${(finalTotal - tenderedNum).toFixed(2)}`
                            : `${currencySymbol}${changeDue.toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer Bar: Print, Cancel Order on Left, and Close & OK on Right */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-850/70">
              {/* Left Side: Print Receipt + Cancel Order Button */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  <span>Print</span>
                </button>

                {/* Cancel Order Button */}
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition shadow-2xs dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60 active:scale-95"
                  title="Cancel this order"
                >
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span>Cancel Order</span>
                </button>
              </div>

              {/* Right Side: Close & OK (Finalize) */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:text-slate-400 transition"
                >
                  Close
                </button>

                <button
                  type="button"
                  disabled={isSubmitting || isShortPaid}
                  onClick={handleFinalizeSettlement}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-500 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed transition duration-150"
                >
                  {isSubmitting ? (
                    <span>Finalizing...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>OK</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Cancel Order Confirmation Modal Overlay */}
            <AnimatePresence>
              {isCancelModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm select-none">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: 8 }}
                    transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                    className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancel-order-modal-title"
                  >
                    {/* Cross Sign on right top corner to cancel without voiding order */}
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={() => setIsCancelModalOpen(false)}
                      className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
                      title="Dismiss & Keep Order"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    {/* Heading & Warning Icon */}
                    <div className="flex items-start gap-3.5 mb-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 dark:bg-rose-950/60 dark:border-rose-900/60 dark:text-rose-400 shadow-xs">
                        <AlertTriangle className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 id="cancel-order-modal-title" className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                          Cancel Order #{order.order_number}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {order.table_number || channelType} • {order.customer_name || 'Walk-in Guest'}
                        </p>
                      </div>
                    </div>

                    {/* Explanatory Paragraph */}
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      Are you sure you want to cancel this order? This action will void the ticket from kitchen
                      preparation and record the cancellation under your cashier profile. Please enter the reason for
                      cancellation below.
                    </p>

                    {/* Quick Reason Suggestions */}
                    <div className="mb-3">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 block">
                        Quick Reason Presets:
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Customer changed mind',
                          'Mistake in order',
                          'Item out of stock',
                          'Payment failed',
                          'Duplicate ticket',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCancelReason(preset)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition ${
                              cancelReason === preset
                                ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Input Field of Reasoning */}
                    <div className="mb-5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 block">
                        Reason for Cancellation:
                      </label>
                      <textarea
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Please type your reason for cancelling this order..."
                        rows={3}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white resize-none transition shadow-2xs"
                      />
                    </div>

                    {/* Buttons: Keep Order & OK */}
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={isCancelling}
                        onClick={() => setIsCancelModalOpen(false)}
                        className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition active:scale-95"
                      >
                        Keep Order
                      </button>

                      <button
                        type="button"
                        disabled={isCancelling}
                        onClick={handleConfirmCancelOrder}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-rose-600/25 transition disabled:opacity-50"
                      >
                        {isCancelling ? (
                          <span>Cancelling...</span>
                        ) : (
                          <>
                            <Check className="h-4 w-4" />
                            <span>OK</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
