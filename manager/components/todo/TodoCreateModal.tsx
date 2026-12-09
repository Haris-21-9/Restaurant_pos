'use client';

import React, { useState } from 'react';
import { useTodos } from '@/context/TodoContext';
import {
  TerminalTodoCategory,
  TerminalTodoPriority,
  TerminalTarget,
} from '@/lib/types';
import styles from './TodoCreateModal.module.css';
import { X, Send } from 'lucide-react';

interface TodoCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TodoCreateModal({
  isOpen,
  onClose,
}: TodoCreateModalProps) {
  const { createTodo } = useTodos();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TerminalTodoCategory>('CUSTOM_TASK');
  const [priority, setPriority] = useState<TerminalTodoPriority>('Medium');
  const [targetTerminal, setTargetTerminal] = useState<TerminalTarget>('MANAGER');
  const [referenceId, setReferenceId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a task title.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const metadata: Record<string, any> = {};
      if (amount && !isNaN(Number(amount))) {
        metadata.amount = Number(amount);
      }

      const success = await createTodo({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        priority,
        target_terminal: targetTerminal,
        source_terminal: 'MANAGER',
        reference_id: referenceId.trim() || undefined,
        assigned_to_name: assignedTo.trim() || undefined,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      });

      if (success) {
        setTitle('');
        setDescription('');
        setCategory('CUSTOM_TASK');
        setPriority('Medium');
        setTargetTerminal('MANAGER');
        setReferenceId('');
        setAssignedTo('');
        setAmount('');
        onClose();
      } else {
        setErrorMsg('Failed to dispatch task. Please verify your connection.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>Dispatch Operational Task</h3>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className={styles.modalBody}>
          {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

          {/* Task Title */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Task Title <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              placeholder="e.g., Audit Voided Truffle Fries, Collect COD from Rider Bilal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Category & Priority */}
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Category</label>
              <select
                className={styles.select}
                value={category}
                onChange={(e) => setCategory(e.target.value as TerminalTodoCategory)}
              >
                <option value="CUSTOM_TASK">Custom Operational Task</option>
                <option value="COD_HANDOVER">COD Handover</option>
                <option value="CASH_DROP">Cash Drop</option>
                <option value="VOID_AUDIT">Void Audit</option>
                <option value="SHIFT_AUDIT">Shift / Attendance</option>
                <option value="STOCK_86_CHECK">86'd Stock Check</option>
                <option value="PREP_BOTTLENECK">Prep Bottleneck</option>
                <option value="UNCLAIMED_DELIVERY">Unclaimed Delivery</option>
                <option value="TERMINAL_ISSUE">Terminal Issue</option>
                <option value="FLOOR_CHECKLIST">Floor Checklist</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Priority</label>
              <select
                className={styles.select}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TerminalTodoPriority)}
              >
                <option value="Urgent">Urgent (Immediate Alarm)</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          {/* Target Terminal & Reference ID */}
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Target Terminal</label>
              <select
                className={styles.select}
                value={targetTerminal}
                onChange={(e) => setTargetTerminal(e.target.value as TerminalTarget)}
              >
                <option value="MANAGER">Manager Floor Terminal</option>
                <option value="ALL">All Terminals (Broadcast)</option>
                <option value="POS">Front Counter POS</option>
                <option value="KITCHEN">Kitchen KDS</option>
                <option value="DELIVERY">Delivery Fleet</option>
                <option value="ADMIN">Admin Portal</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Reference ID (Optional)</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g., #ORD-1095, Rider UUID, Station"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
              />
            </div>
          </div>

          {/* Assigned Staff & Amount */}
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Assign Staff (Optional)</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g., Head Chef Marco, Server Chen"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Amount (Rs. if applicable)</label>
              <input
                type="number"
                className={styles.input}
                placeholder="e.g., 5090"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          {/* Description */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Description / Instructions</label>
            <textarea
              className={styles.textarea}
              placeholder="Provide context, required actions, or auditing notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Footer inside modal */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              <Send size={15} />
              <span>{isSubmitting ? 'Dispatching...' : 'Dispatch Todo'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

