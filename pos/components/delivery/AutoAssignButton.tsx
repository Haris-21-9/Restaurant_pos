'use client';

import React from 'react';
import './AutoAssignButton.css';
import { Zap, CheckCircle2 } from 'lucide-react';
import { RiderProfile } from '@/types/delivery';
import { toast } from 'sonner';

interface AutoAssignButtonProps {
  riders: RiderProfile[];
  selectedRiderId: number | null;
  onSelect: (rider: RiderProfile) => void;
  className?: string;
}

export default function AutoAssignButton({
  riders,
  selectedRiderId,
  onSelect,
  className = '',
}: AutoAssignButtonProps) {
  // Find free riders (IDLE_WAITING), sorted by longest idle duration (descending idle minutes)
  const freeRiders = riders.filter((r) => r.duty_status === 'IDLE_WAITING');

  const longestWaitingRider = freeRiders.length > 0 ? freeRiders[0] : null;
  const isAlreadyAssignedLongest = Boolean(
    longestWaitingRider && selectedRiderId === longestWaitingRider.id
  );

  const handleAutoAssign = () => {
    if (!longestWaitingRider) {
      toast.warning('No idle riders currently waiting in station');
      return;
    }

    onSelect(longestWaitingRider);
    const idleText =
      typeof longestWaitingRider.idle_duration_minutes === 'number'
        ? `${longestWaitingRider.idle_duration_minutes}m`
        : 'idle';

    toast.success(`Auto-assigned to ${longestWaitingRider.name}`, {
      description: `Longest-waiting idle rider (Waiting for ${idleText}) • ${longestWaitingRider.vehicle_type}`,
      icon: '⚡',
    });
  };

  return (
    <button
      type="button"
      onClick={handleAutoAssign}
      disabled={!longestWaitingRider || !!isAlreadyAssignedLongest}
      className={`auto-assign-btn ${className}`}
      title={
        longestWaitingRider
          ? `Auto-assign to ${longestWaitingRider.name} (Idle for ${longestWaitingRider.idle_duration_minutes || 0}m)`
          : 'No free riders currently idle'
      }
    >
      {isAlreadyAssignedLongest && longestWaitingRider ? (
        <>
          <CheckCircle2 className="auto-assign-icon" />
          <span>Auto-Assigned ({longestWaitingRider?.name})</span>
        </>
      ) : (
        <>
          <Zap className="auto-assign-icon" />
          <span>Auto-Assign Free Rider</span>
        </>
      )}
    </button>
  );
}
