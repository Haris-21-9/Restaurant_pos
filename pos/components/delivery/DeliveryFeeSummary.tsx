'use client';

import React from 'react';
import './DeliveryFeeSummary.css';
import { ChefHat, CreditCard, Bike, Layers, ShieldCheck } from 'lucide-react';
import { formatRs } from '@/lib/formatters';
import { DeliveryPaymentMethod } from '@/types/delivery';

interface DeliveryFeeSummaryProps {
  subtotal: number;
  deliveryFee: number;
  onDeliveryFeeChange: (fee: number) => void;
  paymentMethod: DeliveryPaymentMethod;
  selectedRiderName: string | null;
  itemsCount: number;
}

export default function DeliveryFeeSummary({
  subtotal,
  deliveryFee,
  onDeliveryFeeChange,
  paymentMethod,
  selectedRiderName,
  itemsCount,
}: DeliveryFeeSummaryProps) {
  const isPrepaid = paymentMethod === 'PREPAID';
  const totalAmount = subtotal + deliveryFee;

  return (
    <div className="delivery-summary-card">
      {/* Subtotal */}
      <div className="delivery-summary-row">
        <span>Subtotal ({itemsCount} items)</span>
        <span className="delivery-summary-val">{formatRs(subtotal)}</span>
      </div>

      {/* Delivery Fee */}
      <div className="delivery-summary-row">
        <span>Delivery Dispatch Fee</span>
        <div className="delivery-fee-input-wrap">
          <input
            type="number"
            min="0"
            step="10"
            value={deliveryFee}
            onChange={(e) => onDeliveryFeeChange(Math.max(0, Number(e.target.value) || 0))}
            className="delivery-fee-input"
          />
          <button
            type="button"
            onClick={() => onDeliveryFeeChange(deliveryFee === 0 ? 150 : 0)}
            className={`delivery-fee-free-toggle ${deliveryFee === 0 ? 'is-free' : ''}`}
          >
            {deliveryFee === 0 ? 'Free Delivery' : 'Waive Fee'}
          </button>
        </div>
      </div>

      <div className="delivery-summary-divider" />

      {/* DreamsPOS Signature Total Payable Banner */}
      <div className="delivery-summary-total-banner">
        <div>
          <p className="delivery-summary-total-label">Total Payable</p>
          <p className="delivery-summary-total-sub">
            {paymentMethod === 'COD'
              ? 'Cash to collect at doorstep'
              : paymentMethod === 'PREPAID'
              ? 'Settled online / terminal'
              : 'Swipe card with mobile POS'}
          </p>
        </div>
        <span className="delivery-summary-total-amount">
          {formatRs(totalAmount)}
        </span>
      </div>

      {/* Pipeline Status Preview */}
      <div className="delivery-pipeline-badges">
        <span className="pipeline-tag kitchen-queued">
          <ChefHat className="w-3.5 h-3.5" />
          <span>Kitchen: QUEUED</span>
        </span>

        <span
          className={`pipeline-tag ${
            isPrepaid ? 'payment-paid' : 'payment-pending'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Payment: {isPrepaid ? 'PAID' : 'PENDING'}</span>
        </span>

        <span className="pipeline-tag" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8' }}>
          {selectedRiderName ? (
            <>
              <Bike className="w-3.5 h-3.5" />
              <span>Assigned: {selectedRiderName}</span>
            </>
          ) : (
            <>
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <span className="text-purple-700 dark:text-purple-400">Delivery: PENDING_RIDER (Pool)</span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

