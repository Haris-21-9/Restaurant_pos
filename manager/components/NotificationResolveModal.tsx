'use client';

import React, { useState } from 'react';
import { NotificationItem } from '@/context/NotificationContext';
import styles from './NotificationResolveModal.module.css';
import {
  X,
  CheckCheck,
  AlertTriangle,
  Clock,
  Bike,
  KeyRound,
  Flame,
  Package,
  ShieldAlert,
  Info,
} from 'lucide-react';

interface NotificationResolveModalProps {
  notification: NotificationItem | null;
  isOpen: boolean;
  onClose: () => void;
  onResolve: (id: string) => Promise<void>;
}

export default function NotificationResolveModal({
  notification,
  isOpen,
  onClose,
  onResolve,
}: NotificationResolveModalProps) {
  const [resolving, setResolving] = useState(false);

  if (!isOpen || !notification) return null;

  const handleResolveClick = async () => {
    try {
      setResolving(true);
      await onResolve(notification.id);
      onClose();
    } finally {
      setResolving(false);
    }
  };

  const getCategoryIcon = () => {
    const cat = notification.category || '';
    const type = String(notification.type || '').toUpperCase();

    if (cat === 'SHIFT_EXCEPTION' || type.includes('SHIFT')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconShift}`}>
          <Clock className="w-5 h-5" />
        </div>
      );
    }
    if (cat === 'DELIVERY_ISSUE' || type.includes('DELIVERY') || type.includes('RIDER')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconDelivery}`}>
          <Bike className="w-5 h-5" />
        </div>
      );
    }
    if (cat === 'VOID_REQUEST' || type.includes('VOID') || type.includes('DISCOUNT')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconVoid}`}>
          <KeyRound className="w-5 h-5" />
        </div>
      );
    }
    if (cat === 'KITCHEN_DELAY' || type.includes('KITCHEN') || type.includes('DELAY')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconDelivery}`}>
          <Flame className="w-5 h-5" />
        </div>
      );
    }
    if (cat === 'INVENTORY_ALERT' || type.includes('INVENTORY') || type.includes('STOCK')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconDefault}`}>
          <Package className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className={`${styles.iconBox} ${styles.iconDefault}`}>
        <Info className="w-5 h-5" />
      </div>
    );
  };

  const formattedDate = notification.createdAt
    ? new Date(notification.createdAt).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Recently';

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            {getCategoryIcon()}
            <div className={styles.titleArea}>
              <h3 className={styles.title}>{notification.title || notification.station || 'Notification Alert'}</h3>
              <span className={styles.categoryBadge}>
                {notification.category || notification.origin_terminal || 'SYSTEM ALERT'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {notification.is_urgent && (
            <div className={styles.urgentBanner}>
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Priority Alert: Requires Manager Acknowledgment</span>
            </div>
          )}

          <div className={styles.messageBox}>
            {notification.message}
          </div>

          <div className={styles.detailsGrid}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Origin Terminal</span>
              <span className={styles.detailValue}>
                {notification.origin_terminal || notification.station || 'Central Server'}
              </span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Target Role</span>
              <span className={styles.detailValue}>
                {notification.target_role || 'MANAGER'}
              </span>
            </div>

            {notification.employee_name && (
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Employee / Staff</span>
                <span className={styles.detailValue}>{notification.employee_name}</span>
              </div>
            )}

            {notification.reference_id && (
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Reference ID</span>
                <span className={styles.detailValue} style={{ fontFamily: 'monospace' }}>
                  {notification.reference_id}
                </span>
              </div>
            )}

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Timestamp</span>
              <span className={styles.detailValue}>{formattedDate}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Status</span>
              <span
                className={styles.detailValue}
                style={{
                  color: notification.status === 'resolved' ? '#10b981' : '#f59e0b',
                  textTransform: 'capitalize',
                }}
              >
                {notification.status || (notification.isRead ? 'Resolved' : 'Pending')}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClose}
            disabled={resolving}
          >
            Cancel
          </button>

          <button
            type="button"
            className={styles.primaryResolveButton}
            onClick={handleResolveClick}
            disabled={resolving}
          >
            <CheckCheck className="w-4 h-4" />
            <span>{resolving ? 'Resolving...' : 'Acknowledge & Mark Resolved'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
