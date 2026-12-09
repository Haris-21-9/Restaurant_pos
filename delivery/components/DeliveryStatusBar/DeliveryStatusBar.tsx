'use client';

import React from 'react';
import { DeliveryStatus, PaymentMethod } from '../../types';
import './DeliveryStatusBar.css';

interface DeliveryStatusBarProps {
  status: DeliveryStatus;
  onAdvance: (nextStatus: DeliveryStatus) => Promise<void> | void;
  onOpenCancel?: () => void;
  isUpdating?: boolean;
  paymentMethod?: PaymentMethod;
  grandTotal?: number;
}

export const DeliveryStatusBar: React.FC<DeliveryStatusBarProps> = ({
  status,
  onAdvance,
  onOpenCancel,
  isUpdating = false,
  paymentMethod = 'COD',
  grandTotal = 0,
}) => {
  const steps: { key: DeliveryStatus; label: string }[] = [
    { key: 'ASSIGNED', label: 'Assigned' },
    { key: 'PICKED_UP', label: 'Picked Up' },
    { key: 'OUT_FOR_DELIVERY', label: 'On Route' },
    { key: 'DELIVERED', label: 'Delivered' },
  ];

  const getStepIndex = (s: DeliveryStatus) => {
    switch (s) {
      case 'ASSIGNED':
        return 0;
      case 'PICKED_UP':
        return 1;
      case 'OUT_FOR_DELIVERY':
        return 2;
      case 'DELIVERED':
        return 3;
      default:
        return 0;
    }
  };

  const currentIndex = getStepIndex(status);

  const getButtonConfig = () => {
    switch (status) {
      case 'PENDING_RIDER':
      case 'ASSIGNED':
        return {
          label: 'Confirm Bag Picked Up',
          nextStatus: 'PICKED_UP' as DeliveryStatus,
          className: 'stage-assigned',
          icon: (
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
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          ),
        };
      case 'PICKED_UP':
        return {
          label: 'Start Delivery Run',
          nextStatus: 'OUT_FOR_DELIVERY' as DeliveryStatus,
          className: 'stage-picked-up',
          icon: (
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
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          ),
        };
      case 'OUT_FOR_DELIVERY':
        const isCOD = paymentMethod === 'COD' || paymentMethod === 'CASH';
        const label = isCOD
          ? `Mark as Delivered & Collect Rs. ${grandTotal.toLocaleString()}`
          : 'Mark as Delivered';
        return {
          label,
          nextStatus: 'DELIVERED' as DeliveryStatus,
          className: 'stage-out-for-delivery',
          icon: (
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
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ),
        };
      case 'DELIVERED':
        return {
          label: 'Order Delivered & Completed',
          nextStatus: null,
          className: 'stage-delivered',
          icon: (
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
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          ),
        };
      default:
        return null;
    }
  };

  const btnConfig = getButtonConfig();

  const handleAction = () => {
    if (!btnConfig?.nextStatus || isUpdating) return;
    onAdvance(btnConfig.nextStatus);
  };

  return (
    <div className="delivery-status-container" aria-label="Delivery Status Progression">
      {/* 4-Step Tracker Visual */}
      <div className="delivery-steps-track" role="progressbar" aria-valuenow={currentIndex + 1} aria-valuemin={1} aria-valuemax={4}>
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          let nodeClass = 'delivery-step-node';
          if (isDone) nodeClass += ' completed';
          if (isCurrent) nodeClass += ' current';

          return (
            <div key={step.key} className={nodeClass}>
              <div className="delivery-step-dot" />
              <span className="delivery-step-label">{step.label}</span>
            </div>
          );
        })}
      </div>

      {/* Main Single-Tap Progression Button */}
      {btnConfig && (
        <button
          type="button"
          disabled={!btnConfig.nextStatus || isUpdating}
          className={`delivery-advance-btn ${btnConfig.className}`}
          onClick={handleAction}
          aria-label={btnConfig.label}
        >
          {isUpdating ? (
            <>
              <span className="delivery-btn-spinner" aria-hidden="true" />
              <span>Updating status...</span>
            </>
          ) : (
            <>
              {btnConfig.icon}
              <span>{btnConfig.label}</span>
            </>
          )}
        </button>
      )}

      {/* Rider Self-Cancel / Release Option */}
      {status !== 'DELIVERED' && status !== 'CANCELLED' && onOpenCancel && (
        <button
          type="button"
          disabled={isUpdating}
          className="delivery-cancel-order-trigger-btn"
          onClick={onOpenCancel}
          title="Cancel order or release back to other riders"
          aria-label="Cancel this delivery order"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <span>Cancel / Release Order</span>
        </button>
      )}
    </div>
  );
};

