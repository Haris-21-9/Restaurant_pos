import React, { useState, useMemo } from 'react';
import { RiderProfile, DeliveryTicket } from '../types';
import { RiderStatusCard } from './RiderStatusCard';
import { 
  Users, 
  Search, 
  Filter, 
  RotateCw, 
  CheckCircle, 
  Truck, 
  Moon, 
  PlusCircle,
  Radio
} from 'lucide-react';
import './LiveFleetMonitor.css';

interface LiveFleetMonitorProps {
  riders: RiderProfile[];
  tickets: DeliveryTicket[];
  isLoading: boolean;
  onRefresh: () => void;
  onSelectRider: (rider: RiderProfile) => void;
  onOpenSettlement: (rider: RiderProfile) => void;
  onViewDispatches: (riderId: string) => void;
  onAddNewRider: () => void;
}

export const LiveFleetMonitor: React.FC<LiveFleetMonitorProps> = ({
  riders,
  tickets,
  isLoading,
  onRefresh,
  onSelectRider,
  onOpenSettlement,
  onViewDispatches,
  onAddNewRider,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IDLE_WAITING' | 'BUSY_ON_TRIP' | 'OFFLINE'>('ALL');

  // Compute live duty summary numbers
  const counts = useMemo(() => {
    return {
      total: riders.length,
      idle: riders.filter((r) => r.duty_status === 'IDLE_WAITING').length,
      busy: riders.filter((r) => r.duty_status === 'BUSY_ON_TRIP').length,
      offline: riders.filter((r) => r.duty_status === 'OFFLINE' || !r.is_online).length,
      activeDeliveries: tickets.filter(
        (t) => t.status !== 'DELIVERED' && t.status !== 'CANCELLED' && t.status !== 'OPEN_FOR_CLAIM'
      ).length,
    };
  }, [riders, tickets]);

  // Filter riders based on search & duty status
  const filteredRiders = useMemo(() => {
    return riders.filter((rider) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'OFFLINE' ? rider.duty_status === 'OFFLINE' || !rider.is_online : rider.duty_status === statusFilter);

      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        rider.name.toLowerCase().includes(q) ||
        (rider.phone && rider.phone.toLowerCase().includes(q)) ||
        (rider.vehicle_type && rider.vehicle_type.toLowerCase().includes(q)) ||
        (rider.vehicle_plate && rider.vehicle_plate.toLowerCase().includes(q)) ||
        (rider.station_name && rider.station_name.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [riders, statusFilter, searchTerm]);

  return (
    <div className="live-fleet-monitor">
      {/* Top Fleet Counter Cards */}
      <div className="fleet-metrics-banner">
        <div 
          className={`stat-pill-card idle-card ${statusFilter === 'IDLE_WAITING' ? 'active-filter' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'IDLE_WAITING' ? 'ALL' : 'IDLE_WAITING')}
        >
          <div className="stat-icon-wrap idle-icon">
            <CheckCircle size={18} />
          </div>
          <div className="stat-text">
            <span className="stat-label">🟢 Idle & Available</span>
            <strong className="stat-num">{counts.idle}</strong>
          </div>
        </div>

        <div 
          className={`stat-pill-card busy-card ${statusFilter === 'BUSY_ON_TRIP' ? 'active-filter' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'BUSY_ON_TRIP' ? 'ALL' : 'BUSY_ON_TRIP')}
        >
          <div className="stat-icon-wrap busy-icon">
            <Truck size={18} />
          </div>
          <div className="stat-text">
            <span className="stat-label">🟠 On Active Run</span>
            <strong className="stat-num">{counts.busy}</strong>
          </div>
        </div>

        <div 
          className={`stat-pill-card offline-card ${statusFilter === 'OFFLINE' ? 'active-filter' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'OFFLINE' ? 'ALL' : 'OFFLINE')}
        >
          <div className="stat-icon-wrap offline-icon">
            <Moon size={18} />
          </div>
          <div className="stat-text">
            <span className="stat-label">⚫ Clocked Out / Off</span>
            <strong className="stat-num">{counts.offline}</strong>
          </div>
        </div>

        <div className="stat-pill-card runs-card">
          <div className="stat-icon-wrap runs-icon">
            <Radio size={18} />
          </div>
          <div className="stat-text">
            <span className="stat-label">Active Orders On-Street</span>
            <strong className="stat-num">{counts.activeDeliveries}</strong>
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Status Filter, Refresh */}
      <div className="fleet-controls-bar">
        <div className="search-input-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search by rider name, phone, plate, or vehicle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search-btn" onClick={() => setSearchTerm('')}>
              ×
            </button>
          )}
        </div>

        <div className="controls-right-group">
          <div className="status-filter-pills">
            <button
              className={`filter-btn ${statusFilter === 'ALL' ? 'selected' : ''}`}
              onClick={() => setStatusFilter('ALL')}
            >
              All ({counts.total})
            </button>
            <button
              className={`filter-btn idle ${statusFilter === 'IDLE_WAITING' ? 'selected' : ''}`}
              onClick={() => setStatusFilter('IDLE_WAITING')}
            >
              Idle ({counts.idle})
            </button>
            <button
              className={`filter-btn busy ${statusFilter === 'BUSY_ON_TRIP' ? 'selected' : ''}`}
              onClick={() => setStatusFilter('BUSY_ON_TRIP')}
            >
              On Trip ({counts.busy})
            </button>
            <button
              className={`filter-btn offline ${statusFilter === 'OFFLINE' ? 'selected' : ''}`}
              onClick={() => setStatusFilter('OFFLINE')}
            >
              Offline ({counts.offline})
            </button>
          </div>

          <button 
            className="refresh-btn" 
            onClick={onRefresh}
            title="Refresh fleet telemetry"
            disabled={isLoading}
          >
            <RotateCw size={14} className={isLoading ? 'spinning' : ''} />
            <span>Sync</span>
          </button>

          <button className="add-rider-btn" onClick={onAddNewRider}>
            <PlusCircle size={15} />
            <span>Register Rider</span>
          </button>
        </div>
      </div>

      {/* Fleet Cards Grid */}
      {filteredRiders.length > 0 ? (
        <div className="fleet-grid">
          {filteredRiders.map((rider) => (
            <RiderStatusCard
              key={rider.id || rider.rider_id}
              rider={rider}
              activeTickets={tickets}
              onSelectRider={onSelectRider}
              onOpenSettlement={onOpenSettlement}
              onViewDispatches={onViewDispatches}
            />
          ))}
        </div>
      ) : (
        <div className="empty-fleet-state">
          <Users size={40} className="empty-icon" />
          <h3>No Riders Found</h3>
          <p>
            {searchTerm || statusFilter !== 'ALL'
              ? 'No riders match your search and filter criteria.'
              : 'No delivery riders registered yet. Add a rider in Employee Management with position "Delivery Rider" to start monitoring the fleet.'}
          </p>
          {(searchTerm || statusFilter !== 'ALL') && (
            <button
              className="reset-filters-btn"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

