'use client';

import React, { useState } from 'react';
import ShoplyticSidebar from './ShoplyticSidebar';
import ShoplyticHeader from './ShoplyticHeader';
import styles from './ShoplyticLayout.module.css';

interface ShoplyticLayoutProps {
  children: React.ReactNode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedStore: string;
  onStoreChange: (s: string) => void;
  timeframe: string;
  onTimeframeChange: (t: string) => void;
  onExport?: () => void;
}

export default function ShoplyticLayout({
  children,
  searchQuery,
  onSearchChange,
  selectedStore,
  onStoreChange,
  timeframe,
  onTimeframeChange,
  onExport,
}: ShoplyticLayoutProps) {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className={styles.root}>
      {/* Left Sidebar */}
      <ShoplyticSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Panel */}
      <div className={styles.mainPanel}>
        {/* Top Header */}
        <ShoplyticHeader
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          selectedStore={selectedStore}
          onStoreChange={onStoreChange}
          timeframe={timeframe}
          onTimeframeChange={onTimeframeChange}
          onExport={onExport}
        />

        {/* Content Body */}
        <main className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
