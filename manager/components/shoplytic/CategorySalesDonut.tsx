'use client';

import React from 'react';
import { CategoryShare } from './types';
import styles from './CategorySalesDonut.module.css';

interface CategorySalesDonutProps {
  categories: CategoryShare[];
}

export default function CategorySalesDonut({ categories }: CategorySalesDonutProps) {
  const radius = 48;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div className={styles.card} id="shoplytic-category-donut">
      <div className={styles.header}>
        <h2 className={styles.title}>Sales by Category</h2>
        <span className={styles.badge}>Live Volume</span>
      </div>

      {/* Donut SVG Ring */}
      <div className={styles.donutWrapper}>
        <svg viewBox="0 0 120 120" className={styles.donutSvg}>
          {/* Background Ring Track */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
          />

          {/* Slices */}
          {categories.map((cat) => {
            const strokeDasharray = `${(cat.percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
            accumulatedPercent += cat.percentage;

            return (
              <circle
                key={cat.name}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={cat.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            );
          })}
        </svg>

        <div className={styles.donutCenter}>
          <span className={styles.centerValue}>$128.4K</span>
          <span className={styles.centerLabel}>Total Sales</span>
        </div>
      </div>

      {/* Legend list */}
      <div className={styles.categoriesList}>
        {categories.map((cat) => (
          <div key={cat.name} className={styles.categoryRow}>
            <div className={styles.catLeft}>
              <span className={styles.colorDot} style={{ backgroundColor: cat.color }} />
              <span className={styles.catName}>{cat.name}</span>
            </div>
            <div className={styles.catRight}>
              <span className={styles.catAmount}>{cat.amount}</span>
              <span className={styles.catPct}>{cat.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
