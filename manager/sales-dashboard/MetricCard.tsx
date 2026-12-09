'use client';

import React from 'react';
import { SalesMetric } from './types';
import styles from './MetricCard.module.css';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  UserCheck,
  Percent,
  ShoppingBag
} from 'lucide-react';

interface MetricCardProps {
  metric: SalesMetric;
}

export default function MetricCard({ metric }: MetricCardProps) {
  // Generate SVG path for sparkline
  const generateSparklinePath = (data: number[]) => {
    if (!data || data.length === 0) return '';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const width = 84;
    const height = 32;

    const points = data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return `M ${points.join(' L ')}`;
  };

  const getCategoryConfig = () => {
    switch (metric.category) {
      case 'revenue':
        return {
          cardClass: styles.cardRevenue,
          iconClass: styles.iconRevenue,
          icon: DollarSign,
          strokeColor: '#38bdf8',
        };
      case 'retention':
        return {
          cardClass: styles.cardRetention,
          iconClass: styles.iconRetention,
          icon: UserCheck,
          strokeColor: '#34d399',
        };
      case 'conversion':
        return {
          cardClass: styles.cardConversion,
          iconClass: styles.iconConversion,
          icon: Percent,
          strokeColor: '#c084fc',
        };
      case 'aov':
        return {
          cardClass: styles.cardAov,
          iconClass: styles.iconAov,
          icon: ShoppingBag,
          strokeColor: '#fbbf24',
        };
    }
  };

  const config = getCategoryConfig();
  const Icon = config.icon;
  const sparklinePath = generateSparklinePath(metric.sparklineData);

  return (
    <div
      className={`${styles.metricCard} ${config.cardClass}`}
      id={`sales-metric-${metric.id}`}
    >
      {/* Top Row: Title & Category Icon */}
      <div className={styles.cardTopRow}>
        <div className={styles.titleBox}>
          <span className={styles.cardTitle}>{metric.title}</span>
        </div>
        <div className={`${styles.iconBox} ${config.iconClass}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      {/* Mid Row: Large Number & Sparkline */}
      <div className={styles.cardMidRow}>
        <span className={styles.cardValue}>{metric.value}</span>

        <div className={styles.sparklineContainer}>
          <svg viewBox="0 0 84 32" className="w-full h-full overflow-visible">
            <path
              d={sparklinePath}
              fill="none"
              stroke={config.strokeColor}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Bottom Row: Percentage Change Badge & Comparison Text */}
      <div className={styles.cardBottomRow}>
        <div
          className={`${styles.changeBadge} ${
            metric.isPositive ? styles.badgePositive : styles.badgeNegative
          }`}
        >
          {metric.isPositive ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          <span>
            {metric.isPositive ? '+' : ''}
            {metric.changePercent}%
          </span>
        </div>
        <span className={styles.comparisonText}>{metric.comparisonPeriod}</span>
      </div>
    </div>
  );
}
