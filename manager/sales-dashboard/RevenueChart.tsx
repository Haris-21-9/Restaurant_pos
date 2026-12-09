'use client';

import React, { useState } from 'react';
import { RevenueDataPoint, TimeRange } from './types';
import styles from './RevenueChart.module.css';

interface RevenueChartProps {
  data: Record<string, RevenueDataPoint[]>;
  selectedRange: TimeRange;
  onRangeChange: (range: TimeRange) => void;
}

export default function RevenueChart({
  data,
  selectedRange,
  onRangeChange,
}: RevenueChartProps) {
  const points = data[selectedRange] || data['7d'];
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Dimensions of SVG viewBox
  const width = 800;
  const height = 240;
  const paddingX = 40;
  const paddingY = 30;

  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  // Max value calculation
  const maxVal = Math.max(
    ...points.map((p) => Math.max(p.grossSales, p.netProfit)),
    1000
  );
  const roundedMax = Math.ceil(maxVal / 10000) * 10000;

  // Calculate coordinates for points
  const getCoordinates = (val: number, index: number) => {
    const x = paddingX + (index / (points.length - 1)) * chartWidth;
    const y = height - paddingY - (val / roundedMax) * chartHeight;
    return { x, y };
  };

  // Generate smooth SVG Catmull-Rom or Bezier spline
  const generateSplinePath = (values: number[]) => {
    const coords = values.map((v, i) => getCoordinates(v, i));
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

  // Generate filled area under curve
  const generateAreaPath = (splinePath: string, lastX: number, firstX: number) => {
    const baseline = height - paddingY;
    return `${splinePath} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`;
  };

  const grossValues = points.map((p) => p.grossSales);
  const netValues = points.map((p) => p.netProfit);

  const grossPath = generateSplinePath(grossValues);
  const netPath = generateSplinePath(netValues);

  const firstX = getCoordinates(0, 0).x;
  const lastX = getCoordinates(0, points.length - 1).x;

  const grossArea = generateAreaPath(grossPath, lastX, firstX);
  const netArea = generateAreaPath(netPath, lastX, firstX);

  // Active point for tooltip
  const activePoint =
    hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  const totalGrossPeriod = points.reduce((acc, curr) => acc + curr.grossSales, 0);
  const totalNetPeriod = points.reduce((acc, curr) => acc + curr.netProfit, 0);
  const totalDeals = points.reduce((acc, curr) => acc + curr.dealsCount, 0);

  return (
    <div className={styles.chartCard} id="sales-revenue-chart">
      {/* Header with Title, Legends, and Granularity toggles */}
      <div className={styles.chartHeader}>
        <div className={styles.titleArea}>
          <h2 className={styles.chartTitle}>Real-Time Sales & Revenue Trends</h2>
          <span className={styles.chartSubtitle}>
            Cross-platform gross billing vs net profit performance
          </span>
        </div>

        <div className={styles.legendAndToggles}>
          {/* Legend */}
          <div className={styles.legendGroup}>
            <div className={styles.legendItem}>
              <span className={styles.legendDotGross} />
              <span>Gross Sales</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendDotNet} />
              <span>Net Profit</span>
            </div>
          </div>

          {/* Granularity Pills */}
          <div className={styles.granularityPills} role="group" aria-label="Select timeframe">
            {(['7d', '30d', '90d', '1y'] as TimeRange[]).map((range) => (
              <button
                key={range}
                type="button"
                className={`${styles.pillButton} ${
                  selectedRange === range ? styles.pillActive : ''
                }`}
                onClick={() => onRangeChange(range)}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Multi-Line Chart Canvas */}
      <div className={styles.chartCanvasWrapper}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className={styles.svgCanvas}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {[0, 0.33, 0.66, 1].map((pct, idx) => {
            const y = height - paddingY - pct * chartHeight;
            const gridVal = Math.round((pct * roundedMax) / 1000);
            return (
              <g key={idx}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  className={styles.gridLine}
                />
                <text
                  x={paddingX - 10}
                  y={y + 4}
                  textAnchor="end"
                  className={styles.axisLabel}
                >
                  ${gridVal}k
                </text>
              </g>
            );
          })}

          {/* Area Fills */}
          <path d={grossArea} fill="url(#grossGrad)" />
          <path d={netArea} fill="url(#netGrad)" />

          {/* Stroke Lines */}
          <path
            d={grossPath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d={netPath}
            fill="none"
            stroke="#34d399"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* X Axis Labels & Interactive Target Nodes */}
          {points.map((pt, i) => {
            const grossCoord = getCoordinates(pt.grossSales, i);
            const isHovered = hoveredIndex === i;

            return (
              <g key={pt.period}>
                {/* Vertical Guideline on Hover */}
                {isHovered && (
                  <line
                    x1={grossCoord.x}
                    y1={paddingY}
                    x2={grossCoord.x}
                    y2={height - paddingY}
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.8"
                  />
                )}

                {/* X Axis Label */}
                <text
                  x={grossCoord.x}
                  y={height - 8}
                  textAnchor="middle"
                  className={styles.axisLabel}
                  fill={isHovered ? '#38bdf8' : '#64748b'}
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {pt.period}
                </text>

                {/* Invisible hover hotspot */}
                <circle
                  cx={grossCoord.x}
                  cy={grossCoord.y}
                  r="14"
                  fill="transparent"
                  cursor="pointer"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />

                {/* Gross point circle */}
                <circle
                  cx={grossCoord.x}
                  cy={grossCoord.y}
                  r={isHovered ? '6' : '3.5'}
                  fill="#030712"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  pointerEvents="none"
                />
              </g>
            );
          })}
        </svg>

        {/* Floating interactive tooltip */}
        {activePoint && (
          <div className={styles.interactiveTooltip}>
            <div className={styles.tooltipTitle}>{activePoint.dateLabel}</div>
            <div className={styles.tooltipRow}>
              <span>Gross Sales:</span>
              <span className={styles.tooltipValGross}>
                ${activePoint.grossSales.toLocaleString()}
              </span>
            </div>
            <div className={styles.tooltipRow}>
              <span>Net Profit:</span>
              <span className={styles.tooltipValNet}>
                ${activePoint.netProfit.toLocaleString()}
              </span>
            </div>
            <div className={styles.tooltipRow}>
              <span>Deals Closed:</span>
              <span className={styles.tooltipValDeals}>
                {activePoint.dealsCount} deals
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Summary Performance Banner */}
      <div className={styles.bottomStatsRow}>
        <div className={styles.miniStatBox}>
          <span className={styles.miniStatLabel}>Period Gross Volume</span>
          <span className={styles.miniStatValue}>
            ${totalGrossPeriod.toLocaleString()}
          </span>
        </div>
        <div className={styles.miniStatBox}>
          <span className={styles.miniStatLabel}>Period Net Margin</span>
          <span className={styles.miniStatValue}>
            ${totalNetPeriod.toLocaleString()} (
            {Math.round((totalNetPeriod / (totalGrossPeriod || 1)) * 100)}%)
          </span>
        </div>
        <div className={styles.miniStatBox}>
          <span className={styles.miniStatLabel}>Transactions Count</span>
          <span className={styles.miniStatValue}>
            {totalDeals.toLocaleString()} closed deals
          </span>
        </div>
      </div>
    </div>
  );
}
