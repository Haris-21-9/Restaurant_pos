'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { EcommerceOrder } from './types';
import styles from './RecentOrdersTable.module.css';
import {
  ExternalLink,
  CheckCircle2,
  Clock,
  Truck,
  XCircle
} from 'lucide-react';

interface RecentOrdersTableProps {
  orders: EcommerceOrder[];
}

export default function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
  const [activeStatusTab, setActiveStatusTab] = useState<string>('all');

  const filteredOrders = useMemo(() => {
    if (activeStatusTab === 'all') return orders;
    return orders.filter((o) => o.status === activeStatusTab);
  }, [orders, activeStatusTab]);

  const getStatusChip = (status: EcommerceOrder['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className={`${styles.statusChip} ${styles.statusCompleted}`}>
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case 'processing':
        return (
          <span className={`${styles.statusChip} ${styles.statusProcessing}`}>
            <Clock className="w-3 h-3" />
            Processing
          </span>
        );
      case 'shipped':
        return (
          <span className={`${styles.statusChip} ${styles.statusShipped}`}>
            <Truck className="w-3 h-3" />
            Shipped
          </span>
        );
      case 'cancelled':
        return (
          <span className={`${styles.statusChip} ${styles.statusCancelled}`}>
            <XCircle className="w-3 h-3" />
            Cancelled
          </span>
        );
    }
  };

  return (
    <div className={styles.card} id="shoplytic-recent-orders">
      <div className={styles.header}>
        <div className={styles.titleBox}>
          <h2 className={styles.title}>Recent Store Orders</h2>
          <span className={styles.subtitle}>Real-time multichannel checkout logs</span>
        </div>

        <div className={styles.tabsGroup} role="group" aria-label="Filter by order status">
          {['all', 'completed', 'processing', 'shipped', 'cancelled'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`${styles.tabBtn} ${activeStatusTab === tab ? styles.tabActive : ''}`}
              onClick={() => setActiveStatusTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Order ID</th>
              <th className={styles.th}>Customer</th>
              <th className={styles.th}>Product Item</th>
              <th className={styles.th}>Date & Time</th>
              <th className={styles.th}>Total</th>
              <th className={styles.th}>Payment</th>
              <th className={styles.th}>Status</th>
              <th className={styles.th}>View</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((ord) => (
              <tr key={ord.id} className={styles.tr}>
                <td className={styles.td}>
                  <span className={styles.orderNum}>{ord.orderNumber}</span>
                </td>
                <td className={styles.td}>
                  <div className={styles.customerGroup}>
                    <Image
                      src={ord.customerAvatar}
                      alt={ord.customerName}
                      width={30}
                      height={30}
                      unoptimized
                      className={styles.customerAvatar}
                      style={{ width: '30px', height: '30px', objectFit: 'cover' }}
                    />
                    <div className={styles.customerInfo}>
                      <span className={styles.customerName}>{ord.customerName}</span>
                      <span className={styles.customerEmail}>{ord.customerEmail}</span>
                    </div>
                  </div>
                </td>
                <td className={styles.td}>
                  <div className={styles.productGroup}>
                    <Image
                      src={ord.productImage}
                      alt={ord.productName}
                      width={28}
                      height={28}
                      unoptimized
                      className={styles.productThumb}
                      style={{ width: '28px', height: '28px', objectFit: 'cover' }}
                    />
                    <span className={styles.productName} title={ord.productName}>
                      {ord.productName}
                    </span>
                  </div>
                </td>
                <td className={styles.td}>{ord.date}</td>
                <td className={styles.td}>
                  <span className={styles.amount}>{ord.amount}</span>
                </td>
                <td className={styles.td}>{ord.paymentMethod}</td>
                <td className={styles.td}>{getStatusChip(ord.status)}</td>
                <td className={styles.td}>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => alert(`Order details for ${ord.orderNumber}`)}
                    title="View order"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
