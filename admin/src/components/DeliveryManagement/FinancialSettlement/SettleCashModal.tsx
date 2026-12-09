import React, { useState } from 'react';
import { RiderProfile, SettlementType, RiderLedgerSummary } from '../types';
import { formatCurrency } from '../currency';
import { 
  X, 
  Wallet, 
  CheckCircle2, 
  User, 
  ArrowRight, 
  FileText, 
  AlertCircle,
  Receipt
} from 'lucide-react';
import './SettleCashModal.css';

interface SettleCashModalProps {
  rider: RiderProfile;
  ledger?: RiderLedgerSummary | undefined;
  onClose: () => void;
  onConfirmSettlement: (data: {
    rider_id: string;
    rider_name: string;
    cod_cash_collected: number;
    payout_fees_paid: number;
    net_amount_settled: number;
    settlement_type: SettlementType;
    notes: string;
  }) => Promise<void>;
}

export const SettleCashModal: React.FC<SettleCashModalProps> = ({
  rider,
  ledger,
  onClose,
  onConfirmSettlement,
}) => {
  const codHeld = Number(ledger?.codCollectedToday ?? rider.total_cod_held ?? 0);
  const commissionEarned = Number(ledger?.commissionEarnedToday ?? 0);

  const [settlementType, setSettlementType] = useState<SettlementType>('SHIFT_CLOSE');
  const [cashCollectedInput, setCashCollectedInput] = useState<number>(codHeld);
  const [payoutInput, setPayoutInput] = useState<number>(commissionEarned);
  const [notes, setNotes] = useState<string>('Physical cash handover verified at cash desk.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Net amount the rider physically gives to admin: COD cash - commission paid
  const netSettled = Math.max(0, cashCollectedInput - payoutInput);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      await onConfirmSettlement({
        rider_id: rider.rider_id,
        rider_name: rider.name,
        cod_cash_collected: cashCollectedInput,
        payout_fees_paid: payoutInput,
        net_amount_settled: netSettled,
        settlement_type: settlementType,
        notes,
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="settle-cash-modal-overlay" onClick={onClose}>
      <div className="settle-cash-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-title">
            <Wallet size={20} className="header-icon" />
            <div>
              <h3>Settle Rider Cash & Audit Handover</h3>
              <span className="subtitle">
                {rider.name} • Driver ID: {rider.rider_id}
              </span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Settlement Type Selector */}
            <div className="settlement-type-tabs">
              <button
                type="button"
                className={`type-tab ${settlementType === 'SHIFT_CLOSE' ? 'active' : ''}`}
                onClick={() => setSettlementType('SHIFT_CLOSE')}
              >
                <CheckCircle2 size={15} />
                <span>Shift Close Settlement</span>
              </button>

              <button
                type="button"
                className={`type-tab ${settlementType === 'MID_DAY_DROP' ? 'active' : ''}`}
                onClick={() => setSettlementType('MID_DAY_DROP')}
              >
                <Receipt size={15} />
                <span>Mid-Day Cash Drop</span>
              </button>
            </div>

            {/* Calculations Breakdown Card */}
            <div className="audit-calculation-card">
              <div className="calc-row">
                <span className="label">1. Total COD Cash Collected:</span>
                <div className="input-group">
                  <span className="currency-prefix">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={cashCollectedInput}
                    onChange={(e) => setCashCollectedInput(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="calc-row">
                <span className="label">2. Rider Fees / Commission Deducted:</span>
                <div className="input-group">
                  <span className="currency-prefix">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={payoutInput}
                    onChange={(e) => setPayoutInput(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="calc-divider" />

              <div className="calc-row net-row">
                <div className="net-label-col">
                  <strong>Net Cash Handover to Safe:</strong>
                  <span className="hint-text">(Physical cash received into restaurant register)</span>
                </div>
                <strong className="net-amount">{formatCurrency(netSettled)}</strong>
              </div>
            </div>

            {/* Handover Notes */}
            <div className="notes-field-group">
              <label htmlFor="settlement-notes">Audit Note / Verified By:</label>
              <textarea
                id="settlement-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Verified by Admin Haris. Shift closed cleanly."
              />
            </div>

            <div className="security-notice">
              <AlertCircle size={15} className="notice-icon" />
              <span>
                Confirming will record an audit entry in <code>public.rider_settlements</code> and reset this rider's active COD balance to <strong>Rs. 0</strong>.
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="confirm-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Recording Audit...' : 'Confirm Cash Handover'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

