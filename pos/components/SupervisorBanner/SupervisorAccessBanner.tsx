'use client';

import React from 'react';
import { Shield, LogOut, CheckCircle2 } from 'lucide-react';
import { useCashierWorkspace } from '@/hooks/useCashierWorkspace';
import './SupervisorAccessBanner.css';

interface SupervisorAccessBannerProps {
  customCashierName?: string;
  customStationName?: string;
}

export default function SupervisorAccessBanner({
  customCashierName,
  customStationName,
}: SupervisorAccessBannerProps) {
  const {
    isSupervisorMode,
    isAdminView,
    targetCashierName,
    stationName,
    logSupervisorAction,
  } = useCashierWorkspace();

  if (!isSupervisorMode) return null;

  const displayName = customCashierName || targetCashierName || 'Cashier';
  const displayStation = customStationName || stationName || 'POS Terminal';

  const handleExit = async () => {
    if (isAdminView) {
      await logSupervisorAction(`Admin closed POS terminal session for ${displayName}`);
      try {
        window.close();
      } catch {
        // Fallback
      }
      const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
      window.location.href = `${adminUrl.replace(/\/+$/, '')}/pos`;
      return;
    }

    await logSupervisorAction(`Supervisor exited POS terminal session for ${displayName}`);

    const managerUrl = process.env.NEXT_PUBLIC_MANAGER_URL || 'http://localhost:3010';
    try {
      window.close();
    } catch {
      // If browser prevents closing window not opened by script
    }
    window.location.href = managerUrl;
  };

  return (
    <div className={`supervisorBanner ${isAdminView ? 'adminOversightBanner' : ''}`} role="alert">
      <div className="bannerLeft">
        <span className={`supervisorBadge ${isAdminView ? 'adminOversightBadge' : ''}`}>
          <Shield size={13} />
          {isAdminView ? 'Admin Oversight' : 'Supervisor Access'}
        </span>

        <span className="bannerText">
          {isAdminView ? (
            <>
              Admin Oversight • Operating POS Terminal as Cashier:{' '}
              <span className="boldStation">{displayName}</span>
            </>
          ) : (
            <>
              Viewing <span className="boldStation">{displayStation}</span> (Cashier:{' '}
              <span className="boldStation">{displayName}</span>)
            </>
          )}
        </span>

        <span className="syncIndicator">
          <span className="livePulseDot" />
          Live Database Sync Active
        </span>
      </div>

      <div className="bannerRight">
        <button
          type="button"
          className="exitBtn"
          onClick={handleExit}
          title={isAdminView ? "Close Cashier Terminal view and return to Admin" : "Exit Cashier Terminal and return to Manager portal"}
        >
          <LogOut size={13} />
          <span>{isAdminView ? "Close View" : "Exit Terminal"}</span>
        </button>
      </div>
    </div>
  );
}

