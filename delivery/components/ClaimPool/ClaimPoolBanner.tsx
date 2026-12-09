'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import './ClaimPoolBanner.css';

interface ClaimPoolOrder {
  id: string | number;
  order_number: string;
  ticket_id?: string;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  delivery_fee?: number;
  grand_total?: number;
  payment_method?: string;
  notes?: string;
  created_at?: string;
}

interface ClaimPoolBannerProps {
  riderId: string;
  riderName: string;
  supabase: SupabaseClient;
  onOrderClaimed: (order: any) => void;
  playAlertChime?: () => void;
}

export const ClaimPoolBanner: React.FC<ClaimPoolBannerProps> = ({
  riderId,
  riderName,
  supabase,
  onOrderClaimed,
  playAlertChime,
}) => {
  const [openOrders, setOpenOrders] = useState<ClaimPoolOrder[]>([]);
  const [claimingIds, setClaimingIds] = useState<Record<string, boolean>>({});
  const [claimFeedback, setClaimFeedback] = useState<Record<string, { message: string; isError: boolean }>>({});

  // 1. Initial Fetch of Open Pool Orders
  const fetchOpenOrders = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('status', 'OPEN_FOR_CLAIM')
        .order('id', { ascending: false });

      if (!error && data) {
        setOpenOrders(data);
      }
    } catch (err) {
      console.warn('Error fetching open claim orders:', err);
    }
  }, [supabase]);

  useEffect(() => {
    fetchOpenOrders();
  }, [fetchOpenOrders]);

  // 2. Realtime Subscription on public.orders for instant broadcast
  useEffect(() => {
    const channel = supabase
      .channel('delivery-claim-pool-stream')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          const { eventType, new: newRow, old: oldRow } = payload as any;

          if (eventType === 'INSERT' || eventType === 'UPDATE') {
            if (newRow && newRow.status === 'OPEN_FOR_CLAIM') {
              setOpenOrders((prev) => {
                const exists = prev.some((o) => String(o.id) === String(newRow.id));
                if (exists) {
                  return prev.map((o) => (String(o.id) === String(newRow.id) ? newRow : o));
                }
                // Play notification alert chime for new available delivery run
                if (playAlertChime) playAlertChime();
                return [newRow, ...prev];
              });
            } else if (newRow && newRow.status !== 'OPEN_FOR_CLAIM') {
              // Order transitioned to ASSIGNED, CANCELLED, etc.
              setOpenOrders((prev) => prev.filter((o) => String(o.id) !== String(newRow.id)));
            }
          } else if (eventType === 'DELETE') {
            if (oldRow && oldRow.id) {
              setOpenOrders((prev) => prev.filter((o) => String(o.id) !== String(oldRow.id)));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, playAlertChime]);

  // 3. Claim Handler via Supabase RPC
  const handleClaim = async (order: ClaimPoolOrder) => {
    const orderIdStr = String(order.id);
    const numericId = Number(order.id);

    setClaimingIds((prev) => ({ ...prev, [orderIdStr]: true }));

    try {
      const { data, error } = await supabase.rpc('claim_delivery_order', {
        p_order_id: numericId,
        p_rider_id: riderId || 'rider-4',
        p_rider_name: riderName || 'Rider',
      });

      if (error) {
        throw error;
      }

      if (data && data.success) {
        // Success: Alert & remove from claim pool
        setClaimFeedback((prev) => ({
          ...prev,
          [orderIdStr]: { message: 'Order Accepted! Added to Active Runs.', isError: false },
        }));

        setTimeout(() => {
          setOpenOrders((prev) => prev.filter((o) => String(o.id) !== orderIdStr));
          onOrderClaimed({
            ...order,
            status: 'ASSIGNED',
            rider_id: riderId,
            rider_name: riderName,
          });
        }, 600);
      } else {
        // Unsuccessful (claimed by another rider first)
        const reason = data?.reason || 'Already claimed by another rider';
        setClaimFeedback((prev) => ({
          ...prev,
          [orderIdStr]: { message: reason, isError: true },
        }));

        setTimeout(() => {
          setOpenOrders((prev) => prev.filter((o) => String(o.id) !== orderIdStr));
        }, 2200);
      }
    } catch (err: any) {
      console.error('Claim RPC error:', err);
      // Resilient fallback: Direct update using existing schema columns (status, notes, updated_at)
      try {
        const { error: directErr } = await supabase
          .from('orders')
          .update({
            status: 'ASSIGNED',
            notes: `Assigned to Rider: ${riderName} (${riderId})`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', numericId);

        if (!directErr) {
          setClaimFeedback((prev) => ({
            ...prev,
            [orderIdStr]: { message: 'Order Accepted! Added to Active Runs.', isError: false },
          }));
          setTimeout(() => {
            setOpenOrders((prev) => prev.filter((o) => String(o.id) !== orderIdStr));
            onOrderClaimed({
              ...order,
              status: 'ASSIGNED',
              rider_id: riderId,
              rider_name: riderName,
            });
          }, 600);
          return;
        }
      } catch {}

      setClaimFeedback((prev) => ({
        ...prev,
        [orderIdStr]: { message: 'Could not claim order. Please try again.', isError: true },
      }));
    } finally {
      setClaimingIds((prev) => ({ ...prev, [orderIdStr]: false }));
    }
  };

  if (openOrders.length === 0) {
    return null;
  }

  return (
    <section className="claim-pool-container" aria-label="Available Delivery Runs to Accept">
      <div className="claim-pool-header">
        <div className="claim-pool-title-group">
          <span className="claim-pool-radar-dot" aria-hidden="true" />
          <h2 className="claim-pool-title">
            Open Runs Available for Accept ({openOrders.length})
          </h2>
        </div>
        <span className="claim-pool-badge">Instant Claim Pool</span>
      </div>

      <div className="claim-pool-grid">
        {openOrders.map((ord) => {
          const ordId = String(ord.id);
          const isClaiming = !!claimingIds[ordId];
          const feedback = claimFeedback[ordId];
          const ticketId = ord.ticket_id || `#ORD-${ord.order_number || ord.id}`;
          const isCOD = (ord.payment_method || 'COD').toUpperCase() === 'COD';
          const fee = Number(ord.delivery_fee || 150);
          const grandTotal = Number(ord.grand_total || 0);

          return (
            <div key={ordId} className={`claim-card ${feedback ? (feedback.isError ? 'error' : 'success') : ''}`}>
              <div className="claim-card-top">
                <div className="claim-ticket-col">
                  <span className="claim-ticket-id">{ticketId}</span>
                  <span className="claim-customer-name">
                    {ord.customer_name || 'Customer'}
                    {ord.customer_phone ? ` • ${ord.customer_phone}` : ''}
                  </span>
                </div>

                <div className="claim-badges-col">
                  <span className={`claim-payment-badge ${isCOD ? 'cod' : 'prepaid'}`}>
                    {isCOD ? 'COD Cash' : 'Prepaid Card'}
                  </span>
                  <span className="claim-fee-badge">
                    Fee: Rs. {fee.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Drop-off Address */}
              <div className="claim-card-address">
                <svg
                  className="claim-address-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span className="claim-address-text">
                  {ord.delivery_address || 'Address provided on bag receipt'}
                </span>
              </div>

              {/* Total & Action Row */}
              <div className="claim-card-actions">
                <div className="claim-total-group">
                  <span className="claim-total-label">Collect Amount</span>
                  <span className="claim-total-val">
                    Rs. {grandTotal.toLocaleString()}
                  </span>
                </div>

                {feedback ? (
                  <div className={`claim-feedback-msg ${feedback.isError ? 'err' : 'ok'}`}>
                    <span>{feedback.message}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isClaiming}
                    className="claim-accept-btn"
                    onClick={() => handleClaim(ord)}
                  >
                    {isClaiming ? (
                      <>
                        <span className="claim-btn-spinner" aria-hidden="true" />
                        <span>Accepting...</span>
                      </>
                    ) : (
                      <>
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>Accept &amp; Claim Order</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

