'use client';

import React from 'react';
import './DeliveryStatusBadge.css';
import { RiderDutyStatus } from '@/types/delivery';

interface DeliveryStatusBadgeProps {
  status: RiderDutyStatus | 'ASSIGNED' | 'PENDING_RIDER' | 'POOL';
  customLabel?: string;
  className?: string;
}

export default function DeliveryStatusBadge({
  status,
  customLabel,
  className = '',
}: DeliveryStatusBadgeProps) {
  let styleClass = 'status-offline';
  let defaultLabel = 'Offline';

  switch (status) {
    case 'IDLE_WAITING':
      styleClass = 'status-idle';
      defaultLabel = 'Free Rider';
      break;
    case 'BUSY_ON_TRIP':
      styleClass = 'status-busy';
      defaultLabel = 'Busy';
      break;
    case 'OFFLINE':
      styleClass = 'status-offline';
      defaultLabel = 'Offline';
      break;
    case 'ASSIGNED':
      styleClass = 'status-assigned';
      defaultLabel = 'Assigned';
      break;
    case 'PENDING_RIDER':
    case 'POOL':
      styleClass = 'status-pool';
      defaultLabel = 'Open Pool';
      break;
  }

  return (
    <span className={`delivery-status-badge ${styleClass} ${className}`}>
      <span className="delivery-status-badge-dot" />
      <span>{customLabel || defaultLabel}</span>
    </span>
  );
}

