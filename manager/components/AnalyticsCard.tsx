'use client';

import React from 'react';
import styles from './AnalyticsCard.module.css';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export interface AnalyticsCardProps {
  id: string;
  title: string;
  value: string;
  subValue?: string;
  change: string;
  isPositive: boolean;
  changeLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  sparkline?: number[];
  accentColor?: 'emerald' | 'amber' | 'sky' | 'indigo';
  onClick?: () => void;
}

export default function AnalyticsCard({
  id,
  title,
  value,
  subValue,
  change,
  isPositive,
  changeLabel,
  icon: Icon,
  sparkline = [40, 55, 60, 75, 70, 85, 95],
  accentColor = 'sky',
  onClick,
}: AnalyticsCardProps) {
  // Generate mini SVG sparkline path
  const minVal = Math.min(...sparkline);
  const maxVal = Math.max(...sparkline);
  const range = maxVal - minVal || 1;
  const height = 32;
  const width = 80;

  const points = sparkline
    .map((val, idx) => {
      const x = (idx / (sparkline.length - 1)) * width;
      const y = height - ((val - minVal) / range) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const getAccentClass = () => {
    switch (accentColor) {
      case 'emerald':
        return styles.accentEmerald;
      case 'amber':
        return styles.accentAmber;
      case 'indigo':
        return styles.accentIndigo;
      case 'sky':
      default:
        return styles.accentSky;
    }
  };

  const getSparklineStroke = () => {
    switch (accentColor) {
      case 'emerald':
        return '#10b981';
      case 'amber':
        return '#fbbf24';
      case 'indigo':
        return '#818cf8';
      case 'sky':
      default:
        return '#38bdf8';
    }
  };

  return (
    <div
      className={`${styles.card} ${getAccentClass()}`}
      id={`analytics-card-${id}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {/* Top Header Row */}
      <div className={styles.topRow}>
        <div className={styles.titleInfo}>
          <span className={styles.cardTitle}>{title}</span>
        </div>
        <div className={styles.iconBadge}>
          <Icon className={styles.icon} />
        </div>
      </div>

      {/* Main Metric Value & Sparkline */}
      <div className={styles.metricRow}>
        <div className={styles.valueGroup}>
          <span className={styles.cardValue}>{value}</span>
          {subValue && <span className={styles.subValue}>{subValue}</span>}
        </div>

        {/* Micro Sparkline Curve */}
        <div className={styles.sparklineBox}>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className={styles.sparklineSvg}
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke={getSparklineStroke()}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        </div>
      </div>

      {/* Footer Trend Row with Positive/Negative Badges */}
      <div className={styles.footerRow}>
        <div
          className={`${styles.trendPill} ${
            isPositive ? styles.trendPositive : styles.trendNegative
          }`}
        >
          {isPositive ? (
            <ArrowUpRight className={styles.trendArrow} />
          ) : (
            <ArrowDownRight className={styles.trendArrow} />
          )}
          <span>{change}</span>
        </div>
        <span className={styles.trendLabel}>{changeLabel}</span>
      </div>
    </div>
  );
}
