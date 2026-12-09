'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { RecentSaleTransaction, TransactionStatus } from './types';
import styles from './RecentSalesTable.module.css';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertCircle
} from 'lucide-react';

interface RecentSalesTableProps {
  transactions: RecentSaleTransaction[];
}

export default function RecentSalesTable({ transactions }: RecentSalesTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortField, setSortField] = useState<'amount' | 'date'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Filter transactions
  const filteredData = useMemo(() => {
    return transactions.filter((tx) => {
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = tx.customerName.toLowerCase().includes(query);
        const matchesCompany = tx.companyName.toLowerCase().includes(query);
        const matchesInvoice = tx.invoiceNumber.toLowerCase().includes(query);
        const matchesProduct = tx.productName.toLowerCase().includes(query);
        if (!matchesName && !matchesCompany && !matchesInvoice && !matchesProduct) {
          return false;
        }
      }

      // Status filter
      if (selectedStatus !== 'all' && tx.status !== selectedStatus) {
        return false;
      }

      return true;
    });
  }, [transactions, searchQuery, selectedStatus]);

  // Sort transactions
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      if (sortField === 'amount') {
        return sortOrder === 'asc' ? a.amount - b.amount : b.amount - a.amount;
      } else {
        return sortOrder === 'asc'
          ? new Date(a.date).getTime() - new Date(b.date).getTime()
          : new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });
  }, [filteredData, sortField, sortOrder]);

  // Paginate transactions
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const toggleSort = (field: 'amount' | 'date') => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getStatusChip = (status: TransactionStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className={`${styles.statusChip} ${styles.statusCompleted}`}>
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case 'pending':
        return (
          <span className={`${styles.statusChip} ${styles.statusPending}`}>
            <Clock className="w-3 h-3" />
            Pending
          </span>
        );
      case 'processing':
        return (
          <span className={`${styles.statusChip} ${styles.statusProcessing}`}>
            <RotateCcw className="w-3 h-3" />
            Processing
          </span>
        );
      case 'refunded':
        return (
          <span className={`${styles.statusChip} ${styles.statusRefunded}`}>
            <AlertCircle className="w-3 h-3" />
            Refunded
          </span>
        );
    }
  };

  return (
    <div className={styles.tableCard} id="sales-recent-transactions">
      {/* Header & Controls */}
      <div className={styles.tableHeader}>
        <div className={styles.titleArea}>
          <h2 className={styles.tableTitle}>Recent Closed Deals & Transactions</h2>
          <span className={styles.tableSubtitle}>
            Verified pipeline execution and payment reconciliation
          </span>
        </div>

        <div className={styles.controlsRow}>
          {/* Search Box */}
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} />
            <input
              id="deals-search-input"
              type="text"
              placeholder="Search customer, company, invoice..."
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Search deals"
            />
          </div>

          {/* Status Chips Filter */}
          <div className={styles.statusChips} role="group" aria-label="Filter by status">
            {['all', 'completed', 'pending', 'processing', 'refunded'].map((status) => (
              <button
                key={status}
                type="button"
                className={`${styles.chipButton} ${
                  selectedStatus === status ? styles.chipActive : ''
                }`}
                onClick={() => {
                  setSelectedStatus(status);
                  setCurrentPage(1);
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Invoice #</th>
              <th className={styles.th}>Customer & Company</th>
              <th className={styles.th}>Product & Plan</th>
              <th
                className={`${styles.th} ${styles.thSortable}`}
                onClick={() => toggleSort('date')}
              >
                Date & Time
                <ArrowUpDown className="w-3 h-3 inline ml-1.5 opacity-70" />
              </th>
              <th
                className={`${styles.th} ${styles.thSortable}`}
                onClick={() => toggleSort('amount')}
              >
                Amount
                <ArrowUpDown className="w-3 h-3 inline ml-1.5 opacity-70" />
              </th>
              <th className={styles.th}>Method</th>
              <th className={styles.th}>Status</th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? (
              paginatedData.map((tx) => (
                <tr key={tx.id} className={styles.tr}>
                  <td className={styles.td}>
                    <span className={styles.invoiceNum}>{tx.invoiceNumber}</span>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.customerGroup}>
                      <Image
                        src={tx.avatar}
                        alt={tx.customerName}
                        width={34}
                        height={34}
                        className={styles.avatar}
                        style={{ width: 'auto', height: 'auto' }}
                      />
                      <div className={styles.customerInfo}>
                        <span className={styles.customerName}>{tx.customerName}</span>
                        <span className={styles.companyName}>{tx.companyName}</span>
                      </div>
                    </div>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.productName}>{tx.productName}</span>
                    <span className={styles.categoryTag}>{tx.category}</span>
                  </td>
                  <td className={`${styles.td} ${styles.dateCol}`}>{tx.date}</td>
                  <td className={`${styles.td} ${styles.amount}`}>{tx.amountFormatted}</td>
                  <td className={`${styles.td} ${styles.paymentMethod}`}>{tx.paymentMethod}</td>
                  <td className={styles.td}>{getStatusChip(tx.status)}</td>
                  <td className={styles.td}>
                    <button
                      type="button"
                      className={styles.actionButton}
                      onClick={() => alert(`Viewing invoice ${tx.invoiceNumber} for ${tx.customerName} (${tx.amountFormatted})`)}
                      title="View deal record"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className={styles.emptyState}>
                  No transactions found matching your criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className={styles.tableFooter}>
        <div className={styles.paginationInfo}>
          Showing{' '}
          <strong className="text-slate-100">
            {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
          </strong>{' '}
          to{' '}
          <strong className="text-slate-100">
            {Math.min(currentPage * pageSize, sortedData.length)}
          </strong>{' '}
          of {sortedData.length} total deals
        </div>

        <div className={styles.paginationButtons}>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          <span className="text-xs text-slate-400 px-2 font-mono">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
