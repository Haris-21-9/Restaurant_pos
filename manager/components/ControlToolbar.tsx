'use client';

import React from 'react';
import styles from './ControlToolbar.module.css';
import { Search, ChevronDown, AlertTriangle, X } from 'lucide-react';

interface ControlToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedTable: string;
  onTableChange: (table: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  tableOptions: string[];
  totalFilteredCount: number;
  totalOrdersCount: number;
  onEmergencyOverrideClick: () => void;
}

export default function ControlToolbar({
  searchQuery,
  onSearchChange,
  selectedTable,
  onTableChange,
  selectedStatus,
  onStatusChange,
  tableOptions,
  totalFilteredCount,
  totalOrdersCount,
  onEmergencyOverrideClick,
}: ControlToolbarProps) {
  return (
    <div className={styles.toolbarContainer} role="toolbar" aria-label="Order filters and manager actions">
      {/* Left side: Real-time search + Filters */}
      <div className={styles.leftControls}>
        {/* Real-time ticket search bar */}
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} />
          <input
            id="ticket-search-input"
            type="text"
            className={styles.searchInput}
            placeholder="Search Order #, Cashier, Item..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search orders"
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns Group */}
        <div className={styles.dropdownGroup}>
          {/* Filter by Table */}
          <div className={styles.filterSelectWrapper}>
            <select
              id="filter-by-table"
              className={styles.filterSelect}
              value={selectedTable}
              onChange={(e) => onTableChange(e.target.value)}
              aria-label="Filter by Table"
            >
              <option value="all">All Tables ({tableOptions.length})</option>
              {tableOptions.map((table) => (
                <option key={table} value={table}>
                  {table}
                </option>
              ))}
            </select>
            <ChevronDown className={styles.filterChevron} />
          </div>

          {/* Filter by Status */}
          <div className={styles.filterSelectWrapper}>
            <select
              id="filter-by-status"
              className={styles.filterSelect}
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              aria-label="Filter by Status"
            >
              <option value="all">All Statuses</option>
              <option value="in_prep">In Preparation</option>
              <option value="ready">Ready Orders</option>
              <option value="delayed">Critical (&gt; 20 min)</option>
              <option value="overridden">Manager Overrides</option>
            </select>
            <ChevronDown className={styles.filterChevron} />
          </div>
        </div>
      </div>

      {/* Right side: Count Badge & Prominent Emergency Override Button */}
      <div className={styles.rightActions}>
        <div className={styles.ticketCountBadge}>
          Showing <strong className="text-slate-100">{totalFilteredCount}</strong> of {totalOrdersCount} active tickets
        </div>

        {/* Prominent Emergency Override Action Button */}
        <button
          id="btn-emergency-override-master"
          type="button"
          className={styles.emergencyOverrideButton}
          onClick={onEmergencyOverrideClick}
          aria-label="Trigger Manager Emergency Override"
        >
          <AlertTriangle className={styles.emergencyIcon} />
          <span>Emergency Override</span>
        </button>
      </div>
    </div>
  );
}
