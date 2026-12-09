'use client';

import React, { useState } from 'react';
import { TerminalTodo } from '@/lib/types';
import { useTodos } from '@/context/TodoContext';
import styles from './TodoCard.module.css';
import {
  Play,
  Check,
  RotateCcw,
  Trash2,
  User,
  ArrowRight,
  AlertCircle,
  Banknote,
  Clock,
  Layers,
} from 'lucide-react';

interface TodoCardProps {
  todo: TerminalTodo;
}

function formatRelativeTime(isoString: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  } catch {
    return '';
  }
}

export default function TodoCard({ todo }: TodoCardProps) {
  const { updateTodoStatus, deleteTodo } = useTodos();
  const [isActing, setIsActing] = useState(false);

  // Determine amount if present in metadata (COD amount, void total, cash drop)
  const amountVal = Number(
    todo.metadata?.total_cod_held ?? todo.metadata?.amount ?? todo.metadata?.void_amount ?? 0
  );
  const formattedAmount =
    amountVal > 0 ? `Rs. ${amountVal.toLocaleString()}` : null;

  // Category label formatter
  const categoryLabels: Record<string, string> = {
    COD_HANDOVER: 'COD Handover',
    CASH_DROP: 'Cash Drop',
    VOID_AUDIT: 'Void Audit',
    SHIFT_AUDIT: 'Shift Audit',
    STOCK_86_CHECK: "86'd Item",
    PREP_BOTTLENECK: 'Prep Bottleneck',
    UNCLAIMED_DELIVERY: 'Unclaimed Delivery',
    FAILED_DROP: 'Failed Drop',
    TERMINAL_ISSUE: 'Terminal Issue',
    FLOOR_CHECKLIST: 'Floor Checklist',
    CUSTOM_TASK: 'Operational Task',
  };

  const handleStart = async () => {
    setIsActing(true);
    await updateTodoStatus(todo.id, 'in_progress');
    setIsActing(false);
  };

  const handleComplete = async () => {
    setIsActing(true);
    await updateTodoStatus(todo.id, 'completed', 'Floor Manager');
    setIsActing(false);
  };

  const handleReopen = async () => {
    setIsActing(true);
    await updateTodoStatus(todo.id, 'pending');
    setIsActing(false);
  };

  const handleDelete = async () => {
    if (confirm('Delete this operational todo permanently?')) {
      setIsActing(true);
      await deleteTodo(todo.id);
      setIsActing(false);
    }
  };

  const priorityClass =
    todo.priority === 'Urgent'
      ? styles.cardUrgent
      : todo.priority === 'High'
      ? styles.cardHigh
      : todo.priority === 'Medium'
      ? styles.cardMedium
      : styles.cardLow;

  const priorityBadgeClass =
    todo.priority === 'Urgent'
      ? styles.priorityUrgent
      : todo.priority === 'High'
      ? styles.priorityHigh
      : todo.priority === 'Medium'
      ? styles.priorityMedium
      : styles.priorityLow;

  return (
    <div
      className={`${styles.card} ${priorityClass} ${
        todo.status === 'completed' ? styles.cardCompleted : ''
      }`}
    >
      {/* Top Header: Priority badge + Routing tag + Time */}
      <div className={styles.headerRow}>
        <div className={styles.badgeGroup}>
          <span className={`${styles.priorityBadge} ${priorityBadgeClass}`}>
            {todo.priority === 'Urgent' && <span className={styles.pulseDot} />}
            {todo.priority}
          </span>

          <span className={styles.terminalRoute}>
            {todo.source_terminal}
            <ArrowRight size={10} className={styles.routeArrow} />
            {todo.target_terminal}
          </span>
        </div>

        <span className={styles.timeTag}>{formatRelativeTime(todo.created_at)}</span>
      </div>

      {/* Main Title & Description */}
      <div className={styles.titleSection}>
        <h4 className={styles.title}>{todo.title}</h4>
        {todo.description && (
          <p className={styles.description}>{todo.description}</p>
        )}
      </div>

      {/* Highlighted Amount (e.g. COD Cash, Void total) formatted as Rs. X,XXX */}
      {formattedAmount && (
        <div className={styles.amountBanner}>
          <span className={styles.amountLabel}>Pending Settlement:</span>
          <span className={styles.amountValue}>{formattedAmount}</span>
        </div>
      )}

      {/* Meta Row: Category + Reference ID + Assignee */}
      <div className={styles.metaRow}>
        <span className={styles.metaItem}>
          <Layers size={13} />
          {categoryLabels[todo.category] || todo.category}
        </span>

        {todo.reference_id && (
          <span className={styles.referenceBadge}>
            {todo.reference_id}
          </span>
        )}

        {(todo.assigned_to_name || todo.created_by_name) && (
          <span className={styles.metaItem}>
            <User size={13} />
            {todo.assigned_to_name || todo.created_by_name}
          </span>
        )}
      </div>

      {/* Action Buttons based on status */}
      <div className={styles.actionsRow}>
        {todo.status === 'pending' && (
          <>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleStart}
              disabled={isActing}
            >
              <Play size={13} />
              <span>Start Action</span>
            </button>
            <button
              type="button"
              className={styles.btnSuccess}
              onClick={handleComplete}
              disabled={isActing}
            >
              <Check size={14} />
              <span>Mark Done</span>
            </button>
          </>
        )}

        {todo.status === 'in_progress' && (
          <>
            <button
              type="button"
              className={styles.btnSuccess}
              onClick={handleComplete}
              disabled={isActing}
            >
              <Check size={14} />
              <span>Resolve & Audit</span>
            </button>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handleReopen}
              disabled={isActing}
              title="Revert back to pending"
            >
              <RotateCcw size={13} />
            </button>
          </>
        )}

        {todo.status === 'completed' && (
          <>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handleReopen}
              disabled={isActing}
            >
              <RotateCcw size={13} />
              <span>Reopen Task</span>
            </button>
            <button
              type="button"
              className={styles.btnDelete}
              onClick={handleDelete}
              disabled={isActing}
              title="Delete permanently"
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

