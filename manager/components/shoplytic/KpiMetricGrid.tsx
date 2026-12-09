'use client';

import React from 'react';
import { ShoplyticKpi } from './types';
import styles from './KpiMetricGrid.module.css';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Target
} from 'lucide-react';

interface KpiMetricGridProps {
  metrics: ShoplyticKpi[];
}

export default function KpiMetricGrid({ metrics }: KpiMetricGridProps) {
  const getIcon = (id: string) => {
    switch (id) {
      case 'total-revenue':
        return { icon: DollarSign, bg: 'rgba(2, 132, 199, 0.15)', color: '#38bdf8' };
      case 'total-orders':
        return { icon: ShoppingBag, bg: 'rgba(16, 185, 129, 0.15)', color: '#34d399' };
      case 'avg-order-value':
        return { icon: CreditCard, bg: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' };
      default:
        return { icon: Target, bg: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' };
    }
  };

  const generateSparkline = (data: number[]) => {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const width = 76;
    const height = 28;

    const points = data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return `M ${points.join(' L ')}`;
  };

  return (
    <div className={styles.grid}>
      {metrics.map((kpi) => {
        const iconConfig = getIcon(kpi.id);
        const Icon = iconConfig.icon;
        const sparklinePath = generateSparkline(kpi.sparkline);

        return (
          <div key={kpi.id} className={styles.card} id={`shoplytic-kpi-${kpi.id}`}>
            <div className={styles.cardTop}>
              <span className={styles.cardTitle}>{kpi.title}</span>
              <div
                className={styles.iconWrapper}
                style={{ backgroundColor: iconConfig.bg, color: iconConfig.color }}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className={styles.cardMid}>
              <span className={styles.cardValue}>{kpi.value}</span>
              <div className={styles.sparklineBox}>
                <svg viewBox="0 0 76 28" className="w-full h-full overflow-visible">
                  <path
                    d={sparklinePath}
                    fill="none"
                    stroke={iconConfig.color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            <div className={styles.cardBottom}>
              <div
                className={`${styles.changeBadge} ${
                  kpi.isPositive ? styles.badgePositive : styles.badgeNegative
                }`}
              >
                {kpi.isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>{kpi.change}</span>
              </div>
              <span className={styles.comparisonText}>{kpi.comparisonText}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
