'use client';

import React from 'react';
import Link from 'next/link';
import styles from './Sidebar.module.css';
import {
  LayoutDashboard,
  LineChart,
  Users2,
  FileSpreadsheet,
  Receipt,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

export type SalesNavTab = 'overview' | 'analytics' | 'customers' | 'reports' | 'transactions' | 'settings';

interface SidebarProps {
  currentTab: SalesNavTab;
  onTabChange: (tab: SalesNavTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({
  currentTab,
  onTabChange,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const mainNavItems = [
    {
      id: 'overview' as SalesNavTab,
      label: 'Overview',
      icon: LayoutDashboard,
      badge: 'Live',
      badgeType: 'blue',
      section: 'Core Management',
    },
    {
      id: 'analytics' as SalesNavTab,
      label: 'Analytics',
      icon: LineChart,
      badge: '+18.4%',
      badgeType: 'green',
      section: 'Core Management',
    },
    {
      id: 'customers' as SalesNavTab,
      label: 'Customer Metrics',
      icon: Users2,
      section: 'Growth & Insights',
    },
    {
      id: 'reports' as SalesNavTab,
      label: 'Reports & Audits',
      icon: FileSpreadsheet,
      section: 'Growth & Insights',
    },
    {
      id: 'transactions' as SalesNavTab,
      label: 'Transactions',
      icon: Receipt,
      section: 'Finances',
    },
    {
      id: 'settings' as SalesNavTab,
      label: 'Settings',
      icon: Settings,
      section: 'System',
    },
  ];

  return (
    <aside
      className={`${styles.sidebar} ${
        isCollapsed ? styles.sidebarCollapsed : styles.sidebarExpanded
      }`}
      aria-label="Sales Dashboard Navigation"
    >
      {/* Brand Header */}
      <div className={styles.sidebarHeader}>
        <div className={styles.brandGroup}>
          <div className={styles.brandLogo}>
            <Sparkles className="w-5 h-5 text-sky-200" />
          </div>
          {!isCollapsed && (
            <div className={styles.brandText}>
              <span className={styles.brandTitle}>Aura Intelligence</span>
              <span className={styles.brandSubtitle}>Sales & Performance</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className={styles.collapseToggleBtn}
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Nav List */}
      <nav className={styles.navContainer}>
        {mainNavItems.map((item, index) => {
          const showSection =
            !isCollapsed &&
            (index === 0 || mainNavItems[index - 1].section !== item.section);
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <React.Fragment key={item.id}>
              {showSection && (
                <div className={styles.navSectionLabel}>{item.section}</div>
              )}
              <button
                type="button"
                className={`${styles.navItem} ${
                  isActive ? styles.navItemActive : ''
                }`}
                onClick={() => onTabChange(item.id)}
                title={isCollapsed ? item.label : undefined}
                id={`sales-nav-${item.id}`}
              >
                <div className={styles.navItemLeft}>
                  <Icon className={styles.navIcon} />
                  {!isCollapsed && (
                    <span className={styles.navLabel}>{item.label}</span>
                  )}
                </div>

                {!isCollapsed && item.badge && (
                  <span
                    className={`${styles.navBadge} ${
                      item.badgeType === 'green' ? styles.navBadgeGreen : ''
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Footer / Return to Restaurant Operations */}
      <div className={styles.sidebarFooter}>
        <Link
          href="/"
          className={styles.returnButton}
          title="Return to Restaurant Floor Manager"
        >
          <ArrowLeft className="w-4 h-4 text-sky-400 flex-shrink-0" />
          {!isCollapsed && <span>Floor Operations</span>}
        </Link>
      </div>
    </aside>
  );
}
