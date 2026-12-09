'use client';

import React from 'react';
import { OrderTicketType } from '@/lib/types';
import styles from './OrderDetailsModal.module.css';
import {
  X,
  Clock,
  User,
  MapPin,
  AlertTriangle,
  Receipt,
  Utensils,
  ShieldCheck,
} from 'lucide-react';

interface OrderDetailsModalProps {
  order: OrderTicketType | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function OrderDetailsModal({
  order,
  isOpen,
  onClose,
}: OrderDetailsModalProps) {
  if (!isOpen || !order) return null;

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.orderBadge}>
              <Receipt className="w-4 h-4 text-sky-400" />
              <span>Ticket {order.orderNumber}</span>
            </div>
            <span className={styles.locationTag}>{order.tableNumber}</span>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Supervisor Oversight Notice */}
        <div className={styles.oversightNotice}>
          <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Operational Supervisor View (Read-Only Inspection Mode)</span>
        </div>

        {/* Telemetry Row */}
        <div className={styles.telemetryGrid}>
          <div className={styles.telemetryItem}>
            <span className={styles.telLabel}>Cashier / Terminal</span>
            <div className={styles.telValGroup}>
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span className={styles.telVal}>{order.cashierName}</span>
            </div>
          </div>

          <div className={styles.telemetryItem}>
            <span className={styles.telLabel}>Order Service</span>
            <div className={styles.telValGroup}>
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span className={styles.telVal}>{order.orderType}</span>
            </div>
          </div>

          <div className={styles.telemetryItem}>
            <span className={styles.telLabel}>Elapsed Preparation</span>
            <div className={styles.telValGroup}>
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span className={styles.telVal}>{order.elapsedMinutes} Minutes</span>
            </div>
          </div>

          <div className={styles.telemetryItem}>
            <span className={styles.telLabel}>Floor Server</span>
            <div className={styles.telValGroup}>
              <span className={styles.telVal}>{order.serverName || 'Expediter Pass'}</span>
            </div>
          </div>
        </div>

        {/* Special Instructions or Allergen Note */}
        {order.specialInstructions && (
          <div className={styles.instructionBox}>
            <div className={styles.instructionHeader}>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Guest Instructions & Allergy Notice</span>
            </div>
            <p className={styles.instructionText}>{order.specialInstructions}</p>
          </div>
        )}

        {/* Items List */}
        <div className={styles.itemsSection}>
          <span className={styles.sectionTitle}>Ticket Course Items</span>
          <div className={styles.itemsList}>
            {order.items.map((item) => (
              <div key={item.id} className={styles.itemRow}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemQty}>{item.quantity}x</span>
                  <div className={styles.itemNames}>
                    <span className={styles.itemName}>{item.name}</span>
                    {item.notes && <span className={styles.itemNotes}>{item.notes}</span>}
                  </div>
                </div>

                <div className={styles.itemRight}>
                  {item.station && (
                    <span className={styles.stationChip}>{item.station}</span>
                  )}
                  <span className={styles.itemPrice}>
                    Rs. {(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>Ticket Balance Total:</span>
            <span className={styles.totalAmount}>Rs. {order.totalAmount.toFixed(2)}</span>
          </div>

          <button
            type="button"
            className={styles.dismissBtn}
            onClick={onClose}
          >
            Close Inspection
          </button>
        </div>
      </div>
    </div>
  );
}
