'use client';

import React from 'react';
import { NotificationCategory } from '@/lib/types';
import styles from './NotificationFilterTabs.module.css';
import {
  Bell,
  Clock,
  Bike,
  KeyRound,
  Flame,
  Package,
  Layers,
} from 'lucide-react';

export type FilterCategory = 'ALL' | NotificationCategory;

interface NotificationFilterTabsProps {
  activeCategory: FilterCategory;
  onSelectCategory: (category: FilterCategory) => void;
  counts: Record<string, number>;
}

export default function NotificationFilterTabs({
  activeCategory,
  onSelectCategory,
  counts,
}: NotificationFilterTabsProps) {
  const tabs: { id: FilterCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ALL', label: 'All Alerts', icon: Layers },
    { id: 'SHIFT_EXCEPTION', label: 'Shift Exceptions', icon: Clock },
    { id: 'DELIVERY_ISSUE', label: 'Delivery COD', icon: Bike },
    { id: 'VOID_REQUEST', label: 'Void Requests', icon: KeyRound },
    { id: 'KITCHEN_DELAY', label: 'Kitchen Delays', icon: Flame },
    { id: 'INVENTORY_ALERT', label: 'Inventory Stock', icon: Package },
  ];

  return (
    <div className={styles.tabsContainer} role="tablist" aria-label="Notification Categories">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const count = counts[tab.id] ?? 0;
        const isActive = activeCategory === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`}
            onClick={() => onSelectCategory(tab.id)}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
            <span className={styles.tabCount}>{count}</span>
          </button>
        );
      })}
    </div>
  );
}

