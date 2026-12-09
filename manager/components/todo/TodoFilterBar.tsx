'use client';

import React from 'react';
import { useTodos } from '@/context/TodoContext';
import styles from './TodoFilterBar.module.css';
import { Search, Plus, RotateCcw } from 'lucide-react';

interface TodoFilterBarProps {
  onOpenCreateModal: () => void;
}

export default function TodoFilterBar({ onOpenCreateModal }: TodoFilterBarProps) {
  const {
    searchQuery,
    setSearchQuery,
    filterCategory,
    setFilterCategory,
    filterPriority,
    setFilterPriority,
    filterSource,
    setFilterSource,
    filteredTodos,
  } = useTodos();

  const isFiltered =
    filterCategory !== 'all' ||
    filterPriority !== 'all' ||
    filterSource !== 'all' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterCategory('all');
    setFilterPriority('all');
    setFilterSource('all');
  };

  return (
    <div className={styles.filterContainer}>
      <div className={styles.topRow}>
        {/* Search Input */}
        <div className={styles.searchBox}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search todos by title, staff, order #, or terminal..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Action Button: Dispatch Cross-Terminal Task */}
        <div className={styles.actionButtons}>
          <button
            type="button"
            className={styles.createBtn}
            onClick={onOpenCreateModal}
          >
            <Plus size={18} />
            <span>+ Dispatch Task</span>
          </button>
        </div>
      </div>

      <div className={styles.filterControls}>
        {/* Category Filter */}
        <div className={styles.selectGroup}>
          <span className={styles.selectLabel}>Category:</span>
          <select
            className={styles.filterSelect}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="COD_HANDOVER">COD Handover</option>
            <option value="CASH_DROP">Cash Drop</option>
            <option value="VOID_AUDIT">Void Audit</option>
            <option value="SHIFT_AUDIT">Shift / Attendance</option>
            <option value="STOCK_86_CHECK">86'd Stock Check</option>
            <option value="PREP_BOTTLENECK">Prep Bottleneck</option>
            <option value="UNCLAIMED_DELIVERY">Unclaimed Delivery</option>
            <option value="TERMINAL_ISSUE">Terminal Issue</option>
            <option value="FLOOR_CHECKLIST">Floor Checklist</option>
            <option value="CUSTOM_TASK">Custom Task</option>
          </select>
        </div>

        {/* Priority Filter */}
        <div className={styles.selectGroup}>
          <span className={styles.selectLabel}>Priority:</span>
          <select
            className={styles.filterSelect}
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Source Terminal Filter */}
        <div className={styles.selectGroup}>
          <span className={styles.selectLabel}>Source:</span>
          <select
            className={styles.filterSelect}
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
          >
            <option value="all">All Terminals</option>
            <option value="DELIVERY">Delivery</option>
            <option value="POS">POS</option>
            <option value="KITCHEN">Kitchen</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="SYSTEM">System</option>
          </select>
        </div>

        {/* Reset button if active filters */}
        {isFiltered && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={handleResetFilters}
          >
            <RotateCcw size={14} />
            <span>Clear Filters</span>
          </button>
        )}

        <div className={styles.activeFilterBadge}>
          Showing {filteredTodos.length} task{filteredTodos.length === 1 ? '' : 's'}
        </div>
      </div>
    </div>
  );
}

