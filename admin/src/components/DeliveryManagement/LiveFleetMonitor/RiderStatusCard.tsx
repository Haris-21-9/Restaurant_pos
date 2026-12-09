import React from 'react';
import { RiderProfile, DeliveryTicket } from '../types';
import { formatCurrency } from '../currency';
import { 
  Bike, 
  Car, 
  Phone, 
  MapPin, 
  Package, 
  Wallet, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  Radio
} from 'lucide-react';
import './RiderStatusCard.css';

interface RiderStatusCardProps {
  rider: RiderProfile;
  activeTickets: DeliveryTicket[];
  onSelectRider: (rider: RiderProfile) => void;
  onOpenSettlement: (rider: RiderProfile) => void;
  onViewDispatches: (riderId: string) => void;
}

export const RiderStatusCard: React.FC<RiderStatusCardProps> = ({
  rider,
  activeTickets,
  onSelectRider,
  onOpenSettlement,
  onViewDispatches,
}) => {
  const isIdle = rider.duty_status === 'IDLE_WAITING';
  const isBusy = rider.duty_status === 'BUSY_ON_TRIP';
  const isOffline = rider.duty_status === 'OFFLINE' || !rider.is_online;

  const dutyLabel = isIdle
    ? 'Idle & Waiting'
    : isBusy
    ? 'Busy on Trip'
    : 'Offline';

  const dutyClass = isIdle
    ? 'status-idle'
    : isBusy
    ? 'status-busy'
    : 'status-offline';

  const riderTickets = activeTickets.filter((t) => {
    const matchesId = Boolean(
      t.rider_id && (t.rider_id === rider.rider_id || String(t.rider_id) === String(rider.id))
    );
    const matchesName = Boolean(
      t.rider_name && t.rider_name.toLowerCase().trim() === rider.name.toLowerCase().trim()
    );
    const matchesNotes = Boolean(
      t.notes &&
        (t.notes.includes(rider.rider_id) ||
          t.notes.toLowerCase().includes(rider.name.toLowerCase().trim()))
    );
    return matchesId || matchesName || matchesNotes;
  });

  const vehicleIsCar = rider.vehicle_type?.toLowerCase().includes('car');

  // Format relative time of last status
  const timeAgo = (dateStr?: string) => {
    if (!dateStr) return 'Just now';
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    const hours = Math.floor(diff / 60);
    return `${hours}h ${diff % 60}m ago`;
  };

  return (
    <div className={`rider-status-card ${dutyClass}`}>
      <div className="card-top-row">
        <div className="rider-identity">
          <div className="rider-avatar">
            {rider.name.charAt(0).toUpperCase()}
            <span className={`status-indicator-dot ${dutyClass}`} />
          </div>
          <div className="rider-details">
            <h4 className="rider-name">{rider.name}</h4>
            <div className="rider-phone">
              <Phone className="phone-icon" size={13} />
              <a href={`tel:${rider.phone || ''}`}>{rider.phone || 'No phone'}</a>
            </div>
          </div>
        </div>

        <div className={`duty-badge ${dutyClass}`}>
          <Radio size={12} className="pulse-icon" />
          <span>{dutyLabel}</span>
        </div>
      </div>

      <div className="card-meta-grid">
        <div className="meta-pill station-pill">
          <MapPin size={13} />
          <span>{rider.station_name || 'Main Kitchen'}</span>
        </div>

        <div className="meta-pill vehicle-pill">
          {vehicleIsCar ? <Car size={13} /> : <Bike size={13} />}
          <span>
            {rider.vehicle_type || 'Motorbike'}
            {rider.vehicle_plate ? ` (${rider.vehicle_plate})` : ''}
          </span>
        </div>
      </div>

      <div className="card-metrics-row">
        <div 
          className="metric-box active-runs clickable"
          onClick={() => onViewDispatches(rider.rider_id)}
          title="Click to view assigned tickets"
        >
          <div className="metric-label">
            <Package size={13} />
            <span>Active Orders</span>
          </div>
          <div className="metric-val">
            <strong>{riderTickets.length}</strong>
            <span className="max-tag">/ {rider.max_active_orders || 3} max</span>
          </div>
        </div>

        <div className="metric-box cod-held">
          <div className="metric-label">
            <Wallet size={13} />
            <span>Cash Held (COD)</span>
          </div>
          <div className="metric-val cod-amount">
            <strong>{formatCurrency(rider.total_cod_held || 0)}</strong>
          </div>
        </div>
      </div>

      {riderTickets.length > 0 && (
        <div className="active-ticket-pills">
          <span className="tickets-label">Current Run:</span>
          {riderTickets.map((t) => (
            <span key={t.id} className="ticket-pill" onClick={() => onViewDispatches(rider.rider_id)}>
              {t.ticket_id || `#${t.order_number}`}
            </span>
          ))}
        </div>
      )}

      <div className="card-footer-row">
        <div className="last-sync">
          <Clock size={12} />
          <span>Updated {timeAgo(rider.last_status_changed_at || rider.updated_at)}</span>
        </div>

        <div className="card-actions">
          {(rider.total_cod_held || 0) > 0 && (
            <button 
              className="action-btn settle-btn"
              onClick={() => onOpenSettlement(rider)}
              title="Record physical cash handover"
            >
              Settle Cash
            </button>
          )}
          <button 
            className="action-btn inspect-btn"
            onClick={() => onSelectRider(rider)}
          >
            Manage
          </button>
        </div>
      </div>
    </div>
  );
};

