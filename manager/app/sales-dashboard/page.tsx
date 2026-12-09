'use client';

import React, { useState } from 'react';
import SalesDashboardLayout from '@/sales-dashboard/SalesDashboardLayout';
import MetricCard from '@/sales-dashboard/MetricCard';
import RevenueChart from '@/sales-dashboard/RevenueChart';
import MarketLocations from '@/sales-dashboard/MarketLocations';
import RecentSalesTable from '@/sales-dashboard/RecentSalesTable';
import { SalesNavTab } from '@/sales-dashboard/Sidebar';
import { TimeRange } from '@/sales-dashboard/types';
import {
  CORE_SALES_METRICS,
  REVENUE_TREND_DATA,
  MARKET_LOCATIONS,
  RECENT_SALES_DEALS,
} from '@/sales-dashboard/mockData';
import styles from './page.module.css';
import { CheckCircle2, X } from 'lucide-react';

export default function SalesManagementPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');
  const [currentTab, setCurrentTab] = useState<SalesNavTab>('overview');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const handleExport = () => {
    setExportNotice(
      `Sales performance dataset for ${timeRange.toUpperCase()} successfully generated and exported.`
    );
    setTimeout(() => {
      setExportNotice(null);
    }, 4000);
  };

  return (
    <SalesDashboardLayout
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      currentTab={currentTab}
      onTabChange={setCurrentTab}
      onExportReport={handleExport}
    >
      <div className={styles.pageRoot}>
        {/* Export Feedback Toast */}
        {exportNotice && (
          <div className={styles.feedbackToast} role="alert">
            <div className={styles.toastLeft}>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{exportNotice}</span>
            </div>
            <button
              type="button"
              className={styles.toastClose}
              onClick={() => setExportNotice(null)}
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* STEP 3: Top KPI Overview Summary Cards */}
        <section aria-label="Core Sales Performance KPIs">
          <div className={styles.kpiMetricsGrid}>
            {CORE_SALES_METRICS.map((metric) => (
              <MetricCard key={metric.id} metric={metric} />
            ))}
          </div>
        </section>

        {/* STEP 4: Analytics Visualizations (Revenue Chart + Market Locations) */}
        <section aria-label="Sales Analytics & Geographic Insights">
          <div className={styles.analyticsRow}>
            {/* Real-Time Revenue Trend Chart */}
            <RevenueChart
              data={REVENUE_TREND_DATA}
              selectedRange={timeRange}
              onRangeChange={setTimeRange}
            />

            {/* Market Location Insights */}
            <MarketLocations locations={MARKET_LOCATIONS} />
          </div>
        </section>

        {/* STEP 4: Recent Closed Deals & Data Grid */}
        <section aria-label="Recent Deals & Transactions Data Grid">
          <RecentSalesTable transactions={RECENT_SALES_DEALS} />
        </section>
      </div>
    </SalesDashboardLayout>
  );
}
