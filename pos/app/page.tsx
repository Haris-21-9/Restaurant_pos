'use client';

import React, { useMemo, useEffect, useState } from 'react';
import useSWR from 'swr';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Product,
  Category,
  Order,
  fetchProducts,
  fetchCategories,
  fetchOrders,
  updateOrderStatus,
  isRawIngredient,
} from '@/lib/api';
import { CartProvider, useCart, NavbarTab } from '@/context/CartContext';
import { PromotionsProvider } from '@/context/PromotionsContext';
import TopHeader from '@/components/TopHeader';
import RecentOrdersBar from '@/components/RecentOrdersBar';
import CategoryMenu from '@/components/CategoryMenu';
import ProductGrid from '@/components/ProductGrid';
import OrderTicket from '@/components/OrderTicket';
import PosNotificationsView from '@/components/PosNotificationsView';
import PosSettingsView from '@/components/PosSettingsView';
import PosProfileView from '@/components/PosProfileView';
import GlobalListeners from '@/components/GlobalListeners';
import ThermalReceipt from '@/components/ThermalReceipt';
import ThermalReceiptModal from '@/components/ThermalReceiptModal';
import LogoutConfirmModal from '@/components/LogoutConfirmModal';
import EditDeliveryOrderModal from '@/components/delivery/EditDeliveryOrderModal';
import SupervisorAccessBanner from '@/components/SupervisorBanner/SupervisorAccessBanner';
import {
  ChefHat,
  Grid2X2,
  Clock,
  ClipboardList,
  CheckCircle2,
  ArrowRight,
  Filter,
  Printer,
  ArrowUpDown,
  RotateCcw,
  RefreshCw,
  Sparkles,
  Layers,
  Flame,
  Check,
  Loader2,
  Search,
  Utensils,
  User,
  Users,
  Car,
  ShoppingBag,
  AlertCircle,
  Eye,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';

function PosTerminalContent({ defaultTab }: { defaultTab?: NavbarTab }) {
  const {
    activeNavbarTab,
    setActiveNavbarTab,
    selectedCategory,
    dietaryFilter,
    searchQuery,
    currencySymbol,
    setTableNumber,
    activeReceiptData,
    receiptConfig,
    isReceiptModalOpen,
    shouldAutoPrint,
    closeReceiptModal,
    openReceiptModal,
    cashierName,
    cashierRole,
    cashierCode,
    cashierAvatar,
    cashierInitials,
    shiftClockIn,
    shiftDuration,
    cashierOrders,
    isLogoutModalOpen,
    closeLogoutModal,
    endShiftAndLogout,
    syncWithRemoteOrderMax,
  } = useCart();

  useEffect(() => {
    if (defaultTab && defaultTab !== 'pos') {
      setActiveNavbarTab(defaultTab);
    }
  }, [defaultTab, setActiveNavbarTab]);

  // SWR for live products & categories
  const {
    data: productsData,
    error: productsError,
    isLoading: isLoadingProducts,
    mutate: mutateProducts,
  } = useSWR<Product[]>('/products', fetchProducts, {
    revalidateOnFocus: true,
    revalidateIfStale: true,
  });

  const {
    data: categoriesData,
    mutate: mutateCategories,
  } = useSWR<Category[]>('/categories', fetchCategories, {
    revalidateOnFocus: true,
  });

  // SWR for live orders
  const {
    data: ordersData,
    mutate: mutateOrders,
  } = useSWR<Order[]>('/orders', fetchOrders, {
    revalidateOnFocus: true,
    refreshInterval: 10000,
  });

  useEffect(() => {
    if (ordersData && Array.isArray(ordersData)) {
      syncWithRemoteOrderMax(ordersData);
    }
  }, [ordersData, syncWithRemoteOrderMax]);

  const products = useMemo(() => {
    return (productsData || []).filter((p) => !isRawIngredient(p));
  }, [productsData]);

  const categories = useMemo(() => {
    return (categoriesData || []).filter((c) => {
      const name = (c.name || '').toLowerCase();
      return !name.includes('raw ingredient') && !name.includes('raw material') && name !== 'inventory';
    });
  }, [categoriesData]);

  const orders = ordersData || [];

  // Orders Queue State: Strictly toggled between 'in_queue' and 'finished' (default: 'in_queue')
  const [orderQueueTab, setOrderQueueTab] = useState<'in_queue' | 'finished'>('in_queue');
  const [inQueueFilter, setInQueueFilter] = useState<'all' | 'cooking' | 'ready'>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState<string>('');
  const [orderSortOrder, setOrderSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);

  // Live timer ticker for real-time order placement and rider transit countdowns
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTimestamp(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  // KDS & Table Filter States
  const [kdsStationFilter, setKdsStationFilter] = useState<string>('all');
  const [tableSectionFilter, setTableSectionFilter] = useState<string>('all');

  // Delivery Edit Modal State
  const [selectedDeliveryOrder, setSelectedDeliveryOrder] = useState<Order | null>(null);
  const [isEditDeliveryModalOpen, setIsEditDeliveryModalOpen] = useState(false);

  const isOrderFinished = (status?: string | null, order?: Order) => {
    const s = (status || order?.status || '').toLowerCase().trim();
    if (
      s === 'completed' ||
      s === 'served' ||
      s === 'delivered' ||
      s === 'cancelled' ||
      s === 'void' ||
      s === 'paid'
    ) {
      return true;
    }
    if (order) {
      const deliveryStatus = ((order as any).delivery_status || '').toLowerCase().trim();
      const paymentStatus = ((order as any).payment_status || '').toLowerCase().trim();
      if (
        deliveryStatus === 'delivered' ||
        deliveryStatus === 'completed' ||
        deliveryStatus === 'cancelled'
      ) {
        return true;
      }
      const isDelivery =
        (order.order_type || '').toLowerCase().includes('delivery') ||
        (order.table_number || '').toLowerCase().includes('delivery');
      if (isDelivery && (paymentStatus === 'paid' || deliveryStatus === 'delivered')) {
        return true;
      }
      const notes = (order.notes || '').toLowerCase();
      if (
        notes.includes('order cancelled') ||
        notes.includes('payment received') ||
        notes.includes('delivered & completed')
      ) {
        return true;
      }
    }
    return false;
  };

  const inQueueOrders = useMemo(() => {
    return orders.filter((o) => !isOrderFinished(o.status, o));
  }, [orders]);

  const finishedOrders = useMemo(() => {
    return orders.filter((o) => isOrderFinished(o.status, o));
  }, [orders]);

  const readyOrders = useMemo(() => {
    return inQueueOrders.filter((o) => (o.status || '').toLowerCase() === 'ready');
  }, [inQueueOrders]);

  const cookingOrders = useMemo(() => {
    return inQueueOrders.filter((o) => (o.status || '').toLowerCase() !== 'ready');
  }, [inQueueOrders]);

  const displayedOrders = useMemo(() => {
    let base = orderQueueTab === 'in_queue' ? inQueueOrders : finishedOrders;

    if (orderQueueTab === 'in_queue') {
      if (inQueueFilter === 'cooking') {
        base = cookingOrders;
      } else if (inQueueFilter === 'ready') {
        base = readyOrders;
      }
    }

    const q = orderSearchQuery.toLowerCase().trim();
    const filtered = !q
      ? base
      : base.filter((o) => {
          const numMatch = (o.order_number || '').toLowerCase().includes(q);
          const nameMatch = (o.customer_name || '').toLowerCase().includes(q);
          const tableMatch = (o.table_number || '').toLowerCase().includes(q);
          return numMatch || nameMatch || tableMatch;
        });

    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.created_at).getTime() || 0;
      const timeB = new Date(b.created_at).getTime() || 0;
      return orderSortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [orderQueueTab, inQueueFilter, inQueueOrders, finishedOrders, cookingOrders, readyOrders, orderSearchQuery, orderSortOrder]);

  const handleUpdateOrderStatus = async (orderId: number, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, { status: nextStatus });
      toast.success(`Order #${orderId} updated to ${nextStatus}`);
      await mutateOrders();
    } catch (err: any) {
      console.error('Status update failed:', err);
      toast.error(err?.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const renderOrderCard = (o: Order, isFinished: boolean) => {
    const timeStr = (() => {
      try {
        return new Date(o.created_at).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      } catch {
        return '';
      }
    })();

    const elapsedMinutes = (() => {
      try {
        const ms = Date.now() - new Date(o.created_at).getTime();
        return Math.max(0, Math.floor(ms / 60000));
      } catch {
        return 0;
      }
    })();

    const isReady = (o.status || '').toLowerCase() === 'ready';

    const tableStr = (o.table_number || '').toLowerCase();
    const orderTypeStr = (o.order_type || '').toLowerCase();
    const isDelivery = tableStr.includes('delivery') || orderTypeStr.includes('delivery');
    const isTakeaway = tableStr.includes('take') || tableStr.includes('to go') || (!o.table_number && !isDelivery);
    const channelLabel = isDelivery ? 'Delivery' : isTakeaway ? 'To Go' : (o.table_number || 'Dine In');

    // Delivery & Transit metrics
    const orderNotes = o.notes || '';
    const deliveryStatusRaw = ((o as any).delivery_status || '').toUpperCase();
    const orderStatusRaw = (o.status || '').toUpperCase();

    const isPickedUp =
      isDelivery &&
      (orderStatusRaw === 'PICKED_UP' ||
        orderStatusRaw === 'PICKED UP' ||
        orderStatusRaw === 'OUT_FOR_DELIVERY' ||
        orderStatusRaw === 'OUT FOR DELIVERY' ||
        deliveryStatusRaw === 'PICKED_UP' ||
        deliveryStatusRaw === 'OUT_FOR_DELIVERY' ||
        Boolean((o as any).picked_up_at) ||
        orderNotes.includes('[Bag Picked Up at'));

    const estimatedTripMinutes: number =
      Number((o as any).estimated_minutes) ||
      (orderNotes.match(/Maps Est:\s*(\d+)m/i)?.[1]
        ? Number(orderNotes.match(/Maps Est:\s*(\d+)m/i)![1])
        : 25);

    const pickedUpTimestamp: number | null = (() => {
      if (!isPickedUp) return null;
      if ((o as any).picked_up_at) {
        const t = new Date((o as any).picked_up_at).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      const noteMatch = orderNotes.match(/\[Bag Picked Up at [^•]+•\s*([^\]]+)\]/);
      if (noteMatch?.[1]) {
        const t = new Date(noteMatch[1].trim()).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      const t = new Date(o.updated_at || o.created_at).getTime();
      return !isNaN(t) && t > 0 ? t : null;
    })();

    const transitElapsedMinutes = pickedUpTimestamp
      ? Math.max(0, Math.floor((currentTimestamp - pickedUpTimestamp) / 60000))
      : 0;

    const remainingTripMinutes = Math.max(0, estimatedTripMinutes - transitElapsedMinutes);
    const isTripDelayed = isPickedUp && transitElapsedMinutes > estimatedTripMinutes;
    const delayedMinutes = transitElapsedMinutes - estimatedTripMinutes;
    const tripProgressPct = Math.min(
      100,
      Math.max(10, Math.round((transitElapsedMinutes / estimatedTripMinutes) * 100))
    );

    return (
      <div
        key={o.id}
        onClick={() => {
          if (isDelivery) {
            setSelectedDeliveryOrder(o);
            setIsEditDeliveryModalOpen(true);
          }
        }}
        className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-4.5 transition-all duration-200 hover:shadow-md dark:bg-slate-900/95 ${
          isDelivery ? 'cursor-pointer hover:border-blue-400 dark:hover:border-blue-600' : ''
        } ${
          isReady
            ? 'border-emerald-300 shadow-xs ring-1 ring-emerald-500/25 dark:border-emerald-700/80'
            : isFinished
            ? 'border-slate-200/85 dark:border-slate-800'
            : 'border-slate-200/85 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
        }`}
      >
        <div className="space-y-3">
          {/* Top Bar: Order number & refined status badge */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono font-black text-slate-900 dark:text-white text-xs tracking-tight">
                #{o.order_number}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {isDelivery ? (
                  <Car className="h-3 w-3 text-sky-500" />
                ) : isTakeaway ? (
                  <ShoppingBag className="h-3 w-3 text-emerald-500" />
                ) : (
                  <Utensils className="h-3 w-3 text-amber-500" />
                )}
                <span>{channelLabel}</span>
              </span>

              {/* Edit favicon / icon button for delivery orders in queue */}
              {isDelivery && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDeliveryOrder(o);
                    setIsEditDeliveryModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center h-6 w-6 rounded-lg border border-blue-200 bg-blue-50/70 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white transition shadow-2xs active:scale-95"
                  title="Edit Delivery & Rider Details"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>

            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1.5 ${
                isFinished
                  ? 'bg-emerald-50/80 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/80'
                  : isDelivery && isPickedUp
                  ? 'bg-sky-50 text-sky-700 border border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800'
                  : isReady
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                  : o.status === 'In Kitchen'
                  ? 'bg-sky-50 text-sky-700 border border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                  : 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
              }`}
            >
              {isFinished ? (
                <>
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  <span>{o.status || 'Completed'}</span>
                </>
              ) : isDelivery && isPickedUp ? (
                <>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-sky-500"></span>
                  </span>
                  <span>In Transit ({transitElapsedMinutes}m)</span>
                </>
              ) : isReady ? (
                <>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span>Ready for Handover</span>
                </>
              ) : o.status === 'In Kitchen' ? (
                <>
                  <ChefHat className="h-3 w-3 text-sky-500" />
                  <span>In Kitchen</span>
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3 text-amber-500" />
                  <span>Pending</span>
                </>
              )}
            </span>
          </div>

          {/* Guest and Timing Info */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {o.customer_name || 'Walk-in Guest'}
            </h4>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
              <span>{timeStr}</span>
              <span>•</span>
              <span className={`font-medium ${elapsedMinutes > 20 && !isFinished ? 'text-rose-500 font-bold' : ''}`}>
                {elapsedMinutes < 1 ? 'Just placed' : `${elapsedMinutes}m elapsed`}
              </span>
            </div>
          </div>

          {/* Live Delivery Transit Widget & Google Maps Average Timer */}
          {isDelivery && (
            isPickedUp ? (
              <div className="rounded-xl border border-sky-200/90 bg-gradient-to-br from-sky-50/90 via-blue-50/60 to-indigo-50/40 p-2.5 text-xs dark:border-sky-900/60 dark:from-sky-950/50 dark:via-blue-950/40 dark:to-indigo-950/30 shadow-2xs">
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-sky-900 dark:text-sky-200">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                    </span>
                    <span>🛵 Bag Picked Up • In Transit</span>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      isTripDelayed
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 animate-pulse'
                        : 'bg-white/90 text-sky-800 dark:bg-slate-900 dark:text-sky-300 shadow-2xs border border-sky-200/60 dark:border-sky-800'
                    }`}
                  >
                    {isTripDelayed ? `Delayed +${delayedMinutes}m` : `~${remainingTripMinutes}m left`}
                  </span>
                </div>

                {/* Transit Progress Bar */}
                <div className="w-full h-1.5 bg-sky-200/60 rounded-full overflow-hidden dark:bg-sky-950">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isTripDelayed ? 'bg-rose-500' : 'bg-gradient-to-r from-sky-500 to-blue-600'
                    }`}
                    style={{ width: `${tripProgressPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                  <span>⏱️ {transitElapsedMinutes}m elapsed on trip</span>
                  <span>Maps Avg: ~{estimatedTripMinutes}m</span>
                </div>
              </div>
            ) : !isFinished ? (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Clock className="h-3 w-3 text-sky-500" />
                  <span>Est. Maps Trip: ~{estimatedTripMinutes}m</span>
                </span>
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200/60 dark:border-amber-800/60">
                  Awaiting Pickup
                </span>
              </div>
            ) : null
          )}

          {/* Dish item rows */}
          {o.order_items && o.order_items.length > 0 && (
            <div className="space-y-1.5 py-2 border-t border-slate-100 text-[11px] dark:border-slate-800/80">
              {o.order_items.slice(0, 3).map((it) => (
                <div key={it.id} className="flex justify-between items-center">
                  <span className="truncate pr-2 text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-slate-900 dark:text-white">{it.quantity}x</span>{' '}
                    {it.product?.name || `Item #${it.product_id}`}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 shrink-0 font-medium">
                    {currencySymbol}
                    {Number(it.unit_price) * it.quantity}
                  </span>
                </div>
              ))}
              {o.order_items.length > 3 && (
                <div className="text-[10px] font-medium text-slate-400 pt-0.5">
                  +{o.order_items.length - 3} more items...
                </div>
              )}
            </div>
          )}

          {/* Kitchen note callout if present */}
          {o.notes && (
            <div className="rounded-xl bg-amber-50/70 border border-amber-200/60 p-2 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300 flex items-start gap-1.5">
              <AlertCircle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
              <span className="truncate"><span className="font-bold">Note:</span> {o.notes}</span>
            </div>
          )}
        </div>

        {/* Card Footer: Total Amount & Single Sleek Action Button */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <div className="flex justify-between items-center">
            <span className="text-[11px] text-slate-400 font-medium">Order Total</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
              {currencySymbol}
              {Number(o.grand_total).toFixed(2)}
            </span>
          </div>

          {/* Action button */}
          {!isFinished ? (
            isReady ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  window.dispatchEvent(
                    new CustomEvent('open-order-settlement', { detail: o })
                  );
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 py-2.5 px-4 text-xs font-bold text-white shadow-sm shadow-emerald-600/25 transition active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Settle &amp; Handover</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={updatingOrderId === o.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleUpdateOrderStatus(o.id, 'Ready');
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 py-2.5 px-4 text-xs font-bold shadow-xs transition active:scale-[0.98]"
              >
                {updatingOrderId === o.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <ChefHat className="h-4 w-4 text-emerald-400" />
                )}
                <span>Mark as Ready</span>
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={updatingOrderId === o.id}
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateOrderStatus(o.id, 'In Kitchen');
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 py-2 px-3 text-xs font-semibold transition active:scale-[0.98]"
              title="Return order to In Kitchen queue"
            >
              {updatingOrderId === o.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>Move to Queue</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  // Calculate dynamic product counts per category
  const productCounts = useMemo(() => {
    const counts: Record<number | string, number> = {};
    products.forEach((p) => {
      if (p.category_id) {
        counts[p.category_id] = (counts[p.category_id] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Filter products by category, dietary type, and search query
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // 1. Category Filter
      const matchesCategory =
        selectedCategory === 'all' ||
        p.category_id === selectedCategory ||
        String(p.category_id) === String(selectedCategory);

      // 2. Dietary Filter (Veg, Non-Veg, Egg)
      let matchesDietary = true;
      if (dietaryFilter !== 'all') {
        const pDiet = (p.dietary_type || '').toLowerCase();
        matchesDietary = pDiet === dietaryFilter.toLowerCase();
      }

      // 3. Search Query Filter
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q));

      return matchesCategory && matchesDietary && matchesSearch;
    });
  }, [products, selectedCategory, dietaryFilter, searchQuery]);

  // Derived Kitchen Tickets from active orders
  const kitchenTickets = useMemo(() => {
    const active = orders.filter(
      (o) => o.status !== 'Completed' && o.status !== 'Delivered' && o.status !== 'Served'
    );
    const tickets: {
      id: string;
      orderId: number;
      orderNumber: string;
      station: string;
      item: string;
      quantity: number;
      note?: string | null;
      time: string;
      elapsedMinutes: number;
      status: string;
      table: string;
    }[] = [];

    active.forEach((order) => {
      const timeStr = (() => {
        try {
          return new Date(order.created_at).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          });
        } catch {
          return '';
        }
      })();

      const elapsedMinutes = (() => {
        try {
          const ms = Date.now() - new Date(order.created_at).getTime();
          return Math.max(0, Math.floor(ms / 60000));
        } catch {
          return 0;
        }
      })();

      (order.order_items || []).forEach((item, idx) => {
        const prod = item.product;
        const station = prod?.category?.station || 'Main Kitchen';
        tickets.push({
          id: `${order.order_number}-${idx + 1}`,
          orderId: order.id,
          orderNumber: order.order_number,
          station,
          item: prod?.name || `Product #${item.product_id}`,
          quantity: item.quantity,
          note: order.notes,
          time: timeStr,
          elapsedMinutes,
          status: order.status || 'In Kitchen',
          table: order.table_number || 'Takeaway',
        });
      });
    });

    if (kdsStationFilter === 'all') return tickets;
    return tickets.filter((t) => t.station.toLowerCase().includes(kdsStationFilter.toLowerCase()));
  }, [orders, kdsStationFilter]);

  // Set of occupied table names
  const occupiedTables = useMemo(() => {
    const tableSet = new Set<string>();
    orders
      .filter((o) => o.status !== 'Completed' && o.status !== 'Delivered' && o.status !== 'Cancelled')
      .forEach((o) => {
        if (o.table_number) {
          tableSet.add(o.table_number.toLowerCase().trim());
        }
      });
    return tableSet;
  }, [orders]);

  // Map of occupied tables to their active orders
  const occupiedTableOrders = useMemo(() => {
    const map = new Map<string, Order>();
    orders
      .filter((o) => o.status !== 'Completed' && o.status !== 'Delivered' && o.status !== 'Cancelled')
      .forEach((o) => {
        if (o.table_number) {
          map.set(o.table_number.toLowerCase().trim(), o);
        }
      });
    return map;
  }, [orders]);

  // Restaurant floor plan table definitions
  const allRestaurantTables = useMemo(() => {
    return [
      { id: 'Table 01', label: 'Table 01', zone: 'main', zoneLabel: 'Main Dining', seats: 2 },
      { id: 'Table 02', label: 'Table 02', zone: 'main', zoneLabel: 'Main Dining', seats: 2 },
      { id: 'Table 03', label: 'Table 03', zone: 'main', zoneLabel: 'Main Dining', seats: 4 },
      { id: 'Table 04', label: 'Table 04', zone: 'main', zoneLabel: 'Main Dining', seats: 4 },
      { id: 'Table 05', label: 'Table 05', zone: 'main', zoneLabel: 'Main Dining', seats: 4 },
      { id: 'Table 06', label: 'Table 06', zone: 'main', zoneLabel: 'Main Dining', seats: 6 },
      { id: 'Table 07', label: 'Table 07', zone: 'main', zoneLabel: 'Main Dining', seats: 6 },
      { id: 'Table 08', label: 'Table 08', zone: 'main', zoneLabel: 'Main Dining', seats: 8 },
      { id: 'Table 09', label: 'Table 09', zone: 'vip', zoneLabel: 'Family & VIP', seats: 6 },
      { id: 'Table 10', label: 'Table 10', zone: 'vip', zoneLabel: 'Family & VIP', seats: 8 },
      { id: 'Table 11', label: 'Table 11', zone: 'vip', zoneLabel: 'Family & VIP', seats: 10 },
      { id: 'Table 12', label: 'Table 12', zone: 'vip', zoneLabel: 'Family & VIP', seats: 12 },
      { id: 'Table 13', label: 'Table 13', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 2 },
      { id: 'Table 14', label: 'Table 14', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 4 },
      { id: 'Table 15', label: 'Table 15', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 4 },
      { id: 'Table 16', label: 'Table 16', zone: 'patio', zoneLabel: 'Outdoor Patio', seats: 6 },
    ];
  }, []);

  const filteredTables = useMemo(() => {
    if (tableSectionFilter === 'all') return allRestaurantTables;
    return allRestaurantTables.filter((t) => t.zone === tableSectionFilter);
  }, [allRestaurantTables, tableSectionFilter]);

  const totalOccupiedCount = useMemo(() => {
    return allRestaurantTables.filter((t) => {
      const lower = t.label.toLowerCase();
      return (
        occupiedTables.has(lower) ||
        occupiedTables.has(`table ${t.label.replace(/[^0-9]/g, '')}`.toLowerCase())
      );
    }).length;
  }, [allRestaurantTables, occupiedTables]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#f4f6f8] text-slate-900 font-sans select-none dark:bg-slate-950 dark:text-slate-100">
      {/* Real-time Supabase postgres_changes listener for Ready orders and low inventory */}
      <GlobalListeners />

      {/* Supervisor Mode Banner for Manager/Admin Remote Access */}
      <SupervisorAccessBanner />

      {/* DreamsPOS Full-Width Top Bar */}
      <TopHeader />

      {/* Main Workspace Split: Scrollable Catalog / Modules & Right Order Ticket */}
      <div className="flex flex-1 overflow-hidden">
          {/* Main Catalog View Area */}
          <div className="flex flex-1 flex-col overflow-y-auto px-6 py-4.5 space-y-4 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
            <AnimatePresence mode="wait">
              {/* POS Catalog View */}
              {activeNavbarTab === 'pos' && (
                <motion.div
                  key="pos-catalog"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  {/* A. Recent Active Orders Carousel */}
                  <RecentOrdersBar />

                  {/* B. SanPOS Category Filter Pills & Dietary Selectors */}
                  <CategoryMenu
                    categories={categories}
                    productCounts={productCounts}
                    onRefresh={() => {
                      mutateProducts();
                      mutateCategories();
                      mutateOrders();
                    }}
                  />

                  {/* C. SanPOS Responsive Product Grid */}
                  <ProductGrid
                    products={filteredProducts}
                    isLoading={isLoadingProducts}
                    error={productsError}
                    onRetry={() => {
                      mutateProducts();
                      mutateCategories();
                    }}
                  />
                </motion.div>
              )}

              {/* Orders History & Live Queue Tab */}
              {activeNavbarTab === 'orders' && (
                <motion.div
                  key="orders-tab"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="space-y-4 w-full max-w-7xl mx-auto pb-10"
                >
                  {/* Summary Metric Stats Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">In Queue</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                          <Clock className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-slate-900 dark:text-white">
                          {inQueueOrders.length}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">active orders</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">In Kitchen</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                          <ChefHat className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-slate-900 dark:text-white">
                          {cookingOrders.length}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">cooking now</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Ready</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                          <Sparkles className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
                          {readyOrders.length}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">ready to handover</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Finished</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-slate-900 dark:text-white">
                          {finishedOrders.length}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">settled today</span>
                      </div>
                    </div>
                  </div>

                  {/* Top Bar: Title, Live Sync Badge & Controls */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                          Live Order Queue
                        </h2>
                        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-400">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                          </span>
                          <span>Live Sync</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Seamlessly monitor cooking progress and finalize guest handovers
                      </p>
                    </div>

                    {/* Controls: Search, Two Main Queue Toggle Buttons (In Queue / Finished), Sort, Refresh */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Search Filter Box */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={orderSearchQuery}
                          onChange={(e) => setOrderSearchQuery(e.target.value)}
                          placeholder="Search order #, guest, table..."
                          className="w-44 sm:w-52 rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Primary Toggle: In Queue vs Finished */}
                      <div className="flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                        <button
                          type="button"
                          onClick={() => setOrderQueueTab('in_queue')}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                            orderQueueTab === 'in_queue'
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5 text-amber-500" />
                          <span>In Queue</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                              orderQueueTab === 'in_queue'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {inQueueOrders.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOrderQueueTab('finished')}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                            orderQueueTab === 'finished'
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Finished</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                              orderQueueTab === 'finished'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {finishedOrders.length}
                          </span>
                        </button>
                      </div>

                      {/* Sort Order Button */}
                      <button
                        type="button"
                        onClick={() =>
                          setOrderSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
                        }
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        title="Sort chronological order"
                      >
                        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                        <span className="hidden sm:inline">{orderSortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
                      </button>

                      {/* Sync Button */}
                      <button
                        type="button"
                        onClick={() => {
                          mutateOrders();
                          toast.success('Orders synchronized');
                        }}
                        className="flex items-center justify-center h-8 w-8 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                        title="Sync with database"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                      </button>
                    </div>
                  </div>

                  {/* Sub-Filters when viewing In Queue */}
                  {orderQueueTab === 'in_queue' && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400">Filter:</span>
                      {[
                        { id: 'all', label: `All Active (${inQueueOrders.length})` },
                        { id: 'cooking', label: `Cooking (${cookingOrders.length})` },
                        { id: 'ready', label: `Ready for Handover (${readyOrders.length})` },
                      ].map((sub) => {
                        const isActive = inQueueFilter === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setInQueueFilter(sub.id as any)}
                            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                              isActive
                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Orders Cards Grid: Shows ONLY the selected tab's orders */}
                  {displayedOrders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center rounded-3xl border border-dashed border-slate-200 bg-white/50 p-12 dark:border-slate-800 dark:bg-slate-900/30">
                      {orderQueueTab === 'in_queue' ? (
                        <>
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-3 dark:bg-amber-950/50 dark:text-amber-400">
                            <Clock className="h-7 w-7" />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            {orderSearchQuery ? 'No matching in-queue orders' : 'Active Queue is Clear!'}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-sm">
                            {orderSearchQuery
                              ? `No active orders match "${orderSearchQuery}". Try clearing your search.`
                              : 'No orders are currently waiting in kitchen preparation or awaiting handover.'}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-3 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <CheckCircle2 className="h-7 w-7" />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            {orderSearchQuery ? 'No matching finished orders' : 'No Finished Orders Yet'}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-sm">
                            {orderSearchQuery
                              ? `No settled orders match "${orderSearchQuery}". Try clearing your search.`
                              : 'Completed and settled orders will appear here once finalized.'}
                          </p>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {displayedOrders.map((o) => renderOrderCard(o, orderQueueTab === 'finished'))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Kitchen Station Tab (KDS) */}
              {activeNavbarTab === 'kitchen' && (
                <motion.div
                  key="kitchen-tab"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="space-y-4 w-full max-w-7xl mx-auto pb-10"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <ChefHat className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-black text-slate-900 dark:text-white">
                          Kitchen Display Station (KDS)
                        </h2>
                        <p className="text-xs text-slate-400">
                          Real-time prep station routing and kitchen dispatch timers
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                        {kitchenTickets.length} Active Tickets
                      </span>
                    </div>
                  </div>

                  {/* KDS Station Filter Chips */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[
                      { id: 'all', label: 'All Stations' },
                      { id: 'Main Kitchen', label: 'Main Kitchen' },
                      { id: 'Grill', label: 'Grill & BBQ' },
                      { id: 'Pizza', label: 'Pizza & Oven' },
                      { id: 'Bar', label: 'Beverages & Bar' },
                    ].map((st) => {
                      const isActive = kdsStationFilter === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setKdsStationFilter(st.id)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                            isActive
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>

                  {kitchenTickets.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 rounded-3xl border border-dashed border-slate-200 bg-white/50 dark:border-slate-800 dark:bg-slate-900/30">
                      <ChefHat className="h-10 w-10 text-slate-300 mb-2 stroke-1" />
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        Kitchen Prep Queue is Clear
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm">
                        New orders sent from cashier will route to their designated kitchen station automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {kitchenTickets.map((k) => {
                        const isUrgent = k.elapsedMinutes > 20;
                        const isWarning = k.elapsedMinutes > 10 && !isUrgent;

                        return (
                          <div
                            key={k.id}
                            className={`rounded-2xl border bg-white p-4 space-y-3 shadow-2xs transition-all dark:bg-slate-900 ${
                              isUrgent
                                ? 'border-rose-300 dark:border-rose-800'
                                : isWarning
                                ? 'border-amber-300 dark:border-amber-800'
                                : 'border-slate-200/80 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400">
                                  #{k.orderNumber}
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {k.table}
                                </span>
                              </div>

                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  isUrgent
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400'
                                    : isWarning
                                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400'
                                }`}
                              >
                                {k.elapsedMinutes}m in prep
                              </span>
                            </div>

                            <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                <span className="text-emerald-600 dark:text-emerald-400 font-mono">{k.quantity}x</span>{' '}
                                {k.item}
                              </h4>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                                {k.station}
                              </span>
                            </div>

                            {k.note && (
                              <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/60 p-2 rounded-xl dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300">
                                <span className="font-bold">Chef Note:</span> {k.note}
                              </p>
                            )}

                            <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                              <span className="flex items-center gap-1 font-medium">
                                <Clock className="h-3 w-3" />
                                <span>{k.time}</span>
                              </span>
                              <button
                                type="button"
                                disabled={updatingOrderId === k.orderId}
                                onClick={() => handleUpdateOrderStatus(k.orderId, 'Ready')}
                                className="flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 py-1.5 px-3 text-[11px] font-bold transition active:scale-95 disabled:opacity-50"
                              >
                                {updatingOrderId === k.orderId ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                                <span>Ready</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Table Floor Plan Tab */}
              {(activeNavbarTab === 'table' || activeNavbarTab === 'reservation') && (
                <motion.div
                  key="table-tab"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="space-y-4 w-full max-w-7xl mx-auto pb-10"
                >
                  {/* Table Management Top Bar & Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Capacity</span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-slate-900 dark:text-white">
                          {allRestaurantTables.length}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">dining tables</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Occupied Tables</span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-rose-600 dark:text-rose-400">
                          {totalOccupiedCount}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">in service</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Available</span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
                          {allRestaurantTables.length - totalOccupiedCount}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">ready to seat</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Floor Occupancy</span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-black text-slate-900 dark:text-white">
                          {Math.round((totalOccupiedCount / allRestaurantTables.length) * 100)}%
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">fill rate</span>
                      </div>
                    </div>
                  </div>

                  {/* Header & Section Filter Chips */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <Grid2X2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-black text-slate-900 dark:text-white">
                          Floor Plan & Table Management
                        </h2>
                        <p className="text-xs text-slate-400">
                          Tap any table to assign it to an order or settle its dining ticket
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {[
                        { id: 'all', label: 'All Zones' },
                        { id: 'main', label: 'Main Dining (T1–T8)' },
                        { id: 'vip', label: 'VIP Lounge (T9–T12)' },
                        { id: 'patio', label: 'Patio (T13–T16)' },
                      ].map((sec) => {
                        const isActive = tableSectionFilter === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => setTableSectionFilter(sec.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                              isActive
                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {sec.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Table Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3.5">
                    {filteredTables.map((t) => {
                      const lower = t.label.toLowerCase();
                      const numOnly = t.label.replace(/[^0-9]/g, '');
                      const isOccupied =
                        occupiedTables.has(lower) ||
                        occupiedTables.has(`table ${numOnly}`.toLowerCase());

                      const activeOrder =
                        occupiedTableOrders.get(lower) ||
                        occupiedTableOrders.get(`table ${numOnly}`.toLowerCase()) ||
                        Array.from(occupiedTableOrders.values()).find(
                          (o) => (o.table_number || '').toLowerCase().includes(lower)
                        );

                      return (
                        <div
                          key={t.id}
                          className={`rounded-2xl border p-4 space-y-3 transition-all duration-200 select-none ${
                            isOccupied
                              ? 'border-rose-200 bg-white dark:border-rose-900/60 dark:bg-slate-900 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-emerald-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                {t.label}
                              </h4>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {t.zoneLabel} &bull; {t.seats} Seats
                              </span>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isOccupied
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-400'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-400'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${isOccupied ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                              <span>{isOccupied ? 'Occupied' : 'Available'}</span>
                            </span>
                          </div>

                          {isOccupied && activeOrder ? (
                            <div className="rounded-xl bg-slate-50 p-2.5 space-y-1 text-xs dark:bg-slate-800/60">
                              <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-2">
                                  {activeOrder.customer_name || 'Walk-in Guest'}
                                </span>
                                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                                  {currencySymbol}{Number(activeOrder.grand_total).toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-slate-400">
                                <span className="font-mono">#{activeOrder.order_number}</span>
                                <span className="font-medium text-amber-600 dark:text-amber-400">{activeOrder.status}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-2.5 text-center text-[11px] text-slate-400 dark:border-slate-800">
                              Ready for seating & order entry
                            </div>
                          )}

                          <div className="flex gap-2 pt-1">
                            {isOccupied && activeOrder ? (
                              <button
                                type="button"
                                onClick={() => {
                                  window.dispatchEvent(
                                    new CustomEvent('open-order-settlement', { detail: activeOrder })
                                  );
                                }}
                                className="flex-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 py-2 px-3 text-xs font-bold text-white shadow-xs transition active:scale-95"
                              >
                                Settle Bill
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setTableNumber(t.label);
                                  setActiveNavbarTab('pos');
                                  toast.success(`${t.label} selected for ticket`);
                                }}
                                className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 py-2 px-3 text-xs font-bold transition active:scale-95"
                              >
                                + Start Order
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* Notifications Tab */}
              {activeNavbarTab === 'notifications' && (
                <PosNotificationsView />
              )}

              {/* Settings Tab */}
              {activeNavbarTab === 'settings' && (
                <PosSettingsView />
              )}

              {/* Profile Tab */}
              {activeNavbarTab === 'profile' && (
                <PosProfileView />
              )}
            </AnimatePresence>
          </div>

          {/* 3. Rightmost Column: SanPOS Order Ticket Sidebar (only visible on Menu/POS view) */}
          {activeNavbarTab === 'pos' && (
            <OrderTicket
              onOrderSuccess={() => {
                mutateProducts();
                mutateOrders();
              }}
            />
          )}
        </div>

      {/* Global Thermal Receipt On-Screen Preview Modal */}
      <ThermalReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={closeReceiptModal}
        data={activeReceiptData}
        config={receiptConfig}
        currencySymbol={currencySymbol}
        autoPrint={shouldAutoPrint}
      />

      {/* Global Cashier Logout Confirmation Modal */}
      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={closeLogoutModal}
        onConfirm={endShiftAndLogout}
        cashierName={cashierName}
        cashierRole={cashierRole}
        cashierCode={cashierCode}
        cashierAvatar={cashierAvatar}
        cashierInitials={cashierInitials}
        shiftClockIn={shiftClockIn}
        shiftDuration={shiftDuration}
        ordersCount={cashierOrders?.length || 0}
      />

      {/* Global Delivery Order Details & Rider Edit Modal */}
      <EditDeliveryOrderModal
        isOpen={isEditDeliveryModalOpen}
        order={selectedDeliveryOrder}
        onClose={() => {
          setIsEditDeliveryModalOpen(false);
          setSelectedDeliveryOrder(null);
        }}
        onOrderUpdated={() => {
          mutateOrders();
        }}
      />

      {/* Global Hardware Printable Node (Isolated exclusively for physical thermal printer spooler) */}
      {activeReceiptData && (
        <div
          id="printable-thermal-receipt"
          data-width={receiptConfig.paperWidth}
          className="hidden print:block fixed -left-[9999px] -top-[9999px] pointer-events-none opacity-0 select-none"
          style={{ display: 'none' }}
          aria-hidden="true"
        >
          <ThermalReceipt
            data={activeReceiptData}
            config={receiptConfig}
            currencySymbol={currencySymbol}
            isPrintOnly={true}
          />
        </div>
      )}
    </div>
  );
}

export default function PosCashierPage({ defaultTab = 'pos' }: { defaultTab?: NavbarTab }) {
  return (
    <PromotionsProvider>
      <CartProvider>
        <PosTerminalContent defaultTab={defaultTab} />
      </CartProvider>
    </PromotionsProvider>
  );
}
