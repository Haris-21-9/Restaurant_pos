'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { HourlySalesPoint } from '@/lib/analyticsData';
import { useSettings } from '@/context/SettingsContext';
import styles from './SalesTrendChart.module.css';
import { Flame, TrendingUp, Monitor } from 'lucide-react';

interface SalesTrendChartProps {
  data: HourlySalesPoint[];
}

type TerminalFilter = 'all' | 'terminal1' | 'terminal2' | 'terminal3';

export default function SalesTrendChart({ data }: SalesTrendChartProps) {
  const { settings } = useSettings();
  const posName = settings.pos_brand_name || 'POS';
  const [activeFilter, setActiveFilter] = useState<TerminalFilter>('all');

  // Custom sleek tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload as HourlySalesPoint;
      return (
        <div className={styles.tooltipBox}>
          <div className={styles.tooltipHeader}>
            <span className={styles.tooltipTime}>{label}</span>
            {point.isPeak && (
              <span className={styles.peakPill}>
                <Flame className="w-3 h-3 text-amber-400" />
                {point.peakLabel}
              </span>
            )}
          </div>

          <div className={styles.tooltipTotal}>
            <span className={styles.totalLabel}>Total Hourly Volume:</span>
            <span className={styles.totalValue}>Rs. {point.totalSales.toLocaleString()}</span>
          </div>

          <div className={styles.tooltipOrdersCount}>
            {point.ordersCount} tickets processed
          </div>

          <div className={styles.terminalBreakdown}>
            <div className={styles.termRow}>
              <div className={styles.termLeft}>
                <span className={`${styles.swatch} ${styles.swatchSky}`} />
                <span>Front POS (Dining):</span>
              </div>
              <span className={styles.termVal}>Rs. {point.terminal1.toLocaleString()}</span>
            </div>

            <div className={styles.termRow}>
              <div className={styles.termLeft}>
                <span className={`${styles.swatch} ${styles.swatchIndigo}`} />
                <span>Bar & Lounge POS:</span>
              </div>
              <span className={styles.termVal}>Rs. {point.terminal2.toLocaleString()}</span>
            </div>

            <div className={styles.termRow}>
              <div className={styles.termLeft}>
                <span className={`${styles.swatch} ${styles.swatchEmerald}`} />
                <span>Takeout & Online:</span>
              </div>
              <span className={styles.termVal}>Rs. {point.terminal3.toLocaleString()}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Dynamic telemetry calculations
  const peakPoint = data.reduce(
    (max, d) => (d.totalSales > (max?.totalSales || 0) ? d : max),
    data[0]
  );
  const term1Total = data.reduce((sum, d) => sum + d.terminal1, 0);
  const term2Total = data.reduce((sum, d) => sum + d.terminal2, 0);
  const term3Total = data.reduce((sum, d) => sum + d.terminal3, 0);

  let topTerminalName = `Front ${posName}`;
  let topTerminalSales = term1Total;
  if (term2Total > topTerminalSales) {
    topTerminalName = `Bar ${posName}`;
    topTerminalSales = term2Total;
  }
  if (term3Total > topTerminalSales) {
    topTerminalName = `Takeout ${posName}`;
    topTerminalSales = term3Total;
  }

  const lunchPoints = data.filter((d) => ['11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM'].includes(d.hour));
  const lunchPeak = lunchPoints.reduce(
    (max, d) => (d.totalSales > (max?.totalSales || 0) ? d : max),
    lunchPoints[0]
  );

  return (
    <div className={styles.chartCard} id="sales-trend-chart">
      {/* Top Header */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.titleRow}>
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <h2 className={styles.title}>Hourly Sales Volume & Peak Orders</h2>
            <span className={styles.liveBadge}>All Terminals</span>
          </div>
          <p className={styles.subtitle}>
            Real-time cashier velocity across Terminal 1 (Dining), Terminal 2 (Bar), & Terminal 3 ({posName})
          </p>
        </div>

        {/* Filter Pills */}
        <div className={styles.filterPills}>
          <button
            type="button"
            className={`${styles.filterBtn} ${activeFilter === 'all' ? styles.filterActive : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            All Terminals
          </button>
          <button
            type="button"
            className={`${styles.filterBtn} ${activeFilter === 'terminal1' ? styles.filterActive : ''}`}
            onClick={() => setActiveFilter('terminal1')}
          >
            Front {posName}
          </button>
          <button
            type="button"
            className={`${styles.filterBtn} ${activeFilter === 'terminal2' ? styles.filterActive : ''}`}
            onClick={() => setActiveFilter('terminal2')}
          >
            Bar {posName}
          </button>
          <button
            type="button"
            className={`${styles.filterBtn} ${activeFilter === 'terminal3' ? styles.filterActive : ''}`}
            onClick={() => setActiveFilter('terminal3')}
          >
            Takeout {posName}
          </button>
        </div>
      </div>

      {/* Dynamic Telemetry Indicators */}
      <div className={styles.telemetryRow}>
        <div className={styles.telemetryPill}>
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span>
            Peak Velocity:{' '}
            <strong>
              {peakPoint && peakPoint.totalSales > 0
                ? `${peakPoint.hour} (Rs. ${peakPoint.totalSales.toLocaleString()}/hr)`
                : 'No volume recorded'}
            </strong>
          </span>
        </div>
        <div className={styles.telemetryPill}>
          <Monitor className="w-3.5 h-3.5 text-sky-400" />
          <span>
            Top Terminal:{' '}
            <strong>
              {topTerminalSales > 0
                ? `${topTerminalName} (Rs. ${topTerminalSales.toLocaleString()} total)`
                : 'Terminal 1 (Rs. 0.00)'}
            </strong>
          </span>
        </div>
        <div className={styles.telemetryPill}>
          <span className="text-emerald-400 font-bold">•</span>
          <span>
            Lunch Rush Peak:{' '}
            <strong>
              {lunchPeak && lunchPeak.totalSales > 0
                ? `${lunchPeak.hour} (Rs. ${lunchPeak.totalSales.toLocaleString()}/hr)`
                : 'None recorded'}
            </strong>
          </span>
        </div>
      </div>

      {/* Recharts Area Container */}
      <div className={styles.rechartsContainer}>
        <ResponsiveContainer width="100%" height={290}>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <defs>
              {/* Sky Blue Gradient */}
              <linearGradient id="gradientSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
              </linearGradient>

              {/* Indigo Purple Gradient */}
              <linearGradient id="gradientIndigo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#818cf8" stopOpacity={0.0} />
              </linearGradient>

              {/* Emerald Green Gradient */}
              <linearGradient id="gradientEmerald" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />

            <XAxis
              dataKey="hour"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.08)' }}
            />

            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.08)' }}
              tickFormatter={(v) => `Rs. ${v}`}
            />

            <Tooltip content={<CustomTooltip />} />

            <Legend
              wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }}
              iconType="circle"
            />

            {(activeFilter === 'all' || activeFilter === 'terminal1') && (
              <Area
                type="monotone"
                dataKey="terminal1"
                name="Front POS (Dining)"
                stroke="#38bdf8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#gradientSky)"
                stackId={activeFilter === 'all' ? '1' : undefined}
              />
            )}

            {(activeFilter === 'all' || activeFilter === 'terminal2') && (
              <Area
                type="monotone"
                dataKey="terminal2"
                name="Bar & Lounge POS"
                stroke="#818cf8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#gradientIndigo)"
                stackId={activeFilter === 'all' ? '1' : undefined}
              />
            )}

            {(activeFilter === 'all' || activeFilter === 'terminal3') && (
              <Area
                type="monotone"
                dataKey="terminal3"
                name="Takeout & Online POS"
                stroke="#34d399"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#gradientEmerald)"
                stackId={activeFilter === 'all' ? '1' : undefined}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
