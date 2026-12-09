'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { OrderTicketType } from '@/lib/types';
import { useSettings } from '@/context/SettingsContext';
import styles from './LiveCashierOrdersTable.module.css';
import {
  Utensils,
  Clock,
  Eye,
  AlertTriangle,
  CheckCircle,
  Filter,
  User,
  ExternalLink,
} from 'lucide-react';

interface LiveCashierOrdersTableProps {
  orders: OrderTicketType[];
  onInspectOrder?: (order: OrderTicketType) => void;
}

export default function LiveCashierOrdersTable({
  orders,
  onInspectOrder,
}: LiveCashierOrdersTableProps) {
  const { settings } = useSettings();
  const posName = settings.pos_brand_name || 'POS';
  const [filterTerminal, setFilterTerminal] = useState<string>('all');
  const [filterUrgency, setFilterUrgency] = useState<string>('all');

  const filteredOrders = orders.filter((order) => {
    if (filterTerminal !== 'all' && order.cashierName !== filterTerminal) {
      return false;
    }
    if (filterUrgency !== 'all' && order.urgency !== filterUrgency) {
      return false;
    }
    return true;
  });

  const getUrgencyBadge = (order: OrderTicketType) => {
    if (order.elapsedMinutes > 20 || order.urgency === 'critical') {
      return (
        <span className={`${styles.urgencyBadge} ${styles.badgeCritical}`} title="Exceeded 20m prep threshold">
          <AlertTriangle className="w-3 h-3 animate-pulse" />
          {order.elapsedMinutes}m (Delayed)
        </span>
      );
    }
    if (order.elapsedMinutes >= 12 || order.urgency === 'warning') {
      return (
        <span className={`${styles.urgencyBadge} ${styles.badgeWarning}`}>
          <Clock className="w-3 h-3" />
          {order.elapsedMinutes}m (Prep)
        </span>
      );
    }
    return (
      <span className={`${styles.urgencyBadge} ${styles.badgeNormal}`}>
        <Clock className="w-3 h-3" />
        {order.elapsedMinutes}m (Fresh)
      </span>
    );
  };

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'ready':
        return <span className={`${styles.statusChip} ${styles.chipReady}`}>Ready for Service</span>;
      case 'delayed':
        return <span className={`${styles.statusChip} ${styles.chipDelayed}`}>Kitchen Delayed</span>;
      case 'completed':
        return <span className={`${styles.statusChip} ${styles.chipCompleted}`}>Completed</span>;
      case 'in_prep':
      default:
        return <span className={`${styles.statusChip} ${styles.chipPrep}`}>In Preparation</span>;
    }
  };

  const uniqueCashiers = Array.from(
    new Set(orders.map((o) => o.cashierName).filter(Boolean))
  );

  return (
    <div className={styles.tableCard} id="live-cashier-orders">
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleInfo}>
          <div className={styles.titleRow}>
            <Utensils className="w-4 h-4 text-sky-400" />
            <h2 className={styles.title}>Live Cashier & Floor Orders</h2>
            <span className={styles.activeOrdersCount}>
              {orders.length} Active Tickets
            </span>
          </div>
          <p className={styles.subtitle}>
            Floor monitoring oversight • Read-only supervisor inspection
          </p>
        </div>

        {/* Filter Controls */}
        <div className={styles.filterControls}>
          <div className={styles.selectWrapper}>
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              className={styles.filterSelect}
              aria-label="Filter by urgency"
            >
              <option value="all">All Urgencies</option>
              <option value="critical">Critical (&gt; 20m)</option>
              <option value="warning">Warning (12–20m)</option>
              <option value="normal">Normal (&lt; 12m)</option>
            </select>
          </div>

          <div className={styles.selectWrapper}>
            <User className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterTerminal}
              onChange={(e) => setFilterTerminal(e.target.value)}
              className={styles.filterSelect}
              aria-label="Filter by cashier"
            >
              <option value="all">All {posName} Terminals</option>
              {uniqueCashiers.map((cashier) => (
                <option key={cashier} value={cashier}>
                  {cashier}
                </option>
              ))}
            </select>
          </div>

          <Link href="/floor-orders" className={styles.viewAllOrdersBtn} title="Open Dedicated Floor Orders Management Page">
            <span>View All Floor Orders</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Table Container */}
      <div className={styles.tableResponsive}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Ticket #</th>
              <th className={styles.th}>Table / Location</th>
              <th className={styles.th}>{posName} Cashier</th>
              <th className={styles.th}>Prep Time</th>
              <th className={styles.th}>Items Summary</th>
              <th className={styles.th}>Total</th>
              <th className={styles.th}>Status</th>
              <th className={styles.thRight}>Inspect</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.emptyTd}>
                  No active floor orders recorded. Live cashier tickets will appear here in real time.
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.emptyTd}>
                  No active orders match the current filter criteria.
                </td>
              </tr>
            ) : (
              filteredOrders.map((ord) => (
                <tr
                  key={ord.id}
                  className={`${styles.tr} ${
                    ord.urgency === 'critical' ? styles.trCritical : ''
                  }`}
                >
                  <td className={styles.td}>
                    <span className={styles.orderNum}>{ord.orderNumber}</span>
                  </td>

                  <td className={styles.td}>
                    <div className={styles.tableLocation}>
                      <span className={styles.tableNum}>{ord.tableNumber}</span>
                      <span className={styles.orderTypeBadge}>{ord.orderType}</span>
                    </div>
                  </td>

                  <td className={styles.td}>
                    <span className={styles.cashierName}>{ord.cashierName}</span>
                  </td>

                  <td className={styles.td}>{getUrgencyBadge(ord)}</td>

                  <td className={styles.td}>
                    <div className={styles.itemsSummary}>
                      <span className={styles.itemsCount}>
                        {ord.items.length} items:
                      </span>
                      <span className={styles.itemsList} title={ord.items.map((i) => i.name).join(', ')}>
                        {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </span>
                    </div>
                  </td>

                  <td className={styles.td}>
                    <span className={styles.amount}>
                      Rs. {ord.totalAmount.toFixed(2)}
                    </span>
                  </td>

                  <td className={styles.td}>{getStatusChip(ord.status)}</td>

                  <td className={styles.tdRight}>
                    <button
                      type="button"
                      className={styles.inspectBtn}
                      onClick={() => onInspectOrder && onInspectOrder(ord)}
                      title={`Inspect ticket ${ord.orderNumber} (Read-Only)`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
