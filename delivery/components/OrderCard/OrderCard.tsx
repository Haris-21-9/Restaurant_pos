'use client';

import React, { useState, useEffect } from 'react';
import { DeliveryOrder, DeliveryStatus } from '../../types';
import { CustomerSection } from '../CustomerSection/CustomerSection';
import { QuickActions } from '../QuickActions/QuickActions';
import { OrderItems } from '../OrderItems/OrderItems';
import { DeliveryStatusBar } from '../DeliveryStatusBar/DeliveryStatusBar';
import './OrderCard.css';

interface OrderCardProps {
  order: DeliveryOrder;
  onUpdateStatus: (orderId: string, nextStatus: DeliveryStatus) => Promise<void> | void;
  onCancelOrder?: (orderId: string, reason: string, returnToPool: boolean) => Promise<void> | void;
  isItemsExpanded?: boolean;
  onToggleItemsExpand?: () => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onUpdateStatus,
  onCancelOrder,
  isItemsExpanded,
  onToggleItemsExpand,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [elapsedText, setElapsedText] = useState('');
  const [mounted, setMounted] = useState(false);

  // Rider Order Cancellation & Release State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelMode, setCancelMode] = useState<'release' | 'cancel'>('release');
  const [selectedReason, setSelectedReason] = useState<string>('Vehicle breakdown / Emergency');
  const [customReason, setCustomReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState(false);

  const cancelReasons = [
    'Vehicle breakdown / Emergency',
    'Customer unreachable / Invalid address',
    'Kitchen delay / Order not ready',
    'Customer requested cancellation',
    'Other',
  ];

  const handleConfirmCancel = async () => {
    if (!onCancelOrder) return;
    setIsCancelling(true);
    try {
      const finalReason =
        selectedReason === 'Other' && customReason.trim()
          ? customReason.trim()
          : selectedReason;
      await onCancelOrder(order.id, finalReason, cancelMode === 'release');
      setIsCancelModalOpen(false);
    } finally {
      setIsCancelling(false);
    }
  };

  // Calculate elapsed time from created_at or assigned_at
  useEffect(() => {
    setMounted(true);
    const updateElapsed = () => {
      const refTime = new Date(order.assigned_at || order.created_at).getTime();
      const diffMs = Date.now() - refTime;
      const diffMins = Math.max(0, Math.floor(diffMs / 60000));

      if (diffMins < 1) {
        setElapsedText('Just now');
      } else if (diffMins < 60) {
        setElapsedText(`${diffMins}m ago`);
      } else {
        const hrs = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        setElapsedText(`${hrs}h ${mins}m ago`);
      }
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [order.created_at, order.assigned_at]);

  const handleAdvance = async (nextStatus: DeliveryStatus) => {
    setIsUpdating(true);
    try {
      await onUpdateStatus(order.id, nextStatus);
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadge = () => {
    switch (order.status) {
      case 'ASSIGNED':
        return { label: 'Assigned (At Kitchen)', className: 'assigned' };
      case 'PICKED_UP':
        return { label: 'Bag Picked Up', className: 'picked-up' };
      case 'OUT_FOR_DELIVERY':
        return { label: 'Out for Delivery', className: 'out-for-delivery' };
      case 'DELIVERED':
        return { label: 'Delivered', className: 'delivered' };
      default:
        return { label: order.status, className: 'assigned' };
    }
  };

  const badge = getStatusBadge();

  return (
    <article
      className="order-card"
      tabIndex={0}
      aria-labelledby={`card-title-${order.id}`}
      onKeyDown={(e) => {
        // Space / Enter advances order if card is focused and not inside an interactive element
        if (
          (e.key === ' ' || e.key === 'Enter') &&
          e.target === e.currentTarget &&
          order.status !== 'DELIVERED'
        ) {
          e.preventDefault();
          let next: DeliveryStatus = 'PICKED_UP';
          if (order.status === 'ASSIGNED') next = 'PICKED_UP';
          else if (order.status === 'PICKED_UP') next = 'OUT_FOR_DELIVERY';
          else if (order.status === 'OUT_FOR_DELIVERY') next = 'DELIVERED';
          handleAdvance(next);
        }
      }}
    >
      {/* Top Meta Bar: Elapsed Time & Status Badge */}
      <div className="order-card-top-bar">
        <div className="order-card-meta-left">
          <span className="order-time-elapsed" title="Time elapsed since assignment">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{mounted ? elapsedText : 'Recent'}</span>
          </span>
          {order.estimated_minutes && (
            <span style={{ color: '#64748b' }}>• Est: ~{order.estimated_minutes} min</span>
          )}
        </div>

        <span className={`order-status-pill-badge ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      <div className="order-card-content">
        {/* Customer Information Section */}
        <CustomerSection
          ticketId={order.ticket_id || `#${order.order_number}`}
          customer={order.customer}
          paymentMethod={order.payment_method}
          paymentStatus={order.payment_status}
          grandTotal={order.grand_total}
        />

        {/* Quick Phone & GPS Touch Targets */}
        <QuickActions
          phone={order.customer.phone}
          address={order.customer.address}
          customerName={order.customer.name}
        />

        {/* Order Items List */}
        <OrderItems
          items={order.items}
          isExpanded={isItemsExpanded}
          onToggleExpand={onToggleItemsExpand}
        />

        {/* Step Progression Button Bar */}
        <DeliveryStatusBar
          status={order.status}
          onAdvance={handleAdvance}
          onOpenCancel={onCancelOrder ? () => setIsCancelModalOpen(true) : undefined}
          isUpdating={isUpdating}
          paymentMethod={order.payment_method}
          grandTotal={order.grand_total}
        />
      </div>

      {/* Cancellation / Release Modal */}
      {isCancelModalOpen && (
        <div
          className="cancel-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!isCancelling) setIsCancelModalOpen(false);
          }}
        >
          <div
            className="cancel-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cancel-modal-header">
              <div className="cancel-modal-header-left">
                <div className="cancel-modal-icon-badge" aria-hidden="true">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <div>
                  <h3 className="cancel-modal-title">
                    Cancel Run #{order.order_number || order.id}
                  </h3>
                  <p className="cancel-modal-subtitle">
                    Select an action and reason to cancel from your rider terminal
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="cancel-modal-close-btn"
                disabled={isCancelling}
                onClick={() => setIsCancelModalOpen(false)}
                aria-label="Close cancellation modal"
              >
                ✕
              </button>
            </div>

            <div className="cancel-modal-body">
              {/* Option Selector: Release vs Full Cancel */}
              <div className="cancel-mode-toggle" role="tablist">
                <button
                  type="button"
                  className={`cancel-mode-tab ${cancelMode === 'release' ? 'active' : ''}`}
                  onClick={() => setCancelMode('release')}
                  role="tab"
                  aria-selected={cancelMode === 'release'}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <polyline points="23 4 23 10 17 10" />
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                  </svg>
                  <span>Release to Open Pool</span>
                </button>
                <button
                  type="button"
                  className={`cancel-mode-tab danger ${cancelMode === 'cancel' ? 'active' : ''}`}
                  onClick={() => setCancelMode('cancel')}
                  role="tab"
                  aria-selected={cancelMode === 'cancel'}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                  <span>Cancel Delivery Entirely</span>
                </button>
              </div>

              {/* Helpful Explainer */}
              <div
                style={{
                  fontSize: '0.775rem',
                  color: 'var(--text-secondary, #64748b)',
                  background: 'var(--bg-surface, #f8fafc)',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle, #e2e8f0)',
                  lineHeight: 1.45,
                }}
              >
                {cancelMode === 'release' ? (
                  <span>
                    🔄 <strong>Release to Pool:</strong> Unassigns this delivery run from your panel and returns it to the instant Claim Pool so another active rider can accept and deliver it.
                  </span>
                ) : (
                  <span>
                    ❌ <strong>Cancel Entirely:</strong> Marks the order as CANCELLED across the restaurant system. Kitchen and POS will be notified that the order cannot be delivered.
                  </span>
                )}
              </div>

              {/* Cancellation Reason Selector */}
              <div>
                <span className="cancel-reason-label">Reason for cancellation:</span>
                <div className="cancel-reasons-grid">
                  {cancelReasons.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      className={`cancel-reason-chip ${selectedReason === reason ? 'selected' : ''}`}
                      onClick={() => setSelectedReason(reason)}
                    >
                      <span className="cancel-reason-radio" aria-hidden="true" />
                      <span>{reason}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Custom Notes */}
              {selectedReason === 'Other' && (
                <div>
                  <span className="cancel-reason-label">Specify details:</span>
                  <textarea
                    className="cancel-notes-textarea"
                    placeholder="Provide details about why this delivery is being cancelled..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="cancel-modal-footer">
              <button
                type="button"
                className="cancel-modal-btn secondary"
                disabled={isCancelling}
                onClick={() => setIsCancelModalOpen(false)}
              >
                Keep Order
              </button>
              <button
                type="button"
                className="cancel-modal-btn danger"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
              >
                {isCancelling ? (
                  <span>Processing...</span>
                ) : (
                  <span>
                    {cancelMode === 'release' ? 'Confirm & Release Run' : 'Confirm Cancellation'}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

