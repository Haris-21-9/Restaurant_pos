'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import AnalyticsCard from '@/components/AnalyticsCard';
import SalesTrendChart from '@/components/SalesTrendChart';
import OrderDistributionChart from '@/components/OrderDistributionChart';
import LiveCashierOrdersTable from '@/components/LiveCashierOrdersTable';
import StaffShiftAttendanceWidget from '@/components/StaffShiftAttendanceWidget';
import OrderDetailsModal from '@/components/OrderDetailsModal';
import StaffRosterModal from '@/components/StaffRosterModal';
import ManagerProfileModal from '@/components/ManagerProfileModal';
import AdminManagerBanner from '@/components/AdminAccessBanner/AdminManagerBanner';
import { useManagerWorkspace } from '@/hooks/useManagerWorkspace';
import { useAuth } from '@/context/AuthContext';
import {
  computeExecutiveKpis,
  computeHourlySalesData,
  computeOrderStatusDistribution,
} from '@/lib/analyticsData';
import { fetchFloorOrders, fetchStaffMembers } from '@/lib/apiService';
import { subscribeToOrders } from '@/lib/supabaseClient';
import { OrderTicketType, StaffMember } from '@/lib/types';
import { NavTabId } from '@/components/Sidebar';
import styles from './page.module.css';
import {
  Banknote,
  Clock,
  CheckCircle2,
  Users,
  ShieldCheck,
  Eye,
  Sparkles,
  X,
} from 'lucide-react';

export default function ManagerPortalPage() {
  const router = useRouter();
  const { manager, newManagerNotification, clearNewManagerNotification } = useAuth();
  const {
    isAdminView,
    targetManagerName,
    closeAdminView,
  } = useManagerWorkspace();

  const [activeNavTab, setActiveNavTab] = useState<NavTabId>('analytics');
  const [inspectedOrder, setInspectedOrder] = useState<OrderTicketType | null>(null);
  const [isStaffRosterOpen, setIsStaffRosterOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [navbarSearch, setNavbarSearch] = useState('');

  const activeManagerName =
    isAdminView && targetManagerName !== 'Manager'
      ? targetManagerName
      : manager.name
        ? (manager.name.toLowerCase().includes('manager') || manager.name.toLowerCase().includes('admin')
          ? manager.name
          : `${manager.name} Manager`)
        : 'Asad Manager';

  // Live state initialized to empty (no mock or hardcoded data)
  const [orders, setOrders] = useState<OrderTicketType[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Load real data from live database / backend
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [liveOrders, liveStaff] = await Promise.all([
          fetchFloorOrders(),
          fetchStaffMembers(),
        ]);
        if (isMounted) {
          setOrders(liveOrders);
          setStaffList(liveStaff);
        }
      } catch (err) {
        console.warn('Error loading dynamic floor data:', err);
      }
    }

    loadData();

    // Subscribe to real-time order updates if configured
    const subscription = subscribeToOrders(() => {
      fetchFloorOrders().then((updated) => {
        if (isMounted) setOrders(updated);
      });
    });

    // Resilient polling fallback to guarantee live data synchronization
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchFloorOrders().then((updated) => {
          if (isMounted) setOrders(updated);
        });
      }
    }, 8000);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      clearInterval(pollInterval);
    };
  }, []);

  // Dynamically computed metrics
  const kpis = computeExecutiveKpis(orders, staffList);
  const hourlySales = computeHourlySalesData(orders);
  const orderDistribution = computeOrderStatusDistribution(orders);

  const urgentTicketsCount = orders.filter(
    (o) => o.elapsedMinutes > 20 || o.urgency === 'critical'
  ).length;

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const activeStaffCount = staffList.filter(
    (s) => s.status === 'active'
  ).length;

  // Filter orders by navbar search query across order number, table, cashier, and dish items
  const displayOrders = navbarSearch.trim()
    ? orders.filter((o) => {
      const q = navbarSearch.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.tableNumber.toLowerCase().includes(q) ||
        o.cashierName.toLowerCase().includes(q) ||
        (o.serverName && o.serverName.toLowerCase().includes(q)) ||
        o.items.some((item) => item.name.toLowerCase().includes(q))
      );
    })
    : orders;

  // Map icon component to KPI ID
  const getKpiIcon = (id: string) => {
    switch (id) {
      case 'kpi-revenue':
        return Banknote;
      case 'kpi-prep-time':
        return Clock;
      case 'kpi-completion-rate':
        return CheckCircle2;
      case 'kpi-active-staff':
      default:
        return Users;
    }
  };

  return (
    <>
      {isAdminView && (
        <AdminManagerBanner
          managerName={activeManagerName}
          onClose={closeAdminView}
        />
      )}
      <ManagerLayoutShell
        activeNavTab={activeNavTab}
        onNavTabChange={(tab) => {
          if (tab === 'settings') {
            router.push('/settings');
            return;
          }
          if (tab === 'staff-shifts') {
            router.push('/staff-shifts');
            return;
          }
          if (tab === 'floor-orders') {
            router.push('/floor-orders');
            return;
          }
          if (tab === 'inventory-logs') {
            router.push('/inventory-logs');
            return;
          }
          if (tab === 'notifications') {
            router.push('/notifications');
            return;
          }
          if (tab === 'admin-portal') {
            const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
            const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
            const name = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || manager.name || 'Manager' : 'Manager';
            const email = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || manager.email || '' : '';
            const code = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || manager.employeeCode || '' : '';
            window.open(
              `${adminUrl}/?auth_token=${encodeURIComponent(token)}&user_name=${encodeURIComponent(name)}&user_role=Manager&user_email=${encodeURIComponent(email)}&employee_code=${encodeURIComponent(code)}&source=manager_overview`,
              '_blank'
            );
            return;
          }
          if (tab === 'live-kds') {
            const kdsUrl = process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001';
            const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
            const name = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || manager.name || 'Manager' : 'Manager';
            const email = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || manager.email || '' : '';
            const code = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || manager.employeeCode || '' : '';
            window.open(
              `${kdsUrl}/?auth_token=${encodeURIComponent(token)}&user_name=${encodeURIComponent(name)}&user_role=Manager&user_email=${encodeURIComponent(email)}&employee_code=${encodeURIComponent(code)}&source=manager_overview`,
              '_blank'
            );
            return;
          }
          setActiveNavTab(tab);
          if (tab === 'live-pos') {
            const el = document.getElementById('live-cashier-orders');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }
        }}
        urgentTicketsCount={urgentTicketsCount}
        activeOrdersCount={activeOrdersCount}
        activeStaffCount={activeStaffCount}
        staffList={staffList}
        searchQuery={navbarSearch}
        onSearchChange={setNavbarSearch}
      >
        <div className={styles.dashboardWrapper}>
          {/* Real-time Admin Manager Creation Notification Banner */}
          {newManagerNotification && (
            <section className={styles.newManagerSyncBanner} aria-label="Admin Realtime Notification">
              <div className={styles.syncBannerLeft}>
                <div className={styles.syncBannerIconBox}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className={styles.syncBannerTitle}>
                    Admin Employee Management Real-Time Sync
                  </div>
                  <div className={styles.syncBannerDesc}>
                    Admin registered new {newManagerNotification.role}: <strong>{newManagerNotification.name}</strong> ({newManagerNotification.employeeCode}). Stored in backend & database!
                  </div>
                </div>
              </div>
              <div className={styles.syncBannerRight}>
                <button
                  type="button"
                  className={styles.syncViewBtn}
                  onClick={() => setIsProfileModalOpen(true)}
                >
                  View Profile
                </button>
                <button
                  type="button"
                  className={styles.syncDismissBtn}
                  onClick={clearNewManagerNotification}
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {/* Welcome Section Banner */}
          <section className={styles.supervisorBanner} aria-label="Welcome Notice">
            <div className={styles.bannerLeft}>
              <div className={styles.bannerIconBox}>
                <Eye className="w-5 h-5" />
              </div>
              <div className={styles.bannerTextGroup}>
                <span className={styles.bannerTitle}>
                  Welcome back, {activeManagerName}
                </span>
                <span className={styles.bannerDesc}>
                  Overview Analytics &bull; Connected to Central Supabase
                </span>
              </div>
            </div>
          </section>

          {/* Top Overview Analytics Metric Cards */}
          <section className={styles.kpiGrid} aria-label="Key Performance Indicators">
            {kpis.map((kpi) => {
              const isStaffCard = kpi.id === 'kpi-active-staff';
              const isOrdersCard = kpi.id === 'kpi-completion-rate';

              const handleCardClick = () => {
                if (isStaffCard) {
                  router.push('/staff-shifts');
                } else if (isOrdersCard) {
                  router.push('/floor-orders');
                }
              };

              return (
                <AnalyticsCard
                  key={kpi.id}
                  id={kpi.id}
                  title={kpi.title}
                  value={kpi.value}
                  subValue={isStaffCard ? `${activeStaffCount} active on shift • Manage shifts →` : kpi.subValue}
                  change={kpi.change}
                  isPositive={kpi.isPositive}
                  changeLabel={kpi.changeLabel}
                  icon={getKpiIcon(kpi.id)}
                  sparkline={kpi.sparkline}
                  accentColor={kpi.accentColor}
                  onClick={isStaffCard || isOrdersCard ? handleCardClick : undefined}
                />
              );
            })}
          </section>

          {/* Real-Time Analytics Charts & Visualizations */}
          <section className={styles.chartsRow} aria-label="Hourly Sales Trends and Distribution">
            {/* Sales Volume & Peak Times across Cashier Terminals */}
            <SalesTrendChart data={hourlySales} />

            {/* Secondary Performance Distribution Donut Chart */}
            <OrderDistributionChart data={orderDistribution} />
          </section>

          {/* Bottom Operational Floor Row: Live Cashier Orders + Staff Shift Logs */}
          <section className={styles.operationsRow} aria-label="Live Floor Orders and Staff Shifts">
            {/* Real-Time Cashier Orders Table */}
            <LiveCashierOrdersTable
              orders={displayOrders}
              onInspectOrder={(order) => setInspectedOrder(order)}
            />

            {/* Staff Shifts & Attendance Logs - connected to /staff-shifts */}
            <StaffShiftAttendanceWidget
              staffList={staffList}
              onViewAll={() => router.push('/staff-shifts')}
            />
          </section>
        </div>

        {/* Read-Only Ticket Inspection Modal */}
        <OrderDetailsModal
          order={inspectedOrder}
          isOpen={Boolean(inspectedOrder)}
          onClose={() => setInspectedOrder(null)}
        />

        {/* Staff Roster Modal */}
        <StaffRosterModal
          staffList={staffList}
          isOpen={isStaffRosterOpen}
          onClose={() => setIsStaffRosterOpen(false)}
        />

        {/* Store Manager Profile & Security Credentials Modal */}
        <ManagerProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
        />
      </ManagerLayoutShell>
    </>
  );
}
