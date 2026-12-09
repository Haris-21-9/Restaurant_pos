import React, { useState } from 'react';
import { DeliveryTicket, RiderProfile } from '../types';
import { formatCurrency } from '../currency';
import { 
  X, 
  RefreshCw, 
  User, 
  MapPin, 
  Radio, 
  Bike, 
  Car, 
  AlertTriangle,
  Undo2
} from 'lucide-react';
import './ReassignOrderModal.css';

interface ReassignOrderModalProps {
  ticket: DeliveryTicket;
  riders: RiderProfile[];
  onClose: () => void;
  onConfirmReassign: (ticket: DeliveryTicket, newRider: RiderProfile, reason: string) => Promise<void>;
  onRecallToPool: (ticket: DeliveryTicket) => Promise<void>;
}

export const ReassignOrderModal: React.FC<ReassignOrderModalProps> = ({
  ticket,
  riders,
  onClose,
  onConfirmReassign,
  onRecallToPool,
}) => {
  const [selectedRiderId, setSelectedRiderId] = useState<string>('');
  const [reason, setReason] = useState<string>('Operational fleet re-dispatch');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter riders who are not the current assigned rider
  const eligibleRiders = riders.filter((r) => r.rider_id !== ticket.rider_id);

  const selectedRider = riders.find((r) => r.rider_id === selectedRiderId);

  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRider) return;
    try {
      setIsSubmitting(true);
      await onConfirmReassign(ticket, selectedRider, reason);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecallClick = async () => {
    if (window.confirm(`Recall order ${ticket.ticket_id} to Open Claim Pool for any available rider?`)) {
      try {
        setIsSubmitting(true);
        await onRecallToPool(ticket);
        onClose();
      } catch (err) {
        console.error(err);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="reassign-modal-overlay" onClick={onClose}>
      <div className="reassign-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-title">
            <RefreshCw size={18} className="modal-title-icon" />
            <div>
              <h3>Admin Override: Reassign Ticket</h3>
              <span className="subtitle">
                {ticket.ticket_id || `#${ticket.order_number}`} • {ticket.customer_name}
              </span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleReassignSubmit}>
          <div className="modal-body">
            {/* Current Order Summary */}
            <div className="ticket-summary-box">
              <div className="summary-row">
                <span className="label">Destination:</span>
                <span className="val">{ticket.delivery_address}</span>
              </div>
              <div className="summary-row">
                <span className="label">Order Value:</span>
                <span className="val bold">{formatCurrency(ticket.grand_total)} ({ticket.payment_method})</span>
              </div>
              <div className="summary-row">
                <span className="label">Current Rider:</span>
                <span className="val current-rider-badge">
                  {ticket.rider_name || ticket.rider_id || 'None / Open'}
                </span>
              </div>
            </div>

            {/* Rider Selection Radio List */}
            <div className="selection-section">
              <label className="section-label">Select Replacement Driver:</label>
              
              {eligibleRiders.length === 0 ? (
                <div className="no-riders-warning">
                  <AlertTriangle size={16} />
                  <span>No other registered riders found in the system.</span>
                </div>
              ) : (
                <div className="riders-list-container">
                  {eligibleRiders.map((r) => {
                    const isIdle = r.duty_status === 'IDLE_WAITING';
                    const isBusy = r.duty_status === 'BUSY_ON_TRIP';
                    const isSelected = selectedRiderId === r.rider_id;

                    return (
                      <div
                        key={r.rider_id}
                        className={`rider-option-row ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedRiderId(r.rider_id)}
                      >
                        <input
                          type="radio"
                          name="reassigned_rider"
                          checked={isSelected}
                          onChange={() => setSelectedRiderId(r.rider_id)}
                        />
                        <div className="rider-option-info">
                          <div className="name-and-status">
                            <strong>{r.name}</strong>
                            <span className={`mini-duty-tag ${isIdle ? 'idle' : isBusy ? 'busy' : 'offline'}`}>
                              {isIdle ? '🟢 Idle' : isBusy ? '🟠 Busy' : '⚫ Offline'}
                            </span>
                          </div>
                          <div className="rider-option-meta">
                            <span>{r.vehicle_type || 'Bike'} {r.vehicle_plate ? `(${r.vehicle_plate})` : ''}</span>
                            <span>• {r.station_name || 'Main Kitchen'}</span>
                            <span>• {r.active_orders_count || 0} active runs</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reassignment Reason */}
            <div className="reason-field-group">
              <label htmlFor="reassign-reason">Override Reason / Audit Note:</label>
              <select
                id="reassign-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="Operational fleet re-dispatch">Operational fleet re-dispatch</option>
                <option value="Rider vehicle breakdown / puncture">Rider vehicle breakdown / puncture</option>
                <option value="Rider stuck in heavy traffic / delay">Rider stuck in heavy traffic / delay</option>
                <option value="Rider emergency off-duty request">Rider emergency off-duty request</option>
                <option value="Customer delivery priority expedited">Customer delivery priority expedited</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="recall-pool-btn"
              onClick={handleRecallClick}
              disabled={isSubmitting}
            >
              <Undo2 size={14} />
              <span>Recall to Open Pool</span>
            </button>

            <div className="right-action-buttons">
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
                disabled={!selectedRiderId || isSubmitting}
              >
                {isSubmitting ? 'Updating Realtime...' : 'Confirm Reassignment'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

