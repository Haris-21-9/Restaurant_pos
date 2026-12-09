'use client';

import React, { useState } from 'react';
import { OrderTicketType } from '@/lib/types';
import styles from './EmergencyOverrideModal.module.css';
import { AlertOctagon, X, Zap, ArrowUpCircle, CheckCheck, RefreshCw } from 'lucide-react';

interface EmergencyOverrideModalProps {
  order: OrderTicketType | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitOverride: (action: string, reason: string, orderId?: string) => void;
}

export default function EmergencyOverrideModal({
  order,
  isOpen,
  onClose,
  onSubmitOverride,
}: EmergencyOverrideModalProps) {
  const [selectedAction, setSelectedAction] = useState<string>('expedite');
  const [overrideReason, setOverrideReason] = useState<string>('');

  if (!isOpen) return null;

  const actions = [
    {
      id: 'expedite',
      title: 'Rush / Expedite Pass',
      desc: 'Move ticket to the absolute front of the kitchen display queue.',
      icon: Zap,
    },
    {
      id: 'force-ready',
      title: 'Force Bump to Ready',
      desc: 'Bypass cook time and mark ticket ready for immediate runner dispatch.',
      icon: CheckCheck,
    },
    {
      id: 'station-reassign',
      title: 'Reassign Kitchen Station',
      desc: 'Shift load from overburdened station to backup sauté/grill line.',
      icon: RefreshCw,
    },
    {
      id: 'guest-comp',
      title: 'VIP / Delay Comp Voucher',
      desc: 'Flag order for complimentary beverage or apology dessert credit.',
      icon: ArrowUpCircle,
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitOverride(
      selectedAction,
      overrideReason || 'Manager Emergency Protocol Executed',
      order?.id
    );
    onClose();
  };

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="override-modal-title"
    >
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.titleArea}>
            <AlertOctagon className={styles.headerIcon} />
            <div>
              <div className={styles.modalTitle} id="override-modal-title">
                Manager Emergency Override
              </div>
              <div className={styles.modalSubtitle}>
                Operational Exception Protocol & Priority Routing
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            {order ? (
              <div className={styles.targetCard}>
                <div>
                  <div className={styles.targetInfo}>
                    Target: {order.orderNumber} · {order.tableNumber}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Cashier: {order.cashierName} · Elapsed: {order.elapsedMinutes}m
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-red-400 bg-red-950/60 px-2 py-1 rounded border border-red-500/30">
                  {order.urgency.toUpperCase()}
                </span>
              </div>
            ) : (
              <div className={styles.targetCard}>
                <div>
                  <div className={styles.targetInfo}>
                    Scope: All Overdue Tickets (&gt; 20 min)
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Global kitchen priority override command
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className={styles.label}>Select Operational Action</label>
              <div className={styles.actionsGrid}>
                {actions.map((act) => {
                  const Icon = act.icon;
                  const isActive = selectedAction === act.id;
                  return (
                    <button
                      type="button"
                      key={act.id}
                      className={`${styles.actionTile} ${
                        isActive ? styles.actionTileActive : ''
                      }`}
                      onClick={() => setSelectedAction(act.id)}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="w-4 h-4 text-red-400" />
                        <span className={styles.actionTitle}>{act.title}</span>
                      </div>
                      <span className={styles.actionDesc}>{act.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={styles.label} htmlFor="override-reason-input">
                Supervisor Authorization Note
              </label>
              <textarea
                id="override-reason-input"
                className={styles.inputField}
                rows={3}
                placeholder="E.g. VIP guest arrival, expediting pass order due to ticket reprint delay..."
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn} id="btn-confirm-override">
              Execute Override
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
