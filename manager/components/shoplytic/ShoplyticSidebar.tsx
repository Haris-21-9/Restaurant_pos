'use client';

import React from 'react';
import Image from 'next/image';
import styles from './ShoplyticSidebar.module.css';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  LineChart,
  Megaphone,
  Percent,
  Sliders,
  HelpCircle,
  Zap,
  LogOut,
  Layers
} from 'lucide-react';

interface ShoplyticSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function ShoplyticSidebar({
  activeTab = 'dashboard',
  onTabChange,
}: ShoplyticSidebarProps) {
  const menuSections = [
    {
      title: 'Main Menu',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Live' },
        { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: '24' },
        { id: 'products', label: 'Products', icon: Package },
        { id: 'customers', label: 'Customers', icon: Users },
        { id: 'analytics', label: 'Analytics', icon: LineChart },
      ],
    },
    {
      title: 'Growth & Tools',
      items: [
        { id: 'marketing', label: 'Marketing', icon: Megaphone },
        { id: 'discounts', label: 'Discounts', icon: Percent },
        { id: 'integrations', label: 'Integrations', icon: Layers },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { id: 'settings', label: 'Settings', icon: Sliders },
        { id: 'support', label: 'Help & Support', icon: HelpCircle },
      ],
    },
  ];

  return (
    <aside className={styles.sidebar} aria-label="Shoplytic Navigation">
      {/* Brand Header */}
      <div className={styles.brandHeader}>
        <div className={styles.brandEmblem}>
          <Zap className="w-5 h-5 text-white fill-white" />
        </div>
        <div className={styles.brandTitleGroup}>
          <span className={styles.brandName}>Shoplytic</span>
          <span className={styles.brandTag}>Store Intelligence</span>
        </div>
      </div>

      {/* Nav List */}
      <div className={styles.navContainer}>
        {menuSections.map((section) => (
          <div key={section.title} className="mb-2">
            <div className={styles.navSectionTitle}>{section.title}</div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  onClick={() => onTabChange(item.id)}
                  id={`shoplytic-nav-${item.id}`}
                >
                  <div className={styles.navLeft}>
                    <Icon className={styles.navIcon} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`${styles.badge} ${
                        item.badge === 'Live' ? styles.badgeAccent : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Pro Plan Upsell Card */}
      <div className={styles.proPlanBox}>
        <div className={styles.proHeader}>
          <Zap className={styles.proIcon} />
          <span>Shoplytic Enterprise</span>
        </div>
        <p className={styles.proDesc}>
          Unlock multi-store real-time analytics, AI inventory forecasts & custom webhooks.
        </p>
        <button
          type="button"
          className={styles.proButton}
          onClick={() => alert('Enterprise plan details loaded')}
        >
          Upgrade Plan
        </button>
      </div>

      {/* User Section at Bottom */}
      <div className={styles.userSection}>
        <div className={styles.userLeft}>
          <Image
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80"
            alt="Alexander Hayes"
            width={34}
            height={34}
            unoptimized
            className={styles.avatar}
            style={{ width: '34px', height: '34px', objectFit: 'cover' }}
          />
          <div className={styles.userMeta}>
            <span className={styles.userName}>Alexander H.</span>
            <span className={styles.userRole}>Store Owner</span>
          </div>
        </div>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-300 transition-colors p-1"
          title="Sign out"
          onClick={() => alert('Signing out of Shoplytic')}
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
