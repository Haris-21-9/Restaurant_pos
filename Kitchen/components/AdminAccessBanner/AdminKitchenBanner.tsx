'use client';

import React from 'react';
import { Flame, X } from 'lucide-react';
import './AdminKitchenBanner.css';

interface AdminKitchenBannerProps {
  chefName: string;
  onClose: () => void;
}

export default function AdminKitchenBanner({
  chefName,
  onClose,
}: AdminKitchenBannerProps) {
  return (
    <div className="adminKitchenBanner" role="alert">
      <div className="bannerLeft">
        <span className="adminBadge">
          <Flame size={13} />
          Admin Oversight
        </span>

        <span className="bannerText">
          Admin Oversight • Operating Kitchen KDS as Chef:{' '}
          <span className="boldChef">{chefName}</span>
        </span>

        <span className="syncIndicator">
          <span className="livePulseDot" />
          Live Database Sync Active
        </span>
      </div>

      <div className="bannerRight">
        <button
          type="button"
          className="closeViewBtn"
          onClick={onClose}
          title="Close Kitchen KDS view and return to Admin portal"
        >
          <X size={13} />
          <span>Close View</span>
        </button>
      </div>
    </div>
  );
}

