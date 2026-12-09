'use client';

import React from 'react';
import styles from './MetricCard.module.css';
import { ArrowUpRight } from 'lucide-react';

export type MetricType = 'active-orders' | 'ready-orders' | 'active-staff';

interface MetricCardProps {
  type: MetricType;
  title: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  breakdownText: string;
  tagText?: string;
  onClick?: () => void;
}

export default function MetricCard({
  type,
  title,
  value,
  icon: Icon,
  breakdownText,
  tagText = 'Live Stream',
  onClick,
}: MetricCardProps) {
  const getVariantClass = () => {
    switch (type) {
      case 'active-orders':
        return {
          card: styles.cardActiveOrders,
          icon: styles.iconActiveOrders,
          dot: styles.criticalDot,
        };
      case 'ready-orders':
        return {
          card: styles.cardReadyOrders,
          icon: styles.iconReadyOrders,
          dot: styles.readyDot,
        };
      case 'active-staff':
        return {
          card: styles.cardActiveStaff,
          icon: styles.iconActiveStaff,
          dot: styles.staffDot,
        };
    }
  };

  const variant = getVariantClass();

  return (
    <div
      className={`${styles.cardContainer} ${variant.card}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      id={`metric-${type}`}
    >
      <div className={styles.topRow}>
        <div className={styles.titleArea}>
          <span className={styles.cardLabel}>{title}</span>
          <span className={styles.cardValue}>{value}</span>
        </div>
        <div className={`${styles.iconWrapper} ${variant.icon}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className={styles.bottomRow}>
        <div className={styles.statusBreakdown}>
          <span className={variant.dot} />
          <span>{breakdownText}</span>
        </div>
        <div className={styles.trendTag}>
          <span>{tagText}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}
