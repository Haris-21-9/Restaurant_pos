'use client';

import React, { useState, useRef, useCallback } from 'react';
import Sidebar, { NavTabId } from './Sidebar';
import Header, { SecondaryTab } from './Header';
import StaffRosterModal from './StaffRosterModal';
import EmergencyOverrideModal from './EmergencyOverrideModal';
import RealtimeNotificationToast from './RealtimeNotificationToast';
import { StaffMember } from '@/lib/types';
import styles from './ManagerLayoutShell.module.css';

interface ManagerLayoutShellProps {
  children: React.ReactNode;
  activeNavTab?: NavTabId;
  onNavTabChange?: (tab: NavTabId) => void;
  activeSecondaryTab?: SecondaryTab;
  onSecondaryTabChange?: (tab: SecondaryTab) => void;
  urgentTicketsCount?: number;
  activeOrdersCount?: number;
  activeStaffCount?: number;
  staffList?: StaffMember[];
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export default function ManagerLayoutShell({
  children,
  activeNavTab = 'analytics',
  onNavTabChange,
  activeSecondaryTab = 'executive-overview',
  onSecondaryTabChange,
  urgentTicketsCount = 0,
  activeOrdersCount = 0,
  activeStaffCount = 0,
  staffList = [],
  searchQuery = '',
  onSearchChange,
}: ManagerLayoutShellProps) {
  // Sidebar draggable width state (default 260px)
  const [sidebarWidth, setSidebarWidth] = useState<number>(260);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const lastOpenWidth = useRef<number>(260);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartWidthRef = useRef<number>(260);

  const [isStaffRosterOpen, setIsStaffRosterOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  // Google DevTools style drag-to-resize and drag-to-open logic
  const handleMouseDownResizer = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartWidthRef.current = sidebarWidth;
    setIsDragging(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      moveEvent.preventDefault();

      const deltaX = moveEvent.clientX - dragStartXRef.current;
      let nextWidth = dragStartWidthRef.current + deltaX;

      if (nextWidth < 45) {
        nextWidth = 0; // snap to closed if dragged to the far left
      } else if (nextWidth < 76 && nextWidth >= 45) {
        nextWidth = 76; // compact icon-only mode
      } else if (nextWidth > 500) {
        nextWidth = 500; // max limit
      }

      setSidebarWidth(nextWidth);
      if (nextWidth >= 160) {
        lastOpenWidth.current = nextWidth;
      }
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      const deltaX = upEvent.clientX - dragStartXRef.current;
      isDraggingRef.current = false;
      setIsDragging(false);

      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      // If clicked without dragging on the closed edge trigger, open sidebar
      if (dragStartWidthRef.current === 0 && Math.abs(deltaX) < 5) {
        setSidebarWidth(lastOpenWidth.current || 260);
      }
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [sidebarWidth]);

  const handleToggleSidebar = useCallback(() => {
    setSidebarWidth((prev) => (prev > 0 ? 0 : lastOpenWidth.current || 260));
  }, []);

  const handleSidebarNavChange = (tabId: NavTabId) => {
    if (onNavTabChange) {
      onNavTabChange(tabId);
    }
    if (tabId === 'staff-shifts') {
      setIsStaffRosterOpen(true);
    }
  };

  return (
    <div className={styles.shellContainer}>
      {/* Draggable Divider Edge between sidebar and main content */}
      <div
        className={`${styles.floatingResizer} ${isDragging ? styles.resizerActive : ''}`}
        style={{
          left: sidebarWidth > 0 ? `${sidebarWidth - 3}px` : '0px',
        }}
        onMouseDown={handleMouseDownResizer}
        onDoubleClick={handleToggleSidebar}
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={sidebarWidth}
        aria-label="Resize sidebar"
      >
        <div className={styles.floatingResizerLine} />
      </div>

      {/* Full-screen invisible drag shield while dragging */}
      {isDragging && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            cursor: 'col-resize',
            userSelect: 'none',
          }}
        />
      )}

      {/* STEP 1: Fixed, Draggable Left Sidebar */}
      <Sidebar
        currentTab={activeNavTab}
        onTabChange={handleSidebarNavChange}
        width={sidebarWidth}
        isDragging={isDragging}
        onMouseDownResizer={handleMouseDownResizer}
        onDoubleClickResizer={handleToggleSidebar}
        urgentTicketsCount={urgentTicketsCount}
        activeOrdersCount={activeOrdersCount}
        activeStaffCount={activeStaffCount}
      />

      {/* Main Right Panel dynamically offset by sidebar width */}
      <div
        className={styles.mainPanel}
        style={{
          marginLeft: `${sidebarWidth}px`,
          width: `calc(100vw - ${sidebarWidth}px)`,
          transition: isDragging
            ? 'none'
            : 'margin-left 0.2s cubic-bezier(0.4, 0, 0.2, 1), width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* STEP 2: Top Navbar Component */}
        <Header
          activeTab={activeSecondaryTab}
          onTabChange={onSecondaryTabChange}
          criticalOrdersCount={urgentTicketsCount}
          onOpenStaffRoster={() => setIsStaffRosterOpen(true)}
          onEmergencyOverride={() => setIsEmergencyModalOpen(true)}
          isSidebarCollapsed={sidebarWidth < 180}
          onToggleSidebar={handleToggleSidebar}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          sidebarWidth={sidebarWidth}
          isDragging={isDragging}
        />

        {/* Content Area */}
        <main className={styles.pageContainer}>
          {children}
        </main>
      </div>

      {/* Global Staff Shift & Attendance Modal */}
      <StaffRosterModal
        staffList={staffList}
        isOpen={isStaffRosterOpen}
        onClose={() => setIsStaffRosterOpen(false)}
      />

      {/* Global Emergency Alert / Override Modal */}
      <EmergencyOverrideModal
        order={null}
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        onSubmitOverride={(action, reason) => {
          alert(`Operational Override Logged: ${action.toUpperCase()} - ${reason}`);
        }}
      />
      {/* Real-time Floating Urgent Notification HUD Toast */}
      <RealtimeNotificationToast />
    </div>
  );
}
