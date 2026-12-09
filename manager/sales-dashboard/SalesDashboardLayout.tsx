'use client';

import React, { useState } from 'react';
import Sidebar, { SalesNavTab } from './Sidebar';
import DashboardHeader from './DashboardHeader';
import { TimeRange } from './types';
import styles from './SalesDashboardLayout.module.css';

interface SalesDashboardLayoutProps {
  children: React.ReactNode;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  currentTab: SalesNavTab;
  onTabChange: (tab: SalesNavTab) => void;
  onExportReport?: () => void;
}

export default function SalesDashboardLayout({
  children,
  timeRange,
  onTimeRangeChange,
  currentTab,
  onTabChange,
  onExportReport,
}: SalesDashboardLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className={styles.layoutRoot}>
      {/* STEP 1: Collapsible Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={onTabChange}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      {/* Main Content Area */}
      <div className={styles.mainPanel}>
        {/* STEP 2: Header & Global Controls */}
        <DashboardHeader
          timeRange={timeRange}
          onTimeRangeChange={onTimeRangeChange}
          onExportReport={onExportReport}
        />

        {/* Content Container */}
        <main className={styles.contentWrapper}>
          {children}
        </main>
      </div>
    </div>
  );
}
