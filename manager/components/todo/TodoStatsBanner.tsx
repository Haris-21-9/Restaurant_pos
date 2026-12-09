'use client';

import React from 'react';
import { useTodos } from '@/context/TodoContext';
import styles from './TodoStatsBanner.module.css';
import { Clock, AlertTriangle, Banknote, CheckCircle2 } from 'lucide-react';

export default function TodoStatsBanner() {
  const { stats } = useTodos();

  const formattedCod = `Rs. ${stats.totalCodHeld.toLocaleString()}`;
  const completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 100;

  return (
    <div className={styles.statsGrid}>
      {/* 1. Pending Dispatches */}
      <div className={`${styles.statCard} ${styles.statCardPending}`}>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Pending Action</span>
          <span className={styles.statValue}>{stats.pending}</span>
          <span className={styles.statSubtext}>
            {stats.inProgress} currently in-progress
          </span>
        </div>
        <div className={`${styles.iconWrapper} ${styles.iconPending}`}>
          <Clock size={22} />
        </div>
      </div>

      {/* 2. Urgent / Critical Action */}
      <div className={`${styles.statCard} ${styles.statCardUrgent}`}>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Urgent Priority</span>
          <span className={styles.statValue}>{stats.urgent}</span>
          <span className={styles.statSubtext}>
            {stats.urgent > 0 ? (
              <>
                <span className={styles.pulseDot} /> Immediate action required
              </>
            ) : (
              'All urgent items resolved'
            )}
          </span>
        </div>
        <div className={`${styles.iconWrapper} ${styles.iconUrgent}`}>
          <AlertTriangle size={22} />
        </div>
      </div>

      {/* 3. Rider COD Cash to Settle */}
      <div className={`${styles.statCard} ${styles.statCardCod}`}>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Rider COD to Collect</span>
          <span className={styles.statValue}>{formattedCod}</span>
          <span className={styles.statSubtext}>Unsettled delivery cash</span>
        </div>
        <div className={`${styles.iconWrapper} ${styles.iconCod}`}>
          <Banknote size={22} />
        </div>
      </div>

      {/* 4. Cross-Terminal Completion Rate */}
      <div className={`${styles.statCard} ${styles.statCardProgress}`}>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Resolution Rate</span>
          <span className={styles.statValue}>{completionRate}%</span>
          <span className={styles.statSubtext}>
            {stats.completed} of {stats.total} tasks resolved
          </span>
        </div>
        <div className={`${styles.iconWrapper} ${styles.iconProgress}`}>
          <CheckCircle2 size={22} />
        </div>
      </div>
    </div>
  );
}

