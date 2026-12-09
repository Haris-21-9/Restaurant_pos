import React from 'react';
import { DeliveryTicket, DeliveryStatus } from '../types';
import { formatCurrency } from '../currency';
import { 
  Package, 
  User, 
  MapPin, 
  Clock, 
  Wallet, 
  RefreshCw, 
  Undo2, 
  ChevronRight,
  Phone,
  AlertCircle
} from 'lucide-react';
import './TicketCard.css';

interface TicketCardProps {
  ticket: DeliveryTicket;
  onOpenReassign: (ticket: DeliveryTicket) => void;
  onRecallToPool: (ticket: DeliveryTicket) => void;
  isActionLoading?: boolean;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  ticket,
  onOpenReassign,
  onRecallToPool,
  isActionLoading = false,
}) => {
  const getStatusBadge = (status: DeliveryStatus) => {
    switch (status) {
      case 'OPEN_FOR_CLAIM':
        return { label: 'Open For Claim', class: 'status-open-pool' };
      case 'ASSIGNED':
        return { label: 'Assigned', class: 'status-assigned' };
      case 'PICKED_UP':
        return { label: 'Bag Picked Up', class: 'status-picked-up' };
      case 'OUT_FOR_DELIVERY':
        return { label: 'Out On Route', class: 'status-on-route' };
      case 'DELIVERED':
        return { label: 'Delivered', class: 'status-delivered' };
      case 'CANCELLED':
        return { label: 'Cancelled', class: 'status-cancelled' };
      default:
        return { label: status, class: 'status-default' };
    }
  };

  const badge = getStatusBadge(ticket.status);

  // Time elapsed since created
  const timeElapsed = (createdStr?: string) => {
    if (!createdStr) return 'Just now';
    const diffMin = Math.floor((Date.now() - new Date(createdStr).getTime()) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m elapsed`;
    const hrs = Math.floor(diffMin / 60);
    return `${hrs}h ${diffMin % 60}m elapsed`;
  };

  const isDelayed = (() => {
    if (ticket.status === 'DELIVERED' || ticket.status === 'CANCELLED') return false;
    const diffMin = Math.floor((Date.now() - new Date(ticket.created_at).getTime()) / 60000);
    return diffMin > 35; // Flag if open/active > 35 mins
  })();

  return (
    <div className={`delivery-ticket-card ${badge.class} ${isDelayed ? 'delayed-alert' : ''}`}>
      <div className="ticket-header-row">
        <div className="ticket-id-section">
          <span className="ticket-id-pill">{ticket.ticket_id || `#${ticket.order_number}`}</span>
          {isDelayed && (
            <span className="delay-badge" title="Delivery in progress longer than 35 mins">
              <AlertCircle size={12} />
              <span>Delayed</span>
            </span>
          )}
        </div>

        <div className={`ticket-status-tag ${badge.class}`}>
          {badge.label}
        </div>
      </div>

      <div className="customer-info-box">
        <div className="customer-name-phone">
          <User size={13} className="info-icon" />
          <strong>{ticket.customer_name || 'Walk-in Customer'}</strong>
          {ticket.customer_phone && (
            <span className="phone-tag">
              <Phone size={11} />
              <a href={`tel:${ticket.customer_phone}`}>{ticket.customer_phone}</a>
            </span>
          )}
        </div>

        <div className="customer-address">
          <MapPin size={13} className="info-icon" />
          <span>{ticket.delivery_address || 'Standard Delivery Address'}</span>
        </div>
      </div>

      {ticket.items && ticket.items.length > 0 && (
        <div className="ticket-items-summary">
          <span className="items-title">
            <Package size={12} /> {ticket.items.length} Items:
          </span>
          <div className="items-tags">
            {ticket.items.slice(0, 3).map((it, idx) => (
              <span key={idx} className="item-tag">
                {it.quantity}x {it.name}
              </span>
            ))}
            {ticket.items.length > 3 && (
              <span className="item-tag more">+{ticket.items.length - 3} more</span>
            )}
          </div>
        </div>
      )}

      <div className="ticket-financials-row">
        <div className="financial-cell">
          <span className="fin-label">Payment:</span>
          <span className={`fin-val method-${ticket.payment_method?.toLowerCase()}`}>
            <Wallet size={12} />
            {ticket.payment_method || 'COD'}
          </span>
        </div>

        <div className="financial-cell text-right">
          <span className="fin-label">Total Amount:</span>
          <strong className="fin-val grand-total">{formatCurrency(ticket.grand_total)}</strong>
        </div>
      </div>

      <div className="assigned-rider-strip">
        <div className="rider-assignment">
          <span className="strip-label">Rider:</span>
          <strong className="rider-assigned-name">
            {ticket.rider_name || (ticket.rider_id ? `ID: ${ticket.rider_id}` : 'Unassigned / Open')}
          </strong>
        </div>

        <div className="ticket-timer">
          <Clock size={12} />
          <span>{timeElapsed(ticket.created_at)}</span>
        </div>
      </div>

      {/* Admin Override Actions */}
      <div className="ticket-actions-row">
        {ticket.status !== 'DELIVERED' && ticket.status !== 'CANCELLED' && (
          <>
            <button
              className="override-btn reassign-btn"
              onClick={() => onOpenReassign(ticket)}
              disabled={isActionLoading}
              title="Manually reassign this order to another rider"
            >
              <RefreshCw size={13} />
              <span>Reassign Rider</span>
            </button>

            {ticket.status !== 'OPEN_FOR_CLAIM' && (
              <button
                className="override-btn recall-btn"
                onClick={() => onRecallToPool(ticket)}
                disabled={isActionLoading}
                title="Recall this ticket back to Open Claim Pool"
              >
                <Undo2 size={13} />
                <span>Recall to Pool</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

