'use client';

import React from 'react';
import './DeliveryTicketSection.css';
import { Bike, MapPin, User, Settings2, ExternalLink } from 'lucide-react';
import { formatRs } from '@/lib/formatters';

interface DeliveryTicketSectionProps {
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  selectedRiderName?: string | null;
  deliveryFee?: number;
  onOpenDispatchModal: () => void;
}

export default function DeliveryTicketSection({
  customerName,
  customerPhone,
  deliveryAddress,
  selectedRiderName,
  deliveryFee = 150,
  onOpenDispatchModal,
}: DeliveryTicketSectionProps) {
  const hasDetails = customerName || customerPhone || deliveryAddress;

  return (
    <div className="delivery-ticket-panel">
      <div className="delivery-ticket-header">
        <div className="delivery-ticket-title">
          <Bike className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Delivery Dispatch Mode</span>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
          Fee: {formatRs(deliveryFee)}
        </span>
      </div>

      <div className="delivery-ticket-details">
        <div className="delivery-ticket-row">
          <User className="w-3 h-3 shrink-0 opacity-70" />
          <span className="truncate">
            {customerName || 'No customer specified'}{' '}
            {customerPhone ? `(${customerPhone})` : ''}
          </span>
        </div>

        <div className="delivery-ticket-row">
          <MapPin className="w-3 h-3 shrink-0 opacity-70" />
          <span className="truncate">
            {deliveryAddress || 'Address not captured yet'}
          </span>
        </div>

        <div className="delivery-ticket-row font-semibold">
          <Bike className="w-3 h-3 shrink-0 opacity-70" />
          <span className="truncate">
            Rider: {selectedRiderName || '⚡ Unassigned Runs Pool'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenDispatchModal}
        className="delivery-ticket-config-btn"
      >
        <Settings2 className="w-3.5 h-3.5" />
        <span>{hasDetails ? 'Edit Delivery & Rider Details' : 'Configure Delivery Dispatch'}</span>
      </button>
    </div>
  );
}

