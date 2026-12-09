'use client';

import React from 'react';
import './EmptyState.css';

interface EmptyStateProps {
  onRefresh?: () => void;
  isOnline?: boolean;
  onToggleOnline?: () => void;
  riderName?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onRefresh,
  isOnline = true,
  onToggleOnline,
  riderName = 'Rider',
}) => {
  return (
    <div className="empty-state-wrapper" role="status" aria-live="polite">
      {isOnline ? (
        <>
          {/* Radar Animation Container */}
          <div className="radar-container" aria-hidden="true">
            <div className="radar-ripple radar-ripple-1" />
            <div className="radar-ripple radar-ripple-2" />
            <div className="radar-ripple radar-ripple-3" />
            <div className="radar-sweep" />

            <div className="radar-center-beacon">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="18.5" cy="17.5" r="3.5" />
                <circle cx="5.5" cy="17.5" r="3.5" />
                <circle cx="15" cy="5" r="1" />
                <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
              </svg>
            </div>
          </div>

          <div className="radar-live-pill">
            <span className="radar-pulse-dot" />
            <span>Live Radar Active • Realtime Stream</span>
          </div>

          <h2 className="empty-state-title">
            You are on duty. Ready to receive next dispatch from POS/Kitchen.
          </h2>

          <p className="empty-state-description">
            Standing by for delivery dispatches, {riderName}. The moment an order is assigned by cashier or marked Ready by the kitchen, your card will pop up here with an alert chime.
          </p>

          <div className="empty-state-actions">
            {onRefresh && (
              <button
                type="button"
                className="empty-state-btn primary"
                onClick={onRefresh}
                aria-label="Refresh deliveries feed"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="23 4 23 10 17 10" />
                  <polyline points="1 20 1 14 7 14" />
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                </svg>
                <span>Check for Runs</span>
              </button>
            )}

            {onToggleOnline && (
              <button
                type="button"
                className="empty-state-btn secondary"
                onClick={onToggleOnline}
                title="Switch to break mode"
              >
                <span>Take a Break (Go Offline)</span>
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Offline / On Break Container */}
          <div className="offline-container" aria-hidden="true">
            <div className="offline-icon-circle">
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </div>
          </div>

          <div className="offline-pill">
            <span className="offline-dot" />
            <span>Currently on Break</span>
          </div>

          <h2 className="empty-state-title">You're Currently Offline</h2>

          <p className="empty-state-description">
            Your status is paused and you will not receive new order assignments. Whenever you are ready to deliver, tap Go Online.
          </p>

          {onToggleOnline && (
            <button
              type="button"
              className="empty-state-btn online-cta"
              onClick={onToggleOnline}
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
              >
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Go Online (Ready for Orders)</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default EmptyState;
