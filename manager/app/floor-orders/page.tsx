'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import OrderDetailsModal from '@/components/OrderDetailsModal';
import EmergencyOverrideModal from '@/components/EmergencyOverrideModal';
import { useSettings } from '@/context/SettingsContext';
import { fetchFloorOrders } from '@/lib/apiService';
import { subscribeToOrders } from '@/lib/supabaseClient';
import { OrderTicketType } from '@/lib/types';
import styles from './page.module.css';
import {
  UtensilsCrossed,
  RefreshCw,
  Search,
  Filter,
  User,
  Clock,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  X,
  Eye,
  AlertOctagon,
  Flame,
  LayoutGrid,
  List,
} from 'lucide-react';

export default function FloorOrdersPage() {
  const { settings } = useSettings();
  const posName = settings.pos_brand_name || 'POS';

  const [orders, setOrders] = useState<OrderTicketType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUrgency, setFilterUrgency] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCashier, setFilterCashier] = useState<string>('all');
  const [filterOrderType, setFilterOrderType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const [inspectedOrder, setInspectedOrder] = useState<OrderTicketType | null>(null);
  const [overrideOrder, setOverrideOrder] = useState<OrderTicketType | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Supervisor Action Handlers
  const handleApproveVoid = (order: OrderTicketType) => {
    setOverrideOrder(order);
  };

  const handlePrioritizeTicket = (order: OrderTicketType) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, urgency: 'critical', elapsedMinutes: Math.max(o.elapsedMinutes || 0, 22), status: 'in_prep' }
          : o
      )
    );
    showToast(`Ticket #${order.orderNumber} Rush / Priority Expedited to Line!`);
  };

  const handleMarkResolved = (order: OrderTicketType) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: 'completed' } : o))
    );
    showToast(`Ticket #${order.orderNumber} marked as Resolved & Served.`);
  };

  const loadOrders = useCallback(async () => {
    try {
      const data = await fetchFloorOrders();
      setOrders(data);
    } catch (err) {
      console.warn('Failed to load floor orders:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 4000);
    const sub = subscribeToOrders(() => {
      loadOrders();
    });

    return () => {
      clearInterval(interval);
      sub?.unsubscribe();
    };
  }, [loadOrders]);

  // Derived metrics
  const totalOrdersCount = orders.length;
  const inPrepCount = orders.filter((o) => o.status === 'in_prep').length;
  const criticalCount = orders.filter((o) => o.urgency === 'critical' || o.elapsedMinutes > 20).length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  // Unique cashiers for filter dropdown
  const uniqueCashiers = useMemo(() => {
    return Array.from(new Set(orders.map((o) => o.cashierName).filter(Boolean)));
  }, [orders]);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesNumber = (order.orderNumber || '').toLowerCase().includes(query);
        const matchesTable = (order.tableNumber || '').toLowerCase().includes(query);
        const matchesCashier = (order.cashierName || '').toLowerCase().includes(query);
        const matchesItems = order.items.some((item) => item.name.toLowerCase().includes(query));
        if (!matchesNumber && !matchesTable && !matchesCashier && !matchesItems) {
          return false;
        }
      }

      if (filterUrgency !== 'all' && order.urgency !== filterUrgency) {
        return false;
      }
      if (filterStatus !== 'all' && order.status !== filterStatus) {
        return false;
      }
      if (filterCashier !== 'all' && order.cashierName !== filterCashier) {
        return false;
      }
      if (filterOrderType !== 'all' && order.orderType !== filterOrderType) {
        return false;
      }
      return true;
    });
  }, [orders, searchQuery, filterUrgency, filterStatus, filterCashier, filterOrderType]);

  const getUrgencyBadge = (order: OrderTicketType) => {
    if (order.elapsedMinutes > 20 || order.urgency === 'critical') {
      return (
        <span className={`${styles.urgencyPill} ${styles.urgencyCritical}`}>
          <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
          {order.elapsedMinutes}m (Delayed)
        </span>
      );
    }
    if (order.elapsedMinutes >= 12 || order.urgency === 'warning') {
      return (
        <span className={`${styles.urgencyPill} ${styles.urgencyWarning}`}>
          <Clock className="w-3.5 h-3.5" />
          {order.elapsedMinutes}m (Prep)
        </span>
      );
    }
    return (
      <span className={`${styles.urgencyPill} ${styles.urgencyNormal}`}>
        <Clock className="w-3.5 h-3.5" />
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

  return (
    <ManagerLayoutShell
      activeNavTab="floor-orders"
      urgentTicketsCount={criticalCount}
      activeOrdersCount={inPrepCount}
    >
      <div className={styles.container}>
        {/* Floating Supervisor Action Toast */}
        {toastMessage && (
          <div
            style={{
              position: 'fixed',
              top: '24px',
              right: '24px',
              zIndex: 999999,
              background: '#0284c7',
              color: '#ffffff',
              padding: '12px 20px',
              borderRadius: '10px',
              boxShadow: '0 8px 24px rgba(2, 132, 199, 0.4)',
              fontWeight: 650,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.88rem',
            }}
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>{toastMessage}</span>
          </div>
        )}
        {/* Page Header */}
        <section className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIconBox}>
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <div>
              <h1 className={styles.title}>Live Floor & POS Orders</h1>
              <p className={styles.subtitle}>
                Complete real-time oversight of all orders punched from {posName} terminals
              </p>
            </div>
          </div>

          <div className={styles.headerRight}>
            <div className={styles.liveIndicator}>
              <span className={styles.liveDot} />
              Live Sync
            </div>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={loadOrders}
              title="Refresh floor orders feed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </section>

        {/* Metrics Row */}
        <section className={styles.metricsGrid}>
          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#0284c7' }}>
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Total Orders</span>
              <span className={styles.metricVal}>{totalOrdersCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <Clock className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>In Preparation</span>
              <span className={styles.metricVal}>{inPrepCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Delayed Alerts (&gt;20m)</span>
              <span className={styles.metricVal}>{criticalCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Floor Volume</span>
              <span className={styles.metricVal}>
                {settings.currency || 'Rs.'} {totalRevenue.toLocaleString()}
              </span>
            </div>
          </div>
        </section>

        {/* Search & Filters Toolbar */}
        <section className={styles.toolbarCard}>
          <div className={styles.toolbarTop}>
            <div className={styles.searchBox}>
              <Search className={styles.searchIcon} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder={`Search ticket #, table, ${posName} cashier, or item...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className={styles.filterControls}>
              {/* Urgency Filter */}
              <div className={styles.selectWrapper}>
                <Clock className={styles.selectIcon} />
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

              {/* Status Filter */}
              <div className={styles.selectWrapper}>
                <Filter className={styles.selectIcon} />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={styles.filterSelect}
                  aria-label="Filter by status"
                >
                  <option value="all">All Statuses</option>
                  <option value="in_prep">In Preparation</option>
                  <option value="ready">Ready for Service</option>
                  <option value="delayed">Delayed</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* POS Terminal / Cashier Filter */}
              <div className={styles.selectWrapper}>
                <User className={styles.selectIcon} />
                <select
                  value={filterCashier}
                  onChange={(e) => setFilterCashier(e.target.value)}
                  className={styles.filterSelect}
                  aria-label="Filter by cashier"
                >
                  <option value="all">All {posName} Cashiers</option>
                  {uniqueCashiers.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Order Type Filter */}
              <div className={styles.selectWrapper}>
                <UtensilsCrossed className={styles.selectIcon} />
                <select
                  value={filterOrderType}
                  onChange={(e) => setFilterOrderType(e.target.value)}
                  className={styles.filterSelect}
                  aria-label="Filter by order type"
                >
                  <option value="all">All Types</option>
                  <option value="Dine-In">Dine-In</option>
                  <option value="Takeout">Takeout</option>
                  <option value="Bar">Bar</option>
                  <option value="VIP Booth">VIP Booth</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Live Orders Table */}
        <section className={styles.tableCard}>
          <div className={styles.tableResponsive}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Ticket #</th>
                  <th className={styles.th}>Table / Type</th>
                  <th className={styles.th}>{posName} Cashier</th>
                  <th className={styles.th}>Prep Urgency</th>
                  <th className={styles.th}>Items Ordered</th>
                  <th className={styles.th}>Total</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.thRight}>Supervisor Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className={styles.emptyState}>
                      No active floor orders found. Live tickets punched from {posName} terminals will automatically stream here.
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className={styles.emptyState}>
                      No orders match the selected filters or search keyword.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className={styles.tr}>
                      <td className={styles.td}>
                        <span className={styles.orderNumber}>{order.orderNumber}</span>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.tableLocation}>{order.tableNumber}</div>
                        <span className={styles.orderTypePill}>{order.orderType}</span>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.cashierBadge}>
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{order.cashierName || 'Front Cashier'}</span>
                        </div>
                      </td>
                      <td className={styles.td}>{getUrgencyBadge(order)}</td>
                      <td className={styles.td}>
                        <div className={styles.itemsSummary} title={order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}>
                          {order.items.length > 0
                            ? order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')
                            : 'Standard Order Items'}
                        </div>
                      </td>
                      <td className={styles.td}>
                        <strong>
                          {settings.currency || 'Rs.'} {order.totalAmount?.toLocaleString() || '0'}
                        </strong>
                      </td>
                      <td className={styles.td}>{getStatusChip(order.status)}</td>
                      <td className={styles.tdRight}>
                        <div className={styles.actionButtonGroup}>
                          <button
                            type="button"
                            className={styles.actionBtnVoid}
                            onClick={() => handleApproveVoid(order)}
                            title="Supervisor Authorize / Approve Void"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Approve Void
                          </button>

                          <button
                            type="button"
                            className={styles.actionBtnPrioritize}
                            onClick={() => handlePrioritizeTicket(order)}
                            title="Prioritize Ticket & Bump to Kitchen Front"
                          >
                            <Flame className="w-3 h-3" />
                            Prioritize Ticket
                          </button>

                          <button
                            type="button"
                            className={styles.actionBtnResolve}
                            onClick={() => handleMarkResolved(order)}
                            title="Mark Order as Served & Resolved"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Mark Resolved
                          </button>

                          <button
                            type="button"
                            className={styles.inspectBtn}
                            onClick={() => setInspectedOrder(order)}
                            title="Inspect complete ticket details"
                          >
                            <Eye className="w-3 h-3" />
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Ticket Inspection Modal */}
      <OrderDetailsModal
        order={inspectedOrder}
        isOpen={Boolean(inspectedOrder)}
        onClose={() => setInspectedOrder(null)}
      />

      {/* Supervisor Override Modal */}
      <EmergencyOverrideModal
        order={overrideOrder}
        isOpen={Boolean(overrideOrder)}
        onClose={() => setOverrideOrder(null)}
        onSubmitOverride={(action, reason) => {
          alert(`Supervisor Override Recorded: ${action.toUpperCase()} - Reason: ${reason}`);
          setOverrideOrder(null);
        }}
      />
    </ManagerLayoutShell>
  );
}
