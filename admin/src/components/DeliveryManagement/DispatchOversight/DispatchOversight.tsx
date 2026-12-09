import React, { useState, useMemo } from 'react';
import { DeliveryTicket, RiderProfile, DeliveryStatus } from '../types';
import { TicketCard } from './TicketCard';
import { ReassignOrderModal } from './ReassignOrderModal';
import { 
  Package, 
  Search, 
  RotateCw, 
  Radio, 
  Layers, 
  CheckCircle2, 
  Clock, 
  X
} from 'lucide-react';
import './DispatchOversight.css';

interface DispatchOversightProps {
  tickets: DeliveryTicket[];
  riders: RiderProfile[];
  isLoading: boolean;
  onRefresh: () => void;
  onReassignTicket: (ticket: DeliveryTicket, newRider: RiderProfile, reason: string) => Promise<void>;
  onRecallTicket: (ticket: DeliveryTicket) => Promise<void>;
  selectedRiderFilter?: string | null;
  onClearRiderFilter?: () => void;
}

export const DispatchOversight: React.FC<DispatchOversightProps> = ({
  tickets,
  riders,
  isLoading,
  onRefresh,
  onReassignTicket,
  onRecallTicket,
  selectedRiderFilter,
  onClearRiderFilter,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE_ALL');
  const [modalTicket, setModalTicket] = useState<DeliveryTicket | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Compute status counts
  const counts = useMemo(() => {
    return {
      activeAll: tickets.filter((t) => t.status !== 'DELIVERED' && t.status !== 'CANCELLED').length,
      openPool: tickets.filter((t) => t.status === 'OPEN_FOR_CLAIM').length,
      assigned: tickets.filter((t) => t.status === 'ASSIGNED').length,
      pickedUp: tickets.filter((t) => t.status === 'PICKED_UP').length,
      outForDelivery: tickets.filter((t) => t.status === 'OUT_FOR_DELIVERY').length,
      completed: tickets.filter((t) => t.status === 'DELIVERED').length,
    };
  }, [tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // 1. Status Filter
      let matchesStatus = true;
      if (statusFilter === 'ACTIVE_ALL') {
        matchesStatus = ticket.status !== 'DELIVERED' && ticket.status !== 'CANCELLED';
      } else if (statusFilter === 'COMPLETED') {
        matchesStatus = ticket.status === 'DELIVERED';
      } else {
        matchesStatus = ticket.status === statusFilter;
      }

      // 2. Rider Filter (e.g. from clicking rider card)
      let matchesRider: boolean = true;
      if (selectedRiderFilter) {
        const filterRider = riders.find(
          (r) => r.rider_id === selectedRiderFilter || String(r.id) === selectedRiderFilter
        );
        const filterName = filterRider?.name.toLowerCase().trim();
        matchesRider = Boolean(
          ticket.rider_id === selectedRiderFilter ||
            (filterRider && String(ticket.rider_id) === String(filterRider.id)) ||
            (filterName && ticket.rider_name && ticket.rider_name.toLowerCase().trim() === filterName) ||
            (ticket.notes && ticket.notes.includes(selectedRiderFilter)) ||
            (filterName && ticket.notes && ticket.notes.toLowerCase().includes(filterName))
        );
      }

      // 3. Search Query
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (ticket.ticket_id && ticket.ticket_id.toLowerCase().includes(q)) ||
        (ticket.order_number && String(ticket.order_number).toLowerCase().includes(q)) ||
        (ticket.customer_name && ticket.customer_name.toLowerCase().includes(q)) ||
        (ticket.customer_phone && ticket.customer_phone.includes(q)) ||
        (ticket.delivery_address && ticket.delivery_address.toLowerCase().includes(q)) ||
        (ticket.rider_name && ticket.rider_name.toLowerCase().includes(q));

      return matchesStatus && matchesRider && matchesSearch;
    });
  }, [tickets, statusFilter, selectedRiderFilter, searchTerm]);

  const handleOpenReassignModal = (ticket: DeliveryTicket) => {
    setModalTicket(ticket);
  };

  const handleRecallOrder = async (ticket: DeliveryTicket) => {
    try {
      setActionLoadingId(String(ticket.id));
      await onRecallTicket(ticket);
    } finally {
      setActionLoadingId(null);
    }
  };

  const activeRiderObject = riders.find((r) => r.rider_id === selectedRiderFilter);

  return (
    <div className="dispatch-oversight">
      {/* Top Filter Chips */}
      <div className="dispatch-stats-bar">
        <button
          className={`stat-tab-btn ${statusFilter === 'ACTIVE_ALL' ? 'active' : ''}`}
          onClick={() => setStatusFilter('ACTIVE_ALL')}
        >
          <Layers size={14} />
          <span>All Active Runs</span>
          <span className="count-badge">{counts.activeAll}</span>
        </button>

        <button
          className={`stat-tab-btn pool-tab ${statusFilter === 'OPEN_FOR_CLAIM' ? 'active' : ''}`}
          onClick={() => setStatusFilter('OPEN_FOR_CLAIM')}
        >
          <Radio size={14} />
          <span>Open For Claim</span>
          <span className="count-badge pool">{counts.openPool}</span>
        </button>

        <button
          className={`stat-tab-btn ${statusFilter === 'ASSIGNED' ? 'active' : ''}`}
          onClick={() => setStatusFilter('ASSIGNED')}
        >
          <span>Assigned</span>
          <span className="count-badge">{counts.assigned}</span>
        </button>

        <button
          className={`stat-tab-btn ${statusFilter === 'PICKED_UP' ? 'active' : ''}`}
          onClick={() => setStatusFilter('PICKED_UP')}
        >
          <span>Bag Picked Up</span>
          <span className="count-badge">{counts.pickedUp}</span>
        </button>

        <button
          className={`stat-tab-btn ${statusFilter === 'OUT_FOR_DELIVERY' ? 'active' : ''}`}
          onClick={() => setStatusFilter('OUT_FOR_DELIVERY')}
        >
          <span>On Route</span>
          <span className="count-badge">{counts.outForDelivery}</span>
        </button>

        <button
          className={`stat-tab-btn ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
          onClick={() => setStatusFilter('COMPLETED')}
        >
          <CheckCircle2 size={14} />
          <span>Delivered Today</span>
          <span className="count-badge success">{counts.completed}</span>
        </button>
      </div>

      {/* Rider Focused Banner */}
      {selectedRiderFilter && (
        <div className="rider-focus-banner">
          <div className="rider-focus-info">
            <span>Filtering runs for Driver:</span>
            <strong>{activeRiderObject ? activeRiderObject.name : selectedRiderFilter}</strong>
            <span className="count-pill">({filteredTickets.length} tickets)</span>
          </div>
          <button className="clear-filter-btn" onClick={onClearRiderFilter}>
            <X size={14} />
            <span>Show All Riders</span>
          </button>
        </div>
      )}

      {/* Search and Refresh Bar */}
      <div className="dispatch-controls-bar">
        <div className="search-box">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            placeholder="Search tickets by ID, customer name, phone, address, or driver..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-btn" onClick={() => setSearchTerm('')}>
              ×
            </button>
          )}
        </div>

        <button 
          className="refresh-btn" 
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh orders from Supabase"
        >
          <RotateCw size={14} className={isLoading ? 'spinning' : ''} />
          <span>Sync Orders</span>
        </button>
      </div>

      {/* Tickets Grid */}
      {filteredTickets.length > 0 ? (
        <div className="tickets-grid">
          {filteredTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onOpenReassign={handleOpenReassignModal}
              onRecallToPool={handleRecallOrder}
              isActionLoading={actionLoadingId === String(ticket.id)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-tickets-state">
          <Package size={44} className="empty-icon" />
          <h3>No Delivery Tickets</h3>
          <p>
            {searchTerm || statusFilter !== 'ACTIVE_ALL'
              ? 'No tickets match the selected filters or search terms.'
              : 'There are currently no active delivery orders in progress.'}
          </p>
          {(searchTerm || statusFilter !== 'ACTIVE_ALL' || selectedRiderFilter) && (
            <button
              className="reset-btn"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ACTIVE_ALL');
                if (onClearRiderFilter) onClearRiderFilter();
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Reassign Modal */}
      {modalTicket && (
        <ReassignOrderModal
          ticket={modalTicket}
          riders={riders}
          onClose={() => setModalTicket(null)}
          onConfirmReassign={onReassignTicket}
          onRecallToPool={onRecallTicket}
        />
      )}
    </div>
  );
};

