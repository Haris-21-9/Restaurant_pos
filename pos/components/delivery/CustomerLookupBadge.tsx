'use client';

import React from 'react';
import './CustomerLookupBadge.css';
import { Sparkles, Check, History } from 'lucide-react';
import { CustomerLookupRecord } from '@/types/delivery';

interface CustomerLookupBadgeProps {
  lookupData: CustomerLookupRecord;
  onApply: (customer: NonNullable<CustomerLookupRecord['customer']>) => void;
}

export default function CustomerLookupBadge({
  lookupData,
  onApply,
}: CustomerLookupBadgeProps) {
  if (!lookupData.found || !lookupData.customer) return null;

  const { customer } = lookupData;
  const orderCount = customer.total_orders || 1;

  return (
    <div className="customer-lookup-badge-container">
      <div className="customer-lookup-info">
        <Sparkles className="customer-lookup-icon" />
        <div className="customer-lookup-text">
          <span className="customer-lookup-title">
            Returning Customer Found: {customer.name}
          </span>
          <span className="customer-lookup-subtitle">
            {orderCount} previous {orderCount === 1 ? 'order' : 'orders'}
            {customer.last_order_date ? ` • Last: ${customer.last_order_date}` : ''}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onApply(customer)}
        className="customer-lookup-autofill-btn"
      >
        <Check className="w-3.5 h-3.5" />
        <span>Auto-Fill</span>
      </button>
    </div>
  );
}

