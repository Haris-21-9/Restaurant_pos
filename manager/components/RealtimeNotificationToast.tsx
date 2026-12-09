'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications, NotificationItem } from '@/context/NotificationContext';
import styles from './RealtimeNotificationToast.module.css';
import { AlertTriangle, X, CheckCheck, ExternalLink } from 'lucide-react';

export default function RealtimeNotificationToast() {
  const router = useRouter();
  const { notifications, dismissNotification } = useNotifications();
  const [activeAlerts, setActiveAlerts] = useState<NotificationItem[]>([]);

  // Watch for incoming urgent alerts
  useEffect(() => {
    const unreadUrgent = notifications.filter(
      (n) => n.is_urgent && !n.isRead && n.status !== 'resolved'
    );
    // Show top 2 most recent urgent alerts
    setActiveAlerts(unreadUrgent.slice(0, 2));
  }, [notifications]);

  const handleDismiss = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
    await dismissNotification(id);
  };

  const handleView = (id: string) => {
    router.push('/notifications');
  };

  if (activeAlerts.length === 0) return null;

  return (
    <div className={styles.toastContainer} aria-live="polite">
      {activeAlerts.map((alert) => (
        <div key={alert.id} className={styles.toast} role="alert">
          <div className={styles.toastContent}>
            <div className={styles.toastHeader}>
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <span className={styles.toastTitle}>{alert.title || 'Urgent Manager Alert'}</span>
              <span className={styles.toastBadge}>Urgent</span>
            </div>
            <p className={styles.toastMessage}>{alert.message}</p>
            <div className={styles.toastActions}>
              <button
                type="button"
                className={styles.toastActionBtn}
                onClick={() => handleView(alert.id)}
              >
                <ExternalLink className="w-3 h-3 inline mr-1" />
                View Alert
              </button>
              <button
                type="button"
                className={styles.toastActionBtn}
                onClick={(e) => handleDismiss(alert.id, e)}
              >
                <CheckCheck className="w-3 h-3 inline mr-1" />
                Acknowledge
              </button>
            </div>
          </div>
          <button
            type="button"
            className={styles.toastDismissBtn}
            onClick={(e) => handleDismiss(alert.id, e)}
            aria-label="Dismiss toast"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
