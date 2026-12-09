import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  RefreshCw, 
  Loader2,
  Sparkles
} from 'lucide-react';
import { 
  AdminNotificationRecord, 
  NotificationFilterState 
} from './types';
import { 
  fetchLiveAdminNotifications, 
  markNotificationAsRead, 
  markNotificationAsUnread, 
  resolveNotificationRecord, 
  markAllAdminNotificationsAsRead, 
  deleteNotificationRecord, 
  clearAllAdminNotifications,
  broadcastNotificationSync
} from '../../src/lib/notificationsService';
import { supabase } from '../../src/lib/supabase';
import { NotificationKPIs } from './components/KPIStats/NotificationKPIs';
import { NotificationFilterBar } from './components/FilterBar/NotificationFilterBar';
import { NotificationCard } from './components/NotificationCard/NotificationCard';
import { NotificationEmptyState } from './components/EmptyState/NotificationEmptyState';
import { NotificationTelemetryModal } from './components/TelemetryModal/NotificationTelemetryModal';
import { ClearConfirmationModal } from './components/ClearConfirmationModal/ClearConfirmationModal';
import './page.css';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Modals state
  const [telemetryItem, setTelemetryItem] = useState<AdminNotificationRecord | null>(null);
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  // Filters state
  const [filters, setFilters] = useState<NotificationFilterState>({
    activeTab: 'all',
    searchQuery: '',
    originTerminal: 'ALL',
    category: 'ALL',
  });

  // Fetch live notifications from Supabase
  const loadNotifications = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const data = await fetchLiveAdminNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('Failed to load notifications from Supabase:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Mount effect & Supabase Realtime subscription
  useEffect(() => {
    loadNotifications();

    // Supabase Postgres Realtime subscription
    const channel = supabase
      .channel('admin-notifications-realtime-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          loadNotifications(true);
        }
      )
      .subscribe();

    // Cross-tab / cross-component custom sync event
    const handleSync = () => {
      loadNotifications(true);
    };
    window.addEventListener('app:notifications-updated', handleSync);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('app:notifications-updated', handleSync);
    };
  }, [loadNotifications]);

  // Compute KPI metrics dynamically
  const kpis = useMemo(() => {
    const total = notifications.length;
    const unread = notifications.filter(n => !n.is_read || n.status === 'unread').length;
    const urgent = notifications.filter(n => n.is_urgent && n.status !== 'resolved').length;
    const resolved = notifications.filter(n => n.status === 'resolved').length;
    return { total, unread, urgent, resolved };
  }, [notifications]);

  // Filtered notifications calculation
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      // 1. Tab filter
      if (filters.activeTab === 'unread') {
        if (item.is_read && item.status !== 'unread') return false;
      } else if (filters.activeTab === 'urgent') {
        if (!item.is_urgent) return false;
      } else if (filters.activeTab === 'resolved') {
        if (item.status !== 'resolved') return false;
      }

      // 2. Terminal filter
      if (filters.originTerminal !== 'ALL' && item.origin_terminal !== filters.originTerminal) {
        return false;
      }

      // 3. Category filter
      if (filters.category !== 'ALL' && item.category !== filters.category) {
        return false;
      }

      // 4. Search query
      if (filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        const inTitle = item.title.toLowerCase().includes(query);
        const inMsg = item.message.toLowerCase().includes(query);
        const inRef = item.reference_id?.toLowerCase().includes(query);
        const inEmp = item.employee_name?.toLowerCase().includes(query);
        if (!inTitle && !inMsg && !inRef && !inEmp) return false;
      }

      return true;
    });
  }, [notifications, filters]);

  // Handlers
  const handleMarkAsRead = async (id: string) => {
    const ok = await markNotificationAsRead(id);
    if (ok) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true, status: n.status === 'unread' ? 'read' : n.status } : n));
      broadcastNotificationSync();
    }
  };

  const handleMarkAsUnread = async (id: string) => {
    const ok = await markNotificationAsUnread(id);
    if (ok) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: false, status: 'unread' } : n));
      broadcastNotificationSync();
    }
  };

  const handleResolve = async (id: string) => {
    const ok = await resolveNotificationRecord(id);
    if (ok) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true, status: 'resolved', resolved_at: new Date().toISOString() } : n));
      broadcastNotificationSync();
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await deleteNotificationRecord(id);
    if (ok) {
      setNotifications(prev => prev.filter(n => n.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      broadcastNotificationSync();
    }
  };

  const handleMarkAllAsRead = async () => {
    const ok = await markAllAdminNotificationsAsRead();
    if (ok) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true, status: n.status === 'unread' ? 'read' : n.status })));
      broadcastNotificationSync();
    }
  };

  const handleConfirmClearAll = async () => {
    setIsClearing(true);
    try {
      const ok = await clearAllAdminNotifications();
      if (ok) {
        setNotifications([]);
        setSelectedIds(new Set());
        broadcastNotificationSync();
      }
    } finally {
      setIsClearing(false);
      setIsClearModalOpen(false);
    }
  };

  // Selection handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = (select: boolean) => {
    if (select) {
      setSelectedIds(new Set(filteredNotifications.map(n => n.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleBulkMarkRead = async () => {
    for (const id of Array.from(selectedIds)) {
      await markNotificationAsRead(id);
    }
    setNotifications(prev => prev.map(n => selectedIds.has(n.id) ? { ...n, is_read: true, status: n.status === 'unread' ? 'read' : n.status } : n));
    setSelectedIds(new Set());
    broadcastNotificationSync();
  };

  const handleBulkDelete = async () => {
    for (const id of Array.from(selectedIds)) {
      await deleteNotificationRecord(id);
    }
    setNotifications(prev => prev.filter(n => !selectedIds.has(n.id)));
    setSelectedIds(new Set());
    broadcastNotificationSync();
  };

  const handleInspectTelemetry = (item: AdminNotificationRecord) => {
    setTelemetryItem(item);
    setIsTelemetryOpen(true);
  };

  return (
    <div className="notifications-page-container">
      {/* Top Header */}
      <div className="notifications-page-header">
        <div className="notifications-header-left">
          <div className="notifications-header-icon-wrap">
            <Bell className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="notifications-page-title">Real-Time Terminal & System Notifications</h1>
            <p className="notifications-page-subtitle">
              Live automated operations feed streaming directly from POS, Kitchen, Delivery, and Attendances.
            </p>
          </div>
        </div>

        <div className="notifications-header-actions">
          {/* Refresh button */}
          <button
            type="button"
            className="notifications-action-btn btn-outline"
            onClick={() => loadNotifications()}
            disabled={refreshing}
            title="Refresh Live Notifications"
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {/* Mark All as Read button */}
          {kpis.unread > 0 && (
            <button
              type="button"
              className="notifications-action-btn btn-outline"
              onClick={handleMarkAllAsRead}
              title="Mark all active notifications as read"
            >
              <CheckCheck className="w-4 h-4 mr-1.5 text-blue-500" />
              Mark all as read
            </button>
          )}

          {/* Clear All button */}
          {notifications.length > 0 && (
            <button
              type="button"
              className="notifications-action-btn btn-danger-outline"
              onClick={() => setIsClearModalOpen(true)}
              title="Clear all alerts"
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Cards */}
      <NotificationKPIs
        notifications={notifications}
        total={kpis.total}
        unread={kpis.unread}
        urgent={kpis.urgent}
        resolved={kpis.resolved}
        activeTab={filters.activeTab}
        onSelectTab={(tab) => setFilters(prev => ({ ...prev, activeTab: tab }))}
      />

      {/* Search & Filter Bar */}
      <NotificationFilterBar
        filters={filters}
        filterState={filters}
        onFilterChange={setFilters}
        totalCount={notifications.length}
        filteredCount={filteredNotifications.length}
        selectedCount={selectedIds.size}
        onSelectAll={handleSelectAll}
        onBulkMarkRead={handleBulkMarkRead}
        onBulkDelete={handleBulkDelete}
      />

      {/* Main List Area */}
      <div className="notifications-list-wrapper">
        {loading ? (
          <div className="notifications-loading-state">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
            <p className="text-sm font-medium text-slate-500">Loading notifications from database...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <NotificationEmptyState
            title={
              notifications.length === 0
                ? "All clear! No active system or terminal alerts."
                : "No matching notifications found."
            }
            description={
              notifications.length === 0
                ? "Your system is operating seamlessly with zero active warnings or shift exceptions."
                : "Try adjusting your search criteria or resetting filters to see more results."
            }
            onReset={
              notifications.length > 0
                ? () => setFilters({ activeTab: 'all', searchQuery: '', originTerminal: 'ALL', category: 'ALL' })
                : undefined
            }
          />
        ) : (
          <div className="notifications-cards-grid">
            {filteredNotifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                item={notification}
                isSelected={selectedIds.has(notification.id)}
                onToggleSelect={handleToggleSelect}
                onMarkAsRead={handleMarkAsRead}
                onMarkAsUnread={handleMarkAsUnread}
                onResolve={handleResolve}
                onDelete={handleDelete}
                onInspectTelemetry={handleInspectTelemetry}
              />
            ))}
          </div>
        )}
      </div>

      {/* Telemetry Diagnostics Modal */}
      <NotificationTelemetryModal
        notification={telemetryItem}
        isOpen={isTelemetryOpen}
        onClose={() => {
          setIsTelemetryOpen(false);
          setTelemetryItem(null);
        }}
        onResolve={handleResolve}
      />

      {/* Clear Confirmation Modal */}
      <ClearConfirmationModal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        onConfirm={handleConfirmClearAll}
        isClearing={isClearing}
        notificationCount={notifications.length}
      />
    </div>
  );
}
