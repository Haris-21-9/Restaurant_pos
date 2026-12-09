'use client';

import React from 'react';
import styles from './ShoplyticHeader.module.css';
import {
  Search,
  Store,
  ChevronDown,
  Calendar,
  Bell,
  MessageSquare,
  Download
} from 'lucide-react';

interface ShoplyticHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedStore: string;
  onStoreChange: (store: string) => void;
  timeframe: string;
  onTimeframeChange: (timeframe: string) => void;
  onExport?: () => void;
}

export default function ShoplyticHeader({
  searchQuery,
  onSearchChange,
  selectedStore,
  onStoreChange,
  timeframe,
  onTimeframeChange,
  onExport,
}: ShoplyticHeaderProps) {
  return (
    <header className={styles.header} role="banner">
      {/* Left Search Bar */}
      <div className={styles.leftGroup}>
        <div className={styles.searchBox}>
          <Search className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search orders, products, customers, analytics..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            id="shoplytic-global-search"
            aria-label="Search dashboard"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className={styles.rightGroup}>
        {/* Store Switcher */}
        <div className={styles.storeSelectWrapper}>
          <Store className={styles.storeIcon} />
          <select
            className={styles.storeSelect}
            value={selectedStore}
            onChange={(e) => onStoreChange(e.target.value)}
            aria-label="Select store"
            id="shoplytic-store-picker"
          >
            <option value="main">Aura Prime Flagship (US)</option>
            <option value="eu">Europe Hub (Frankfurt)</option>
            <option value="apac">Asia Pacific (Tokyo)</option>
          </select>
          <ChevronDown className={styles.chevron} />
        </div>

        {/* Date Timeframe Filter */}
        <div className={styles.dateSelectWrapper}>
          <Calendar className={styles.calendarIcon} />
          <select
            className={styles.dateSelect}
            value={timeframe}
            onChange={(e) => onTimeframeChange(e.target.value)}
            aria-label="Select timeframe"
            id="shoplytic-timeframe-picker"
          >
            <option value="weekly">Last 7 Days</option>
            <option value="monthly">This Month</option>
            <option value="yearly">Year to Date (2026)</option>
          </select>
          <ChevronDown className={styles.chevron} />
        </div>

        {/* Notification Bell */}
        <button
          type="button"
          className={styles.actionBtn}
          title="Notifications"
          onClick={() => alert('Notifications: 3 new store orders received')}
        >
          <Bell className="w-4 h-4" />
          <span className={styles.unreadDot} />
        </button>

        {/* Messages */}
        <button
          type="button"
          className={styles.actionBtn}
          title="Messages"
          onClick={() => alert('Support inbox: No pending customer tickets')}
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        {/* Export CTA Button */}
        <button
          type="button"
          className={styles.exportBtn}
          onClick={() => {
            if (onExport) onExport();
            else alert('Exporting store analytics report (CSV)');
          }}
          id="btn-export-shoplytic"
        >
          <Download className="w-4 h-4" />
          <span>Export Data</span>
        </button>
      </div>
    </header>
  );
}
