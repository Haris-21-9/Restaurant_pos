'use client';

import React from 'react';
import { NotificationItem } from '@/context/NotificationContext';
import styles from './NotificationCard.module.css';
import {
  Clock,
  Bike,
  KeyRound,
  Flame,
  Package,
  Info,
  CheckCheck,
  Eye,
  AlertTriangle,
  User,
  Hash,
} from 'lucide-react';

interface NotificationCardProps {
  notification: NotificationItem;
  onInspect: (item: NotificationItem) => void;
  onResolve: (id: string) => Promise<void>;
}

export default function NotificationCard({
  notification,
  onInspect,
  onResolve,
}: NotificationCardProps) {
  const isResolved = notification.status === 'resolved' || notification.isRead;
  const isUrgent = Boolean(notification.is_urgent);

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
        <div className={`${styles.iconBox} ${styles.iconKitchen}`}>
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

  const formatTimeAgo = (dateVal?: string | Date) => {
    if (!dateVal) return 'Just now';
    const date = new Date(dateVal);
    const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      className={`${styles.card} ${!isResolved ? styles.cardUnread : ''} ${isUrgent && !isResolved ? styles.cardUrgent : ''}`}
      role="article"
    >
      <div className={styles.leftGroup}>
        {getCategoryIcon()}
        <div className={styles.content}>
          <div className={styles.headerRow}>
            <h4 className={styles.title}>
              {notification.title || notification.station || 'Notification'}
            </h4>
            <span className={styles.originTag}>
              {notification.origin_terminal || notification.station || 'SYSTEM'}
            </span>
            {notification.category && (
              <span className={styles.categoryTag}>{notification.category.replace('_', ' ')}</span>
            )}
            {isUrgent && !isResolved && (
              <span className={styles.urgentTag}>
                <AlertTriangle className="w-3 h-3" />
                URGENT
              </span>
            )}
          </div>

          <p className={styles.message}>{notification.message}</p>

          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Clock className="w-3.5 h-3.5" />
              {formatTimeAgo(notification.createdAt)}
            </span>

            {notification.employee_name && (
              <span className={styles.metaItem}>
                <User className="w-3.5 h-3.5" />
                {notification.employee_name}
              </span>
            )}

            {notification.reference_id && (
              <span className={styles.metaItem}>
                <Hash className="w-3.5 h-3.5" />
                Ref: {notification.reference_id}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.rightActions}>
        <button
          type="button"
          className={styles.inspectBtn}
          onClick={() => onInspect(notification)}
          title="Inspect details"
        >
          <Eye className="w-3.5 h-3.5 inline mr-1" />
          Details
        </button>

        {!isResolved ? (
          <button
            type="button"
            className={styles.resolveBtn}
            onClick={() => onResolve(notification.id)}
            title="Mark as resolved"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Resolve
          </button>
        ) : (
          <span className={styles.resolvedBadge}>
            <CheckCheck className="w-3.5 h-3.5" />
            Resolved
          </span>
        )}
      </div>
    </div>
  );
}
