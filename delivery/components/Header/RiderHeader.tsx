'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { StatusFilter } from '../../types';
import { useDeliveryBranding } from '../DeliveryBrandingProvider';
import './RiderHeader.css';

interface RiderHeaderProps {
  activeCount: number;
  onLogout: () => void;
  activeFilter: StatusFilter;
  onFilterChange: (filter: StatusFilter) => void;
  riderName?: string;
  riderPhone?: string;
  riderCode?: string;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  collapsedCardItems?: boolean;
  onToggleCollapsedItems?: () => void;
  isOnline?: boolean;
  onToggleOnline?: () => void;
}

export const RiderHeader: React.FC<RiderHeaderProps> = ({
  activeCount,
  onLogout,
  activeFilter,
  onFilterChange,
  riderName = 'Rider',
  riderPhone = '',
  riderCode = '',
  theme = 'light',
  onToggleTheme,
  collapsedCardItems = false,
  onToggleCollapsedItems,
  isOnline = true,
  onToggleOnline,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { deliveryBrandName, brandLogo } = useDeliveryBranding();

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Handle Escape key to close modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isLogoutModalOpen) setIsLogoutModalOpen(false);
        if (isProfileModalOpen) setIsProfileModalOpen(false);
        if (isDropdownOpen) setIsDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLogoutModalOpen, isProfileModalOpen, isDropdownOpen]);

  // Extract rider initials for avatar
  const initials = riderName
    .replace(/[()]/g, '')
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'RD';

  return (
    <>
      <header className="rider-header" role="banner">
        <div className="rider-header-inner">
          {/* Left: Brand Icon/Logo + Title & Active Counter */}
          <div className="rider-header-left">
            <div className="rider-brand-icon" aria-hidden="true" style={{ overflow: 'hidden' }} suppressHydrationWarning>
              {brandLogo ? (
                <img
                  src={brandLogo}
                  alt="Brand Logo"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                />
              ) : (
                <svg
                  width="22"
                  height="22"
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
              )}
            </div>
            <div className="rider-header-titles">
              <div className="rider-title-row">
                <h1 className="rider-title" suppressHydrationWarning>{deliveryBrandName || 'Delivery Terminal'}</h1>
                <span
                  className="rider-badge-count"
                  title={`${activeCount} active assigned orders`}
                >
                  Active: {activeCount}
                </span>
              </div>
              <p className="rider-subtitle" suppressHydrationWarning>{riderName}{riderCode ? ` (${riderCode})` : ''} • Realtime Connected</p>
            </div>
          </div>

          {/* Center: Desktop Filters (Only shown on desktop / laptop) */}
          <nav className="rider-filter-tabs" aria-label="Order filters">
            <button
              type="button"
              className={`rider-filter-tab ${activeFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => onFilterChange('ALL')}
            >
              All Active ({activeCount})
            </button>
            <button
              type="button"
              className={`rider-filter-tab ${activeFilter === 'ASSIGNED' ? 'active' : ''}`}
              onClick={() => onFilterChange('ASSIGNED')}
            >
              Assigned
            </button>
            <button
              type="button"
              className={`rider-filter-tab ${activeFilter === 'PICKED_UP' ? 'active' : ''}`}
              onClick={() => onFilterChange('PICKED_UP')}
            >
              Picked Up
            </button>
            <button
              type="button"
              className={`rider-filter-tab ${activeFilter === 'OUT_FOR_DELIVERY' ? 'active' : ''}`}
              onClick={() => onFilterChange('OUT_FOR_DELIVERY')}
            >
              Out for Delivery
            </button>
            <button
              type="button"
              className={`rider-filter-tab ${activeFilter === 'COMPLETED' ? 'active' : ''}`}
              onClick={() => onFilterChange('COMPLETED')}
            >
              History
            </button>
          </nav>

          {/* Right: Theme Toggle & Profile Circle */}
          <div className="rider-header-right">
            {/* Dark / Light Mode Favicon Button */}
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label={`Toggle theme: currently ${theme} mode`}
            >
              {theme === 'dark' ? (
                // Sun Icon (when currently dark, to switch to light)
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="theme-icon sun"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                // Moon Icon (when currently light, to switch to dark)
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="theme-icon moon"
                  aria-hidden="true"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {/* Profile Circle & Dropdown Wrapper */}
            <div className="rider-profile-wrapper" ref={dropdownRef}>
              <button
                type="button"
                className={`rider-profile-circle-btn ${isDropdownOpen ? 'active' : ''}`}
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                title="Account menu"
                aria-expanded={isDropdownOpen}
                aria-haspopup="true"
              >
                <span className="rider-avatar-initials" suppressHydrationWarning>{initials}</span>
                <span className="rider-avatar-ring-indicator" aria-hidden="true" />
              </button>

              {/* Invisible Dropdown on Circle */}
              <div
                className={`rider-profile-dropdown ${isDropdownOpen ? 'open' : ''}`}
                role="menu"
                aria-label="Profile options"
              >
                <div className="dropdown-user-header">
                  <div className="dropdown-user-avatar" suppressHydrationWarning>{initials}</div>
                  <div className="dropdown-user-meta">
                    <span className="dropdown-user-name" suppressHydrationWarning>{riderName}</span>
                    <span className="dropdown-user-role">Active Courier</span>
                  </div>
                </div>

                <div className="dropdown-divider" />

                {/* Option 1: My Profile with favicon */}
                <button
                  type="button"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    window.location.href = '/profile';
                  }}
                >
                  <svg
                    className="dropdown-item-icon"
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>My Profile &amp; Settings</span>
                </button>

                {/* Option 2: Logout with favicon */}
                <button
                  type="button"
                  className="dropdown-item logout"
                  role="menuitem"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsLogoutModalOpen(true);
                  }}
                >
                  <svg
                    className="dropdown-item-icon logout-icon"
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Modal: My Profile Preview */}
      {isProfileModalOpen && (
        <div
          className="profile-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsProfileModalOpen(false)}
        >
          <div
            className="profile-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="profile-modal-header">
              <div className="profile-modal-avatar">{initials}</div>
              <div className="profile-modal-title-group">
                <h3 className="profile-modal-name">{riderName}</h3>
                <span className="profile-modal-badge">Rider Assigned</span>
              </div>
              <button
                type="button"
                className="profile-modal-close"
                onClick={() => setIsProfileModalOpen(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="profile-modal-body">
              {riderCode && (
                <div className="profile-detail-row">
                  <span className="detail-label">Staff Code</span>
                  <span className="detail-val" style={{ fontFamily: 'monospace', fontWeight: 700 }}>{riderCode}</span>
                </div>
              )}
              {riderPhone && (
                <div className="profile-detail-row">
                  <span className="detail-label">Phone</span>
                  <span className="detail-val">{riderPhone}</span>
                </div>
              )}
              <div className="profile-detail-row">
                <span className="detail-label">Assigned Vehicle</span>
                <span className="detail-val">Motorcycle</span>
              </div>
              <div className="profile-detail-row">
                <span className="detail-label">Station</span>
                <span className="detail-val">Dispatch Station</span>
              </div>
              <div className="profile-detail-row">
                <span className="detail-label">Terminal Version</span>
                <span className="detail-val">v2.4 (Next.js App Router)</span>
              </div>
              <div className="profile-detail-row">
                <span className="detail-label">Active Theme</span>
                <span className="detail-val" style={{ textTransform: 'capitalize' }}>{theme} Mode</span>
              </div>

            </div>

            <div className="profile-modal-footer" style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="profile-modal-done-btn"
                onClick={() => setIsProfileModalOpen(false)}
                style={{ background: 'var(--bg-surface, #f1f5f9)', color: 'var(--text-primary, #0f172a)' }}
              >
                Close
              </button>
              <button
                type="button"
                className="profile-modal-done-btn"
                onClick={() => {
                  window.location.href = '/profile';
                }}
              >
                Edit Full Profile →
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal: Logout Confirmation */}
      {isLogoutModalOpen && (
        <div
          className="logout-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
          onClick={() => setIsLogoutModalOpen(false)}
        >
          <div
            className="logout-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="logout-modal-icon-badge" aria-hidden="true">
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
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>

            <h3 id="logout-dialog-title" className="logout-modal-title">
              Confirm Logout
            </h3>
            <p className="logout-modal-text">
              Are you sure you want to log out of the delivery terminal? You will need to sign back in to view active deliveries and accept new orders.
            </p>

            <div className="logout-modal-actions">
              {/* Cancel Button with favicon/icon */}
              <button
                type="button"
                className="logout-modal-btn-cancel"
                onClick={() => setIsLogoutModalOpen(false)}
              >
                <svg
                  className="logout-modal-btn-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>Cancel</span>
              </button>

              {/* Logout Button with favicon/icon */}
              <button
                type="button"
                className="logout-modal-btn-confirm"
                onClick={() => {
                  setIsLogoutModalOpen(false);
                  onLogout();
                }}
              >
                <svg
                  className="logout-modal-btn-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
