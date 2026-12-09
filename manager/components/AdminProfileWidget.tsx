'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import ManagerProfileModal from './ManagerProfileModal';
import styles from './AdminProfileWidget.module.css';
import { User, LogOut, ShieldCheck, LayoutDashboard } from 'lucide-react';

interface AdminProfileWidgetProps {
  onOpenStaffRoster?: () => void;
  onViewProfile?: () => void;
  onLogout?: () => void;
}

export default function AdminProfileWidget({
  onOpenStaffRoster,
  onViewProfile,
  onLogout,
}: AdminProfileWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const { manager, logout } = useAuth();
  const widgetRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (widgetRef.current && !widgetRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleProfileClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);
    setIsProfileModalOpen(true);
    if (onViewProfile) {
      onViewProfile();
    }
  };

  const handleLogoutClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      logout();
    }
  };

  return (
    <div
      ref={widgetRef}
      className={styles.widgetContainer}
      onClick={() => setIsOpen((prev) => !prev)}
      id="manager-profile-widget"
      role="button"
      tabIndex={0}
      aria-haspopup="true"
      aria-expanded={isOpen}
      title={`Authenticated: ${manager.name} (${manager.role})`}
    >
      {/* Profile Circle with online status indicator */}
      <div className={styles.avatarWrapper}>
        <div className={styles.avatarCircle}>
          {manager.avatar ? (
            <Image
              src={manager.avatar}
              alt={manager.name || 'Manager Profile'}
              width={36}
              height={36}
              unoptimized
              className={styles.avatarImage}
              style={{ width: '36px', height: '36px', objectFit: 'cover' }}
            />
          ) : (
            <div className={styles.avatarFallback}>
              <User className="w-4 h-4 text-sky-400" />
            </div>
          )}
        </div>

        {manager.isOnline && (
          <div className={styles.onlineStatusContainer} title="Status: Online">
            <span className={styles.onlinePing} aria-hidden="true" />
            <span className={styles.onlineDot} />
          </div>
        )}
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={styles.dropdownMenu}
          onClick={(e) => e.stopPropagation()}
          role="menu"
          aria-label="Profile options"
        >
          <div className={styles.dropdownHeader}>
            <div className={styles.headerName}>{manager.name}</div>
            <div className={styles.headerRole}>
              {manager.role} &bull; {manager.employeeCode || 'EMP-PQ809'}
            </div>
            <div className={styles.headerEmail}>{manager.email || 'asad@gmail.com'}</div>
          </div>

          {/* Option 1: Profile Details */}
          <button
            type="button"
            className={styles.menuItem}
            onClick={handleProfileClick}
            role="menuitem"
            id="menu-item-profile"
          >
            <User className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Profile Details</span>
          </button>

          {/* Option 2: Admin Terminal Link */}
          <a
            href={process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080'}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.menuItem}
            onClick={() => setIsOpen(false)}
            role="menuitem"
            id="menu-item-admin"
          >
            <LayoutDashboard className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Admin Terminal (Port 8080) ↗</span>
          </a>

          {onOpenStaffRoster && (
            <button
              type="button"
              className={styles.menuItem}
              onClick={() => {
                setIsOpen(false);
                onOpenStaffRoster();
              }}
              role="menuitem"
              id="menu-item-roster"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Shift Roster</span>
            </button>
          )}

          <div className={styles.menuDivider} />

          {/* Option 2: Logout */}
          <button
            type="button"
            className={`${styles.menuItem} ${styles.menuItemDanger}`}
            onClick={handleLogoutClick}
            role="menuitem"
            id="menu-item-logout"
          >
            <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Logout to Terminal</span>
          </button>
        </div>
      )}

      {/* Store Manager Profile & Database Credentials Modal */}
      <ManagerProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
