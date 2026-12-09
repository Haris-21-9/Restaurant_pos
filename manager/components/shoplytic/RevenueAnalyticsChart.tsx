'use client';

import React, { useState } from 'react';
import { RevenueChartPoint } from './types';
import styles from './RevenueAnalyticsChart.module.css';

interface RevenueAnalyticsChartProps {
  data: Record<string, RevenueChartPoint[]>;
  timeframe: string;
  onTimeframeChange: (tf: string) => void;
}

export default function RevenueAnalyticsChart({
  data,
  timeframe,
  onTimeframeChange,
}: RevenueAnalyticsChartProps) {
  const points = data[timeframe] || data.weekly;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 220;
  const padX = 35;
  const padY = 25;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const maxVal = Math.max(...points.map((p) => Math.max(p.revenue, p.target)), 1000);
  const roundedMax = Math.ceil(maxVal / 10000) * 10000;

  const getCoord = (val: number, idx: number) => {
    const x = padX + (idx / (points.length - 1)) * chartW;
    const y = height - padY - (val / roundedMax) * chartH;
    return { x, y };
  };

  const generateCurvedPath = (vals: number[]) => {
    const coords = vals.map((v, i) => getCoord(v, i));
    if (coords.length === 0) return '';
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

    let path = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i === 0 ? 0 : i - 1];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return path;
  };

  const revenuePath = generateCurvedPath(points.map((p) => p.revenue));
  const targetPath = generateCurvedPath(points.map((p) => p.target));

  const firstX = getCoord(0, 0).x;
  const lastX = getCoord(0, points.length - 1).x;
  const baseline = height - padY;
  const revenueArea = `${revenuePath} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className={styles.chartCard} id="shoplytic-revenue-chart">
      {/* Header */}
      <div className={styles.chartHeader}>
        <div className={styles.titleArea}>
          <h2 className={styles.title}>Revenue & Sales Overview</h2>
          <span className={styles.subtitle}>Daily gross orders vs target trajectory</span>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.legendBox}>
            <span>
              <span className={styles.legendDotRevenue} /> Actual Revenue
            </span>
            <span>
              <span className={styles.legendDotTarget} /> Target Pace
            </span>
          </div>

          <div className={styles.pillsContainer}>
            {['weekly', 'monthly', 'yearly'].map((tf) => (
              <button
                key={tf}
                type="button"
                className={`${styles.pillBtn} ${timeframe === tf ? styles.pillActive : ''}`}
                onClick={() => onTimeframeChange(tf)}
              >
                {tf.charAt(0).toUpperCase() + tf.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className={styles.canvasWrapper}>
        <svg viewBox={`0 0 ${width} ${height}`} className={styles.svg} preserveAspectRatio="none">
          <defs>
            <linearGradient id="shoplyticAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid Lines */}
          {[0, 0.5, 1].map((pct, idx) => {
            const y = height - padY - pct * chartH;
            return (
              <line
                key={idx}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className={styles.gridLine}
              />
            );
          })}

          {/* Area Fill */}
          <path d={revenueArea} fill="url(#shoplyticAreaGrad)" />

          {/* Target Dashed Line */}
          <path
            d={targetPath}
            fill="none"
            stroke="#818cf8"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.85"
          />

          {/* Revenue Smooth Curve */}
          <path
            d={revenuePath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* X Axis Labels & Hover Nodes */}
          {points.map((pt, i) => {
            const coord = getCoord(pt.revenue, i);
            const isHover = hoveredIdx === i;

            return (
              <g key={pt.label}>
                <text
                  x={coord.x}
                  y={height - 6}
                  textAnchor="middle"
                  className={styles.axisText}
                  fill={isHover ? '#38bdf8' : '#64748b'}
                  fontWeight={isHover ? '700' : '500'}
                >
                  {pt.label}
                </text>

                {/* Target node */}
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r="14"
                  fill="transparent"
                  cursor="pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />

                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isHover ? '5' : '3.5'}
                  fill="#080d1a"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  pointerEvents="none"
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {activePoint && (
          <div className={styles.tooltip}>
            <div className={styles.tooltipTitle}>{activePoint.label} Performance</div>
            <div className={styles.tooltipRow}>
              <span>Revenue:</span>
              <span className={styles.tooltipValRevenue}>
                ${activePoint.revenue.toLocaleString()}
              </span>
            </div>
            <div className={styles.tooltipRow}>
              <span>Target:</span>
              <span className={styles.tooltipValTarget}>
                ${activePoint.target.toLocaleString()}
              </span>
            </div>
            <div className={styles.tooltipRow}>
              <span>Orders:</span>
              <span className="text-slate-200 font-semibold">{activePoint.orders}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
