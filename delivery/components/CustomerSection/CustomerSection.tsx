'use client';

import React from 'react';
import { Customer, PaymentMethod, PaymentStatus } from '../../types';
import './CustomerSection.css';

export interface CustomerSectionProps {
  ticketId: string;
  customer: Customer;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  grandTotal: number;
}

export const CustomerSection: React.FC<CustomerSectionProps> = ({
  ticketId,
  customer,
  paymentMethod,
  paymentStatus,
  grandTotal,
}) => {
  const isCOD = paymentMethod === 'COD' || paymentMethod === 'CASH';
  const formattedTotal = `Rs. ${Math.round(grandTotal).toLocaleString('en-US')}`;

  return (
    <section className="customer-section" aria-label="Customer Information">
      {/* Header Row: Ticket ID + COD / Prepaid Pill */}
      <div className="customer-header-row">
        <span className="customer-ticket-pill" title="Order Ticket ID">
          {ticketId}
        </span>
        <div
          className={`customer-payment-badge ${isCOD ? 'cod' : 'prepaid'}`}
          title={isCOD ? 'Cash on Delivery required' : 'Paid in advance'}
        >
          {isCOD ? (
            <>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <circle cx="12" cy="12" r="2" />
                <path d="M6 12h.01M18 12h.01" />
              </svg>
              <span>COD: {formattedTotal}</span>
            </>
          ) : (
            <>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>PREPAID ({paymentStatus})</span>
            </>
          )}
        </div>
      </div>

      {/* Customer Name & Total */}
      <div className="customer-name-row">
        <h2 className="customer-name">{customer.name}</h2>
        <span className="customer-grand-total">{formattedTotal}</span>
      </div>

      {/* Street Address with Pin Icon */}
      <div className="customer-address-box">
        <svg
          className="customer-address-icon"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span className="customer-address-text">{customer.address}</span>
      </div>

      {/* Special Drop-off Instructions / Gate Code */}
      {customer.instructions && (
        <div className="customer-instructions-box" role="note">
          <svg
            className="customer-instructions-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div>
            <strong>Note: </strong>
            <span>{customer.instructions}</span>
          </div>
        </div>
      )}
    </section>
  );
};

export default CustomerSection;

