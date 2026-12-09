'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/context/ThemeContext';
import AdminProfileWidget from './AdminProfileWidget';
import NotificationDropdown from './NotificationDropdown';
import styles from './Header.module.css';
import { Menu, Sun, Moon, Search, X, Settings } from 'lucide-react';

export type SecondaryTab =
  | 'executive-overview'
  | 'floor-orders'
  | 'live-kds'
  | 'shift-status';

interface HeaderProps {
  activeTab?: SecondaryTab;
  onTabChange?: (tab: SecondaryTab) => void;
  criticalOrdersCount?: number;
  onOpenStaffRoster?: () => void;
  onEmergencyOverride?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  sidebarWidth?: number;
  isDragging?: boolean;
}

export default function Header({
  onOpenStaffRoster,
  isSidebarCollapsed = false,
  onToggleSidebar,
  searchQuery = '',
  onSearchChange,
  sidebarWidth = 240,
  isDragging = false,
}: HeaderProps) {
  const { settings } = useSettings();
  const { theme, toggleTheme } = useTheme();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keep local search synchronized with external prop if provided
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Global Ctrl+K / Cmd+K shortcut to focus search input
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalSearch(val);
    if (onSearchChange) onSearchChange(val);
  };

  const handleClear = () => {
    setLocalSearch('');
    if (onSearchChange) onSearchChange('');
    searchInputRef.current?.focus();
  };

  return (
    <header
      className={styles.headerContainer}
      role="banner"
      style={{
        left: `${sidebarWidth}px`,
        transition: isDragging
          ? 'none'
          : 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Left: Sidebar Toggle & Search Field */}
      <div className={styles.leftGroup}>
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={styles.sidebarToggleBtn}
            title={isSidebarCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Global Search Field replacing brand identity */}
        <div className={styles.searchContainer}>
          <Search className={styles.searchIcon} />
          <input
            ref={searchInputRef}
            type="text"
            className={styles.searchInput}
            placeholder="Search orders, tables, cashiers, tickets..."
            value={localSearch}
            onChange={handleInputChange}
            id="navbar-search-field"
            aria-label="Search dashboard"
          />
          {localSearch ? (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={handleClear}
              title="Clear search"
              aria-label="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className={styles.shortcutBadge} title="Press Ctrl+K to search">
              Ctrl K
            </span>
          )}
        </div>
      </div>

      {/* Right Group: Notification Bell, Theme Switcher, Page Settings with Gear Icon & Manager Profile Widget */}
      <div className={styles.rightGroup}>
        {/* Live Notification Bell Dropdown */}
        <NotificationDropdown />

        {/* Page Appearance Settings Button with Clean Gear Icon */}
        <Link
          href="/settings"
          className={styles.settingsBtn}
          title="Page Appearance Settings (Theme, Gradients & Colors)"
          aria-label="Page Settings"
          id="navbar-btn-settings"
        >
          <div className={styles.settingsFaviconBox}>
            <Settings className="w-4 h-4 text-sky-400" />
          </div>
        </Link>

        {/* Theme Toggle Button (Dark / Light Mode) */}
        <button
          type="button"
          onClick={toggleTheme}
          className={styles.themeToggleBtn}
          title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform hover:rotate-45" />
          ) : (
            <Moon className="w-4 h-4 text-sky-500 transition-transform hover:-rotate-12" />
          )}
        </button>

        {/* Manager Profile Widget with Circular Avatar & View-Only Badge */}
        <AdminProfileWidget onOpenStaffRoster={onOpenStaffRoster} />
      </div>
    </header>
  );
}
