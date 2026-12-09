'use client';

import React, { useState } from 'react';
import { OrderItem } from '../../types';
import './OrderItems.css';

interface OrderItemsProps {
  items: OrderItem[];
  defaultExpanded?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export const OrderItems: React.FC<OrderItemsProps> = ({
  items,
  defaultExpanded = true,
  isExpanded: controlledExpanded,
  onToggleExpand,
}) => {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

  const handleToggle = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  const totalItemCount = items.reduce((acc, curr) => acc + curr.quantity, 0);

  const formatPrice = (amount: number) => {
    return `Rs. ${amount.toLocaleString()}`;
  };

  return (
    <div className="order-items-container" aria-label="Order items breakdown">
      <div
        className="order-items-header"
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
        aria-expanded={isExpanded}
        aria-label="Toggle items list"
      >
        <div className="order-items-title-row">
          <span>Items in Bag</span>
          <span className="order-items-count-badge">{totalItemCount}</span>
        </div>
        <span
          className="order-items-toggle-btn"
          aria-hidden="true"
        >
          <span>{isExpanded ? 'Collapse' : 'View all'}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </div>

      {isExpanded ? (
        <ul className="order-items-list" role="list">
          {items.map((item, index) => {
            const prepNote = item.notes || item.special_prep;
            return (
              <li key={`${item.id}-${index}`} className="order-item-row">
                <div className="order-item-main">
                  <span className="order-item-qty">{item.quantity}x</span>
                  <div className="order-item-details">
                    <span className="order-item-name">{item.name}</span>
                    {prepNote && (
                      <span className="order-item-notes">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                        {prepNote}
                      </span>
                    )}
                  </div>
                </div>
                <span className="order-item-price">
                  {formatPrice((item.total_price || item.unit_price) * item.quantity)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="order-items-collapsed-preview">
          {items.map((item) => `${item.quantity}x ${item.name}`).join(' • ')}
        </div>
      )}
    </div>
  );
};

