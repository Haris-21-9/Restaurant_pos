'use client';

import React from 'react';
import { OrderTicketType } from '@/lib/types';
import styles from './OrderTicket.module.css';
import {
  Clock,
  CheckCircle2,
  AlertOctagon,
  User,
  Info,
  Flame,
  Check
} from 'lucide-react';

interface OrderTicketProps {
  order: OrderTicketType;
  onMarkReady: (orderId: string) => void;
  onEmergencyOverride: (order: OrderTicketType) => void;
  onToggleItemComplete?: (orderId: string, itemId: string) => void;
}

export default function OrderTicket({
  order,
  onMarkReady,
  onEmergencyOverride,
  onToggleItemComplete,
}: OrderTicketProps) {
  // Determine urgency styling class
  const getUrgencyClass = () => {
    if (order.status === 'ready') return styles.ticketReady;
    if (order.status === 'overridden') return styles.ticketOverridden;
    if (order.elapsedMinutes >= 20 || order.urgency === 'critical') {
      return styles.ticketCritical;
    }
    if (order.elapsedMinutes >= 12 || order.urgency === 'warning') {
      return styles.ticketWarning;
    }
    return styles.ticketNormal;
  };

  const getTimerClass = () => {
    if (order.status === 'ready') return styles.timerNormal;
    if (order.elapsedMinutes >= 20) return styles.timerCritical;
    if (order.elapsedMinutes >= 12) return styles.timerWarning;
    return styles.timerNormal;
  };

  const isVip = order.orderType === 'VIP Booth';
  const isBar = order.orderType === 'Bar';
  const isOverdue = order.elapsedMinutes >= 20;

  return (
    <article
      className={`${styles.ticketCard} ${getUrgencyClass()}`}
      id={`order-ticket-${order.id}`}
      data-order-id={order.id}
      data-urgency={order.urgency}
    >
      {/* Header with Order #, Table, and Elapsed Time */}
      <div className={styles.ticketHeader}>
        <div className={styles.orderNumberGroup}>
          <span className={styles.orderNumber}>{order.orderNumber}</span>
          <span
            className={`${styles.tableBadge} ${
              isVip ? styles.tableBadgeVip : isBar ? styles.tableBadgeBar : ''
            }`}
          >
            {order.tableNumber}
          </span>
        </div>

        <div className={`${styles.timerBadge} ${getTimerClass()}`}>
          <Clock className="w-3.5 h-3.5" />
          <span>{order.elapsedMinutes}m ago</span>
          {isOverdue && <span className="text-[10px] uppercase font-bold text-red-400">DELAY</span>}
        </div>
      </div>

      {/* Cashier & Server Sub-meta row */}
      <div className={styles.subMetaRow}>
        <div className={styles.cashierTag}>
          <User className="w-3 h-3 text-slate-400" />
          <span>Cashier: <strong className="text-slate-200">{order.cashierName}</strong></span>
        </div>

        <span
          className={`${styles.statusPill} ${
            order.status === 'ready'
              ? styles.statusReady
              : order.status === 'overridden'
              ? styles.statusOverridden
              : order.status === 'delayed' || isOverdue
              ? styles.statusDelayed
              : styles.statusInPrep
          }`}
        >
          {order.status === 'in_prep' ? 'In Prep' : order.status}
        </span>
      </div>

      {/* Special Notice Banner if allergen or VIP instructions exist */}
      {order.specialInstructions && (
        <div className={styles.specialNotice}>
          <Info className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
          <span>{order.specialInstructions}</span>
        </div>
      )}

      {/* Override tag if already overridden */}
      {order.isOverridden && (
        <div className={styles.overrideNotice}>
          <AlertOctagon className="w-3.5 h-3.5 text-purple-400" />
          <span>Manager Override: {order.overrideReason || 'Prioritized'}</span>
        </div>
      )}

      {/* Items List */}
      <div className={styles.itemsList}>
        {order.items.map((item) => (
          <div
            key={item.id}
            className={styles.itemRow}
            onClick={() => onToggleItemComplete && onToggleItemComplete(order.id, item.id)}
            role="button"
            tabIndex={0}
            title="Click to toggle item completion"
          >
            <div className={styles.itemLeft}>
              <span
                className={`${styles.quantityBadge} ${
                  item.isCompleted ? 'bg-emerald-500/20 text-emerald-300' : ''
                }`}
              >
                {item.quantity}x
              </span>
              <div className={styles.itemDetails}>
                <span
                  className={`${styles.itemName} ${
                    item.isCompleted ? 'line-through text-slate-400' : ''
                  }`}
                >
                  {item.name}
                </span>
                {item.notes && <span className={styles.itemNotes}>{item.notes}</span>}
              </div>
            </div>

            {item.station && (
              <span className={styles.stationTag}>{item.station}</span>
            )}
          </div>
        ))}
      </div>

      {/* Action Buttons: Mark Ready & Emergency Override */}
      <footer className={styles.ticketActions}>
        <button
          type="button"
          onClick={() => onMarkReady(order.id)}
          className={`${styles.readyButton} ${
            order.status === 'ready' ? styles.readyCompleted : ''
          }`}
          id={`btn-ready-${order.id}`}
        >
          {order.status === 'ready' ? (
            <>
              <Check className="w-4 h-4" />
              <span>Ready for Runner</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Mark Ready</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onEmergencyOverride(order)}
          className={styles.overrideButton}
          id={`btn-override-${order.id}`}
          title="Manager Emergency Action for order exception"
        >
          <AlertOctagon className="w-3.5 h-3.5" />
          <span>Override</span>
        </button>
      </footer>
    </article>
  );
}
