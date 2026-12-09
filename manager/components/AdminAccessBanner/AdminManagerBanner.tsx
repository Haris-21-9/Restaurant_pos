'use client';

import React from 'react';
import { Shield, X, Radio } from 'lucide-react';
import './AdminManagerBanner.css';

interface AdminManagerBannerProps {
  managerName: string;
  onClose: () => void;
}

export default function AdminManagerBanner({
  managerName,
  onClose,
}: AdminManagerBannerProps) {
  return (
    <div className="adminManagerBanner" role="alert">
      <div className="bannerLeft">
        <span className="adminBadge">
          <Shield size={13} />
          Admin Oversight
        </span>

        <span className="bannerText">
          Admin Oversight • Viewing Manager Dashboard as{' '}
          <span className="boldManager">{managerName}</span>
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
          title="Close Manager view and return to Admin portal"
        >
          <X size={13} />
          <span>Close View</span>
        </button>
      </div>
    </div>
  );
}

