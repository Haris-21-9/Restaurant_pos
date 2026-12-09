'use client';

import React from 'react';
import { TerminalTodo, TerminalTodoStatus } from '@/lib/types';
import TodoCard from './TodoCard';
import styles from './TodoKanbanColumn.module.css';
import { Clock, PlayCircle, CheckCircle2, Inbox } from 'lucide-react';

interface TodoKanbanColumnProps {
  status: TerminalTodoStatus;
  title: string;
  todos: TerminalTodo[];
}

export default function TodoKanbanColumn({
  status,
  title,
  todos,
}: TodoKanbanColumnProps) {
  const icon =
    status === 'pending' ? (
      <div className={`${styles.columnIcon} ${styles.iconPending}`}>
        <Clock size={16} />
      </div>
    ) : status === 'in_progress' ? (
      <div className={`${styles.columnIcon} ${styles.iconInProgress}`}>
        <PlayCircle size={16} />
      </div>
    ) : (
      <div className={`${styles.columnIcon} ${styles.iconCompleted}`}>
        <CheckCircle2 size={16} />
      </div>
    );

  return (
    <div className={styles.column}>
      {/* Column Header */}
      <div className={styles.columnHeader}>
        <div className={styles.headerLeft}>
          {icon}
          <h3 className={styles.columnTitle}>{title}</h3>
        </div>
        <span className={styles.countPill}>{todos.length}</span>
      </div>

      {/* Cards Scrollable Container */}
      <div className={styles.cardsContainer}>
        {todos.length === 0 ? (
          <div className={styles.emptyState}>
            <Inbox size={36} className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>No tasks in this lane</p>
            <p className={styles.emptySubtitle}>
              {status === 'pending'
                ? 'All incoming cross-terminal tasks have been actioned.'
                : status === 'in_progress'
                ? 'No tasks are currently being worked on.'
                : 'Completed and audited tasks will appear here.'}
            </p>
          </div>
        ) : (
          todos.map((todo) => <TodoCard key={todo.id} todo={todo} />)
        )}
      </div>
    </div>
  );
}

