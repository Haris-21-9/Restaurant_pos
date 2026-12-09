'use client';

import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { OrderStatusShare } from '@/lib/analyticsData';
import styles from './OrderDistributionChart.module.css';
import { PieChart as PieIcon, ShieldCheck } from 'lucide-react';

interface OrderDistributionChartProps {
  data: OrderStatusShare[];
}

export default function OrderDistributionChart({ data }: OrderDistributionChartProps) {
  const totalOrders = data.reduce((sum, item) => sum + item.count, 0);
  const completedOrders = data.find((d) => d.name === 'completed')?.count || 0;
  const efficiency =
    totalOrders > 0
      ? `${((completedOrders / totalOrders) * 100).toFixed(1)}% Efficiency`
      : '0.0% Efficiency';

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload as OrderStatusShare;
      return (
        <div className={styles.tooltipCard}>
          <div className={styles.tooltipHeader}>
            <span
              className={styles.statusDot}
              style={{ backgroundColor: item.color }}
            />
            <span className={styles.statusLabel}>{item.label}</span>
          </div>
          <div className={styles.tooltipMetrics}>
            <span className={styles.metricCount}>{item.count} Orders</span>
            <span className={styles.metricPercent}>({item.percentage}%)</span>
          </div>
          {item.avgTime !== 'N/A' && (
            <div className={styles.avgTimeRow}>
              <span>Avg Prep Time:</span>
              <strong>{item.avgTime}</strong>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.card} id="order-distribution-chart">
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <PieIcon className="w-4 h-4 text-emerald-400" />
          <h2 className={styles.title}>Order Fulfillment Breakdown</h2>
        </div>
        <span className={styles.badge}>
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          {efficiency}
        </span>
      </div>

      <p className={styles.subtitle}>
        Real-time breakdown of completed, pending KDS, delayed & cancelled tickets
      </p>

      {/* Donut Chart with Center Metric */}
      <div className={styles.donutContainer}>
        <div className={styles.rechartsWrapper}>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Tooltip content={<CustomPieTooltip />} />
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={84}
                paddingAngle={4}
                dataKey="count"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    className={styles.pieSlice}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Center Total Overlay */}
        <div className={styles.centerOverlay} aria-hidden="true">
          <span className={styles.centerNumber}>{totalOrders}</span>
          <span className={styles.centerText}>Total Tickets</span>
        </div>
      </div>

      {/* Structured Status Legend List */}
      <div className={styles.legendList}>
        {data.map((item) => (
          <div key={item.name} className={styles.legendRow}>
            <div className={styles.legendLeft}>
              <span
                className={styles.legendIndicator}
                style={{ backgroundColor: item.color }}
              />
              <span className={styles.legendLabel}>{item.label}</span>
            </div>

            <div className={styles.legendRight}>
              <span className={styles.legendCount}>{item.count}</span>
              <span className={styles.legendPercent}>({item.percentage}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
