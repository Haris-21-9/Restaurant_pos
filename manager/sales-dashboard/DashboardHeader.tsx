'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { TimeRange } from './types';
import styles from './DashboardHeader.module.css';
import {
  Calendar,
  Download,
  ChevronDown,
  Check,
  ChevronRight
} from 'lucide-react';

interface DashboardHeaderProps {
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  onExportReport?: () => void;
  user?: {
    name: string;
    role: string;
    avatar: string;
  };
}

export default function DashboardHeader({
  timeRange,
  onTimeRangeChange,
  onExportReport,
  user = {
    name: 'Alexander Hayes',
    role: 'Executive Director',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80',
  },
}: DashboardHeaderProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportClick = () => {
    setIsExporting(true);
    if (onExportReport) {
      onExportReport();
    } else {
      // Default CSV trigger
      const dummyData = "Date,Gross Revenue,Net Profit,Deals\nOct 22,24500,17200,142\nOct 23,28900,20100,168\nOct 24,34200,24800,195\nOct 25,31000,22100,174\nOct 26,42800,31500,230\nOct 27,49500,36200,284\nOct 28,37750,27900,215";
      const blob = new Blob([dummyData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${timeRange}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }

    setTimeout(() => {
      setIsExporting(false);
    }, 1200);
  };

  return (
    <header className={styles.headerContainer} role="banner">
      {/* Left side: Breadcrumbs and Page Title */}
      <div className={styles.leftSection}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
          <span>Platform</span>
          <ChevronRight className={styles.breadcrumbSeparator} />
          <span>Sales & Growth</span>
          <ChevronRight className={styles.breadcrumbSeparator} />
          <span className={styles.breadcrumbCurrent}>Overview</span>
        </nav>

        <div className={styles.titleRow}>
          <h1 className={styles.pageTitle}>Sales Management & Performance</h1>
          <div className={styles.liveTag}>
            <span className={styles.liveDot} />
            <span>Live Stream</span>
          </div>
        </div>
      </div>

      {/* Right side: Global Controls */}
      <div className={styles.rightSection}>
        {/* Date Range Selector */}
        <div className={styles.dateRangeWrapper}>
          <Calendar className={styles.calendarIcon} />
          <select
            id="sales-date-range-select"
            className={styles.dateSelect}
            value={timeRange}
            onChange={(e) => onTimeRangeChange(e.target.value as TimeRange)}
            aria-label="Select date range"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">This Quarter (90D)</option>
            <option value="1y">Full Year (2026)</option>
          </select>
          <ChevronDown className={styles.chevronIcon} />
        </div>

        {/* Export Report Button */}
        <button
          type="button"
          id="btn-export-sales-report"
          className={styles.exportButton}
          onClick={handleExportClick}
          aria-label="Export sales analytics report"
        >
          {isExporting ? (
            <>
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Exported CSV</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Export Report</span>
            </>
          )}
        </button>

        {/* User Profile Badge */}
        <div className={styles.userBadge} id="sales-user-badge">
          <div className={styles.avatarBox}>
            <Image
              src={user.avatar}
              alt={user.name}
              width={34}
              height={34}
              className={styles.avatarImg}
              style={{ width: 'auto', height: 'auto' }}
            />
            <span className={styles.userStatusDot} title="Online" />
          </div>
          <div className={styles.userDetails}>
            <span className={styles.userName}>{user.name}</span>
            <span className={styles.userRole}>{user.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
