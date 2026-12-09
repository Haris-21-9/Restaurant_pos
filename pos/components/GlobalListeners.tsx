'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { notifyKitchenReady, notifyStockLow } from '@/src/lib/notifications';
import { mutate } from 'swr';

/**
 * Global Realtime Listeners for POS Cashier Terminal
 * Subscribes to Supabase Postgres changes on `orders` and `products` tables.
 * Dispatches glassmorphic Sonner toasts, plays audio cues, and updates global notification inbox.
 */
export default function GlobalListeners() {
  const supabaseRef = useRef(createClient());

  useEffect(() => {
    const supabase = supabaseRef.current;

    console.log('[POS Realtime] Subscribing to postgres_changes for orders and products...');

    const channel = supabase
      .channel('pos-terminal-realtime-channel')
      // 1. Subscribe to UPDATE events on orders table (Kitchen status changes)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        (payload: any) => {
          console.log('[POS Realtime] Order UPDATE received:', payload);
          const updated = payload.new;
          const old = payload.old;

          // Check if status changed to 'Ready'
          if (updated && updated.status === 'Ready' && old?.status !== 'Ready') {
            const orderId = updated.id;
            const orderNumber = updated.order_number || `#${orderId}`;
            const tableNumber = updated.table_number || updated.table;

            // Trigger polished Glassmorphic Sonner Toast + Audio Chime + Inbox event
            notifyKitchenReady(orderId, {
              orderNumber,
              table: tableNumber,
              itemsSummary: updated.notes || undefined,
            });
          }

          // Invalidate cache so POS tables and order list update immediately
          mutate('/orders');
          mutate('/api/orders');
        }
      )
      // 2. Subscribe to INSERT events on orders table (New orders received across any cashier terminal)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload: any) => {
          console.log('[POS Realtime] Order INSERT received across terminals:', payload);
          mutate('/orders');
          mutate('/api/orders');
          mutate('/api/orders/next-receipt');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('pos_order_inserted', { detail: payload }));
          }
        }
      )
      // 3. Subscribe to all events (INSERT, UPDATE, DELETE) on products table
      // (Instantly brings new dishes, recipes, and price updates from Admin to Cashier POS)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'products',
        },
        (payload: any) => {
          console.log('[POS Realtime] Product event received from Admin/DB:', payload.eventType, payload);
          const updated = payload.new;
          const old = payload.old;

          if (updated && payload.eventType === 'UPDATE') {
            const currentInventory =
              updated.inventory_count !== undefined
                ? updated.inventory_count
                : updated.quantity_in_stock !== undefined
                ? updated.quantity_in_stock
                : undefined;

            const oldInventory =
              old?.inventory_count !== undefined
                ? old.inventory_count
                : old?.quantity_in_stock !== undefined
                ? old.quantity_in_stock
                : undefined;

            const isNowZero = currentInventory !== undefined && currentInventory <= 0;
            const wasAboveZero = oldInventory !== undefined ? oldInventory > 0 : true;
            const isNowUnavailable = updated.is_available === false;
            const wasAvailable = old?.is_available !== false;

            if ((isNowZero && wasAboveZero) || (isNowUnavailable && wasAvailable)) {
              notifyStockLow(updated.name || 'Product', {
                remaining: currentInventory !== undefined ? currentInventory : 0,
              });
            }
          }

          // Invalidate products cache across all cashier terminals
          mutate('/products');
          mutate('/api/products');
        }
      )
      // 4. Subscribe to categories table changes from Admin
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
        },
        () => {
          console.log('[POS Realtime] Category changes received from Admin');
          mutate('/categories');
          mutate('/api/categories');
          mutate('/products');
          mutate('/api/products');
        }
      )
      .subscribe((status: string) => {
        console.log('[POS Realtime] Realtime Channel status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return null;
}
