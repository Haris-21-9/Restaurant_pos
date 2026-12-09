'use client';

import React, { useState } from 'react';
import './QuickActions.css';

interface QuickActionsProps {
  phone: string;
  address: string;
  customerName: string;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  phone,
  address,
  customerName,
}) => {
  const [copied, setCopied] = useState(false);

  const cleanPhone = phone.replace(/[^0-9+]/g, '');
  const encodedAddress = encodeURIComponent(address);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;

  const handleCallClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Check if the current environment is a desktop without direct telephony
    const isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0);

    if (!isTouchDevice && typeof navigator !== 'undefined' && navigator.clipboard) {
      // On desktop PCs, copy to clipboard for quick dial/VoIP usage
      navigator.clipboard.writeText(cleanPhone).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="quick-actions-bar" role="group" aria-label="Quick Communication & Navigation Actions">
      {/* Call Customer Button */}
      <div className="quick-action-btn-wrapper">
        <a
          href={`tel:${cleanPhone}`}
          onClick={handleCallClick}
          className="quick-action-btn call-btn"
          title={`Call ${customerName} (${phone})`}
          aria-label={`Call customer ${customerName}`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>Call Customer</span>
        </a>
        {copied && (
          <div className="quick-action-copy-toast" role="status">
            ✓ Copied: {cleanPhone}
          </div>
        )}
      </div>

      {/* Open GPS in Google Maps */}
      <div className="quick-action-btn-wrapper">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="quick-action-btn gps-btn"
          title={`Open GPS navigation to ${address}`}
          aria-label="Open GPS in Google Maps"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="3 11 22 2 13 21 11 13 3 11" />
          </svg>
          <span>Open GPS</span>
        </a>
      </div>
    </div>
  );
};

