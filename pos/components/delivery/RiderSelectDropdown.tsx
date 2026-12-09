'use client';

import React, { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import './RiderSelectDropdown.css';
import {
  Bike,
  ChevronDown,
  Check,
  Zap,
  Users,
  Car,
  Clock,
  Phone,
  Layers,
} from 'lucide-react';
import { RiderProfile } from '@/types/delivery';
import DeliveryStatusBadge from './DeliveryStatusBadge';
import AutoAssignButton from './AutoAssignButton';

interface RiderSelectDropdownProps {
  selectedRiderId: number | null;
  selectedRiderName: string | null;
  onSelectRider: (riderId: number | null, riderName: string | null) => void;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function RiderSelectDropdown({
  selectedRiderId,
  selectedRiderName,
  onSelectRider,
}: RiderSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Real-time list querying /api/riders (backed by Supabase public.rider_profiles with mock fallback)
  const { data: riders = [], mutate } = useSWR<RiderProfile[]>(
    '/api/riders',
    fetcher,
    {
      refreshInterval: 8000,
      revalidateOnFocus: true,
    }
  );

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedRider = riders.find((r) => r.id === selectedRiderId);

  // Categorize riders
  const freeRiders = riders.filter((r) => r.duty_status === 'IDLE_WAITING');
  const busyRiders = riders.filter((r) => r.duty_status === 'BUSY_ON_TRIP');
  const offlineRiders = riders.filter((r) => r.duty_status === 'OFFLINE');

  return (
    <div ref={containerRef} className="rider-select-container">
      {/* Header with Title and Auto-Assign Free Rider Button */}
      <div className="rider-select-header">
        <label className="rider-select-label">
          <Bike className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Live Rider Selection & Availability</span>
        </label>

        <AutoAssignButton
          riders={riders}
          selectedRiderId={selectedRiderId}
          onSelect={(rider) => {
            onSelectRider(rider.id, rider.name);
            setIsOpen(false);
          }}
        />
      </div>

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="rider-trigger-btn"
      >
        <div className="rider-trigger-content">
          <div className="rider-trigger-avatar">
            {selectedRiderId === null ? (
              <Layers className="w-4 h-4 text-purple-600" />
            ) : (
              <Bike className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            )}
          </div>

          <div className="rider-trigger-details">
            <span className="rider-trigger-name">
              {selectedRiderId === null
                ? '⚡ Pool / Unassigned Run'
                : selectedRider
                ? selectedRider.name
                : selectedRiderName || 'Select Personal Rider'}
            </span>
            <span className="rider-trigger-meta">
              {selectedRiderId === null
                ? 'Open pool: Any free terminal rider can claim'
                : selectedRider
                ? `${selectedRider.vehicle_type} • ${selectedRider.phone}`
                : 'Click to view real-time fleet availability'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedRider && (
            <DeliveryStatusBadge status={selectedRider.duty_status} />
          )}
          {selectedRiderId === null && (
            <DeliveryStatusBadge status="POOL" customLabel="Pool Run" />
          )}
          <ChevronDown
            className={`rider-trigger-chevron ${isOpen ? 'open' : ''}`}
          />
        </div>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="rider-dropdown-menu">
          {/* 1. Pool / Unassigned Run Option */}
          <div
            onClick={() => {
              onSelectRider(null, null);
              setIsOpen(false);
            }}
            className="rider-pool-option"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center text-purple-600 dark:text-purple-300">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="rider-pool-title">Pool / Unassigned Run</div>
                <div className="rider-pool-desc">
                  Broadcasts to station terminal runs pool (First-come-first-serve)
                </div>
              </div>
            </div>
            {selectedRiderId === null && (
              <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            )}
          </div>

          {/* 2. 🟢 Available Free Riders */}
          {freeRiders.length > 0 && (
            <div>
              <div className="rider-dropdown-section-title">
                🟢 Available Free Riders ({freeRiders.length})
              </div>
              {freeRiders.map((rider) => {
                const isSelected = selectedRiderId === rider.id;
                const idleMins =
                  typeof rider.idle_duration_minutes === 'number'
                    ? rider.idle_duration_minutes
                    : 0;

                return (
                  <button
                    key={rider.id}
                    type="button"
                    onClick={() => {
                      onSelectRider(rider.id, rider.name);
                      setIsOpen(false);
                    }}
                    className={`rider-item-btn ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="rider-item-info">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-xs" />
                      <div>
                        <div className="rider-item-name">
                          {rider.name} (Free • Idle for {idleMins}m)
                        </div>
                        <div className="rider-item-sub">
                          {rider.vehicle_type} • {rider.phone}
                        </div>
                      </div>
                    </div>

                    <div className="rider-item-status-col">
                      <DeliveryStatusBadge
                        status="IDLE_WAITING"
                        customLabel={`Idle ${idleMins}m`}
                      />
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 3. 🟠 Busy Riders */}
          {busyRiders.length > 0 && (
            <div>
              <div className="rider-dropdown-section-title">
                🟠 Busy Riders ({busyRiders.length})
              </div>
              {busyRiders.map((rider) => {
                const isSelected = selectedRiderId === rider.id;
                const dropsCount = rider.active_orders_count || 1;

                return (
                  <button
                    key={rider.id}
                    type="button"
                    onClick={() => {
                      onSelectRider(rider.id, rider.name);
                      setIsOpen(false);
                    }}
                    className={`rider-item-btn ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="rider-item-info">
                      <div className="w-2 h-2 rounded-full bg-amber-500 shadow-xs" />
                      <div>
                        <div className="rider-item-name">
                          {rider.name} (Busy • {dropsCount}{' '}
                          {dropsCount === 1 ? 'active drop' : 'active drops'})
                        </div>
                        <div className="rider-item-sub">
                          {rider.vehicle_type} • {rider.phone}
                        </div>
                      </div>
                    </div>

                    <div className="rider-item-status-col">
                      <DeliveryStatusBadge
                        status="BUSY_ON_TRIP"
                        customLabel={`${dropsCount} Drop${dropsCount > 1 ? 's' : ''}`}
                      />
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 4. ⚫ Offline Riders */}
          {offlineRiders.length > 0 && (
            <div>
              <div className="rider-dropdown-section-title">
                ⚫ Offline Riders ({offlineRiders.length})
              </div>
              {offlineRiders.map((rider) => (
                <button
                  key={rider.id}
                  type="button"
                  disabled
                  className="rider-item-btn"
                  title="Rider is offline and off duty"
                >
                  <div className="rider-item-info">
                    <div className="w-2 h-2 rounded-full bg-slate-400" />
                    <div>
                      <div className="rider-item-name text-slate-400 dark:text-slate-500">
                        {rider.name} (Offline)
                      </div>
                      <div className="rider-item-sub text-slate-400 dark:text-slate-500">
                        {rider.vehicle_type} • Shift ended
                      </div>
                    </div>
                  </div>

                  <div className="rider-item-status-col">
                    <DeliveryStatusBadge status="OFFLINE" customLabel="Offline" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

