'use client';

import React, { useState, useMemo } from 'react';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import { useNotifications, NotificationItem } from '@/context/NotificationContext';
import NotificationFilterTabs, { FilterCategory } from '@/components/NotificationFilterTabs';
import NotificationCard from '@/components/NotificationCard';
import NotificationResolveModal from '@/components/NotificationResolveModal';
import { NotificationCategory } from '@/lib/types';
import styles from './page.module.css';
import {
  Bell,
  Search,
  CheckCheck,
  RefreshCw,
  CheckCircle2,
  X,
  AlertTriangle,
} from 'lucide-react';

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    urgentCount,
    isLoading,
    dismissNotification,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications();

  const [activeCategory, setActiveCategory] = useState<FilterCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unresolved' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Manual refresh trigger
  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await refreshNotifications();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Compute category counts for tab badges
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: notifications.length,
      SHIFT_EXCEPTION: 0,
      DELIVERY_ISSUE: 0,
      VOID_REQUEST: 0,
      KITCHEN_DELAY: 0,
      INVENTORY_ALERT: 0,
    };

    notifications.forEach((item) => {
      const cat = item.category;
      if (cat && counts[cat] !== undefined) {
        counts[cat] += 1;
      } else {
        const typeStr = String(item.type || '').toUpperCase();
        if (typeStr.includes('SHIFT')) counts.SHIFT_EXCEPTION += 1;
        else if (typeStr.includes('DELIVERY') || typeStr.includes('RIDER')) counts.DELIVERY_ISSUE += 1;
        else if (typeStr.includes('VOID') || typeStr.includes('DISCOUNT')) counts.VOID_REQUEST += 1;
        else if (typeStr.includes('KITCHEN') || typeStr.includes('DELAY')) counts.KITCHEN_DELAY += 1;
        else if (typeStr.includes('INVENTORY') || typeStr.includes('STOCK')) counts.INVENTORY_ALERT += 1;
      }
    });

    return counts;
  }, [notifications]);

  // Filtered notifications list
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      // 1. Category Filter
      if (activeCategory !== 'ALL') {
        const itemCat = item.category;
        if (itemCat) {
          if (itemCat !== activeCategory) return false;
        } else {
          const typeStr = String(item.type || '').toUpperCase();
          if (activeCategory === 'SHIFT_EXCEPTION' && !typeStr.includes('SHIFT')) return false;
          if (activeCategory === 'DELIVERY_ISSUE' && (!typeStr.includes('DELIVERY') && !typeStr.includes('RIDER'))) return false;
          if (activeCategory === 'VOID_REQUEST' && (!typeStr.includes('VOID') && !typeStr.includes('DISCOUNT'))) return false;
          if (activeCategory === 'KITCHEN_DELAY' && (!typeStr.includes('KITCHEN') && !typeStr.includes('DELAY'))) return false;
          if (activeCategory === 'INVENTORY_ALERT' && (!typeStr.includes('INVENTORY') && !typeStr.includes('STOCK'))) return false;
        }
      }

      // 2. Status Filter
      const isResolved = item.status === 'resolved' || item.isRead;
      if (statusFilter === 'unresolved' && isResolved) return false;
      if (statusFilter === 'resolved' && !isResolved) return false;

      // 3. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = (item.title || item.station || '').toLowerCase().includes(q);
        const matchesMsg = (item.message || '').toLowerCase().includes(q);
        const matchesEmp = (item.employee_name || '').toLowerCase().includes(q);
        const matchesRef = (item.reference_id || '').toLowerCase().includes(q);
        const matchesOrigin = (item.origin_terminal || '').toLowerCase().includes(q);
        return matchesTitle || matchesMsg || matchesEmp || matchesRef || matchesOrigin;
      }

      return true;
    });
  }, [notifications, activeCategory, statusFilter, searchQuery]);

  const handleInspect = (item: NotificationItem) => {
    setSelectedNotification(item);
    setIsResolveModalOpen(true);
  };

  const handleResolve = async (id: string) => {
    await dismissNotification(id);
  };

  return (
    <ManagerLayoutShell activeNavTab="notifications">
      <div className={styles.container}>
        {/* Page Top Header */}
        <section className={styles.pageHeader} aria-label="Notifications Overview">
          <div className={styles.headerLeft}>
            <div className={styles.headerIconBox}>
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className={styles.title}>Manager Operational Alerts</h1>
              <p className={styles.subtitle}>
                Real-time stream of shift exceptions, COD cash hold alerts, voids, and kitchen delays
              </p>
            </div>
          </div>

          <div className={styles.headerRight}>
            <div className={styles.liveBadge} title="Connected to Supabase Realtime Channel">
              <span className={styles.liveDot} />
              <span>Live Realtime Active</span>
            </div>

            <button
              type="button"
              className={styles.refreshBtn}
              onClick={handleRefresh}
              disabled={isRefreshing}
              title="Refresh notifications"
              aria-label="Refresh notifications"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                className={styles.markAllBtn}
                onClick={markAllAsRead}
                title="Mark all notifications as resolved"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Mark All Resolved ({unreadCount})</span>
              </button>
            )}
          </div>
        </section>

        {/* Operational Statistics Cards Banner */}
        <div className={styles.statsBanner}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Total Alerts</span>
            <span className={styles.statValue}>{notifications.length}</span>
            <span className={styles.statSub}>In database</span>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Pending Action</span>
            <span className={styles.statValue} style={{ color: unreadCount > 0 ? '#f59e0b' : '#10b981' }}>
              {unreadCount}
            </span>
            <span className={styles.statSub}>Unresolved alerts</span>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Urgent Priority</span>
            <span className={styles.statValue} style={{ color: urgentCount > 0 ? '#ef4444' : '#10b981' }}>
              {urgentCount}
            </span>
            <span className={styles.statSub}>Requires manager</span>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Resolution Rate</span>
            <span className={styles.statValue} style={{ color: '#10b981' }}>
              {notifications.length > 0
                ? `${Math.round(((notifications.length - unreadCount) / notifications.length) * 100)}%`
                : '100%'}
            </span>
            <span className={styles.statSub}>Resolved status</span>
          </div>
        </div>

        {/* Controls Bar: Category Pills + Search + Status Filter */}
        <div className={styles.controlsBar}>
          <NotificationFilterTabs
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            counts={categoryCounts}
          />

          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search alerts, staff, reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
                aria-label="Filter notifications"
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearch}
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className={styles.statusToggle}>
              <button
                type="button"
                className={`${styles.statusBtn} ${statusFilter === 'all' ? styles.statusBtnActive : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className={`${styles.statusBtn} ${statusFilter === 'unresolved' ? styles.statusBtnActive : ''}`}
                onClick={() => setStatusFilter('unresolved')}
              >
                Pending
              </button>
              <button
                type="button"
                className={`${styles.statusBtn} ${statusFilter === 'resolved' ? styles.statusBtnActive : ''}`}
                onClick={() => setStatusFilter('resolved')}
              >
                Resolved
              </button>
            </div>
          </div>
        </div>

        {/* Alerts List Container */}
        <div className={styles.listContainer}>
          {filteredNotifications.length === 0 ? (
            <div className={styles.emptyCard}>
              <CheckCircle2 className="w-12 h-12 text-emerald-500 opacity-90" />
              <h3 className={styles.emptyTitle}>
                {searchQuery || activeCategory !== 'ALL' || statusFilter !== 'all'
                  ? 'No Matching Notifications Found'
                  : 'Zero Pending Alerts'}
              </h3>
              <p className={styles.emptyText}>
                {searchQuery || activeCategory !== 'ALL' || statusFilter !== 'all'
                  ? 'Try clearing the search query or changing your category filter.'
                  : 'All operational shift events and notifications are resolved.'}
              </p>
            </div>
          ) : (
            <div className={styles.cardList}>
              {filteredNotifications.map((notif) => (
                <NotificationCard
                  key={notif.id}
                  notification={notif}
                  onInspect={handleInspect}
                  onResolve={handleResolve}
                />
              ))}
            </div>
          )}
        </div>

        {/* Inspection & Resolution Modal */}
        <NotificationResolveModal
          notification={selectedNotification}
          isOpen={isResolveModalOpen}
          onClose={() => {
            setIsResolveModalOpen(false);
            setSelectedNotification(null);
          }}
          onResolve={handleResolve}
        />
      </div>
    </ManagerLayoutShell>
  );
}
