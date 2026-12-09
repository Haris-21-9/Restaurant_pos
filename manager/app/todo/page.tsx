'use client';

import React, { useState } from 'react';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import TodoStatsBanner from '@/components/todo/TodoStatsBanner';
import TodoFilterBar from '@/components/todo/TodoFilterBar';
import TodoKanbanBoard from '@/components/todo/TodoKanbanBoard';
import TodoCreateModal from '@/components/todo/TodoCreateModal';
import { useTodos } from '@/context/TodoContext';
import styles from './page.module.css';
import { RefreshCw } from 'lucide-react';

export default function OperationalTodoPage() {
  const { refreshTodos, isLoading } = useTodos();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshTodos();
    setTimeout(() => setIsRefreshing(false), 400);
  };

  return (
    <ManagerLayoutShell activeNavTab="todos">
      <main className={styles.pageWrapper}>
        {/* Page Top Header */}
        <div className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.titleRow}>
              <h1 className={styles.pageTitle}>Operational Todos</h1>
              <div className={styles.liveTag}>
                <span className={styles.liveDot} />
                Real-Time Sync
              </div>
            </div>
            <p className={styles.pageSubtitle}>
              Cross-terminal tasks, cash-on-delivery reconciliations, and staff audit checklists.
            </p>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={handleManualRefresh}
              disabled={isRefreshing || isLoading}
              title="Refresh todos from database"
            >
              <RefreshCw
                size={15}
                className={isRefreshing || isLoading ? styles.spin : ''}
              />
              <span>{isRefreshing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        </div>

        {/* 1. Live Stats Banner */}
        <TodoStatsBanner />

        {/* 2. Filter Bar with Dispatch Trigger */}
        <TodoFilterBar onOpenCreateModal={() => setIsCreateModalOpen(true)} />

        {/* 3. Kanban Board: Pending, In Progress, Completed */}
        <div className={styles.contentArea}>
          <TodoKanbanBoard />
        </div>

        {/* 4. Dispatch Task Modal Dialog */}
        <TodoCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      </main>
    </ManagerLayoutShell>
  );
}

