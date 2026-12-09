'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useSettings } from '@/context/SettingsContext';
import { useNotifications } from '@/context/NotificationContext';
import { useTodos } from '@/context/TodoContext';
import LivePosMonitorDropdown from './Sidebar/LivePosMonitorDropdown';
import styles from './Sidebar.module.css';
import { useRouter, usePathname } from 'next/navigation';
import { fetchNotifications } from '@/lib/apiService';
import { subscribeToNotifications } from '@/lib/supabaseClient';
import {
  LayoutDashboard,
  Flame,
  Monitor,
  UtensilsCrossed,
  Clock,
  Package,
  Bell,
  Settings,
  Shield,
  ListTodo,
} from 'lucide-react';

export type NavTabId =
  | 'analytics'
  | 'admin-portal'
  | 'live-kds'
  | 'live-pos'
  | 'floor-orders'
  | 'todos'
  | 'staff-shifts'
  | 'inventory-logs'
  | 'notifications'
  | 'settings'
  | 'terminal';

interface SidebarProps {
  currentTab?: string;
  onTabChange?: (tab: NavTabId) => void;
  width?: number;
  isDragging?: boolean;
  onMouseDownResizer?: (e: React.MouseEvent) => void;
  onDoubleClickResizer?: () => void;
  urgentTicketsCount?: number;
  activeOrdersCount?: number;
  activeStaffCount?: number;
}

export default function Sidebar({
  currentTab = 'analytics',
  onTabChange,
  width = 240,
  isDragging = false,
  onMouseDownResizer,
  onDoubleClickResizer,
  urgentTicketsCount = 0,
  activeOrdersCount = 0,
  activeStaffCount = 0,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { settings } = useSettings();

  const brandName =
    settings.restaurant_name ||
    settings.app_name ||
    settings.restaurantName ||
    settings.name ||
    'Restaurant';

  const brandLogo =
    settings.manager_logo ||
    settings.logo_url ||
    settings.app_logo ||
    settings.restaurantLogo ||
    settings.favicon_url ||
    settings.app_favicon ||
    '/favicon.ico';

  const [logoFailed, setLogoFailed] = useState(false);
  const { unreadCount: unreadNotificationsCount } = useNotifications();
  const { stats: todoStats } = useTodos();

  useEffect(() => {
    setLogoFailed(false);
  }, [brandLogo]);

  const isCollapsed = width < 180 && width > 0;
  const isHidden = width === 0;

  interface NavItem {
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    href?: string;
    badge?: string;
    badgeType?: 'blue' | 'green' | 'amber' | 'red';
  }

  interface NavCategory {
    title: string;
    items: NavItem[];
  }

  // Categorized navigation matching admin sidebar structure
  const navCategories: NavCategory[] = [
    {
      title: 'ANALYTICS',
      items: [
        {
          id: 'analytics',
          label: 'Overview Analytics',
          icon: LayoutDashboard,
          href: '/',
          badge: 'Live',
          badgeType: 'blue',
        },
      ],
    },
    {
      title: 'MONITORING',
      items: [
        {
          id: 'admin-portal',
          label: 'Admin Terminal',
          icon: Shield,
          badge: 'Admin ↗',
          badgeType: 'blue',
        },
        {
          id: 'live-kds',
          label: `Live ${settings.kitchen_brand_name || 'KDS'} Monitor`,
          icon: Flame,
          badge: 'Kitchen ↗',
          badgeType: 'green',
        },
        {
          id: 'live-pos',
          label: `Live ${settings.pos_brand_name || 'POS'} Monitor`,
          icon: Monitor,
          badge: 'Terminal ↗',
          badgeType: 'green',
        },
      ],
    },
    {
      title: 'OPERATIONS',
      items: [
        {
          id: 'floor-orders',
          label: 'Floor Orders',
          icon: UtensilsCrossed,
          href: '/floor-orders',
          badge: activeOrdersCount > 0 ? `${activeOrdersCount} Open` : '0 Open',
          badgeType: 'amber',
        },
        {
          id: 'todos',
          label: 'Operational Todos',
          icon: ListTodo,
          href: '/todo',
          badge:
            todoStats.urgent > 0
              ? `${todoStats.urgent} Urgent`
              : todoStats.pending > 0
              ? `${todoStats.pending} Open`
              : undefined,
          badgeType: todoStats.urgent > 0 ? 'red' : 'amber',
        },
      ],
    },
    {
      title: 'MANAGEMENT',
      items: [
        {
          id: 'staff-shifts',
          label: 'Staff Shifts & Attendance',
          icon: Clock,
          href: '/staff-shifts',
          badge: activeStaffCount > 0 ? `${activeStaffCount} Active` : 'Active',
          badgeType: 'green',
        },
        {
          id: 'inventory-logs',
          label: 'Inventory Logs',
          icon: Package,
          href: '/inventory-logs',
          badge: 'Read-Only',
          badgeType: 'blue',
        },
      ],
    },
    {
      title: 'SYSTEM',
      items: [
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          href: '/notifications',
          badge: unreadNotificationsCount > 0 ? `${unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}` : undefined,
          badgeType: 'red',
        },
        {
          id: 'settings',
          label: 'Page Settings',
          icon: Settings,
          href: '/settings',
          badge: 'Theme',
          badgeType: 'blue',
        },
      ],
    },
  ];

  const handleNavClick = (link: NavItem, e: React.MouseEvent) => {
    e.preventDefault();
    if (link.id === 'admin-portal') {
      const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
      const name = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || 'Manager' : 'Manager';
      const email = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || '' : '';
      const code = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || '' : '';
      window.open(
        `${adminUrl}/?auth_token=${encodeURIComponent(token)}&user_name=${encodeURIComponent(name)}&user_role=Manager&user_email=${encodeURIComponent(email)}&employee_code=${encodeURIComponent(code)}&source=manager_sidebar`,
        '_blank'
      );
      return;
    }
    if (link.id === 'live-kds') {
      const kdsUrl = process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001';
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
      const name = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || 'Manager' : 'Manager';
      const email = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || '' : '';
      const code = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || '' : '';
      window.open(
        `${kdsUrl}/?auth_token=${encodeURIComponent(token)}&user_name=${encodeURIComponent(name)}&user_role=Manager&user_email=${encodeURIComponent(email)}&employee_code=${encodeURIComponent(code)}&source=manager_sidebar`,
        '_blank'
      );
      return;
    }
    if (link.id === 'live-pos') {
      const posUrl = process.env.NEXT_PUBLIC_POS_URL || 'http://localhost:3000';
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
      const name = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || 'Manager' : 'Manager';
      const email = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || '' : '';
      const code = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || '' : '';
      window.open(
        `${posUrl}/?auth_token=${encodeURIComponent(token)}&user_name=${encodeURIComponent(name)}&user_role=Manager&user_email=${encodeURIComponent(email)}&employee_code=${encodeURIComponent(code)}&source=manager_sidebar`,
        '_blank'
      );
      return;
    }
    if (link.href) {
      router.push(link.href);
      return;
    }
    // Terminal monitors (Live KDS & Live POS)
    if (pathname !== '/') {
      router.push(`/?tab=${link.id}`);
    } else if (onTabChange) {
      onTabChange(link.id);
    }
  };

  return (
    <aside
      className={`${styles.sidebarContainer} ${isCollapsed ? styles.collapsed : ''}`}
      style={{
        width: `${width}px`,
        transform: isHidden ? 'translateX(-100%)' : 'translateX(0)',
        visibility: isHidden ? 'hidden' : 'visible',
        transition: isDragging
          ? 'none'
          : 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      aria-label="Operational Navigation"
      id="fixed-manager-sidebar"
    >
      {/* Brand Header with dynamic logo and title */}
      <div className={styles.brandHeader}>
        <div className={styles.brandLogoWrapper} title={brandName}>
          <Image
            src={logoFailed ? '/favicon.ico' : brandLogo}
            alt={brandName}
            width={36}
            height={36}
            className={styles.brandLogoImg}
            priority
            unoptimized
            onError={() => setLogoFailed(true)}
          />
        </div>
        {!isCollapsed && width >= 180 && (
          <div className={styles.brandInfo}>
            <span className={styles.brandName} title={brandName}>
              {brandName}
            </span>
          </div>
        )}
      </div>

      {/* Nav List with Categorized Sections matching Admin Sidebar */}
      <nav className={styles.navSection}>
        {navCategories.map((category) => (
          <div key={category.title} className={styles.categoryGroup}>
            {!isCollapsed && width >= 180 && (
              <div className={styles.categoryHeader}>{category.title}</div>
            )}
            {category.items.map((link) => {
              const Icon = link.icon;
              const isActive = link.href
                ? link.href === '/'
                  ? pathname === '/' && (currentTab === 'analytics' || !currentTab)
                  : pathname === link.href || pathname.startsWith(`${link.href}/`)
                : currentTab === link.id;

              const getBadgeClass = (type?: string) => {
                switch (type) {
                  case 'green':
                    return styles.badgeGreen;
                  case 'amber':
                    return styles.badgeAmber;
                  case 'red':
                    return styles.badgeRed;
                  case 'blue':
                  default:
                    return styles.badgeBlue;
                }
              };

              if (link.id === 'live-pos') {
                return (
                  <div key={link.id} id={`nav-${link.id}`}>
                    <LivePosMonitorDropdown isCollapsed={isCollapsed} />
                  </div>
                );
              }

              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={(e) => handleNavClick(link, e)}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  id={`nav-${link.id}`}
                  title={isCollapsed ? link.label : undefined}
                >
                  <div className={styles.navItemLeft}>
                    <Icon className={styles.navIcon} />
                    {!isCollapsed && width >= 180 && <span>{link.label}</span>}
                  </div>

                  {!isCollapsed && width >= 180 && link.badge && (
                    <span
                      className={`${styles.badge} ${link.id === 'notifications'
                          ? styles.unreadNavBadge
                          : getBadgeClass(link.badgeType)
                        }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Splitter Edge on sidebar border */}
      {!isHidden && (
        <div
          className={`${styles.resizerHandle} ${isDragging ? styles.resizerActive : ''}`}
          onMouseDown={onMouseDownResizer}
          onDoubleClick={onDoubleClickResizer}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
        >
          <div className={styles.resizerGrip} />
        </div>
      )}
    </aside>
  );
}
