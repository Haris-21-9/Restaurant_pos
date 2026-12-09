'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, LogOut, Settings, UserCog, ShieldCheck, Sparkles, ChevronDown } from 'lucide-react';
import KitchenProfileModal, { ManagerProfile } from './KitchenProfileModal';

interface KitchenProfileWidgetProps {
  isDark: boolean;
  onLogout: () => void;
  onOpenKdsSettings?: () => void;
}

const DEFAULT_MANAGER: ManagerProfile = {
  id: 13,
  name: 'Asad',
  role: 'Store Manager',
  employeeCode: 'EMP-PQ809',
  email: 'asad@gmail.com',
  phone: '+92 300 2312122',
  department: 'Kitchen & Operations',
  shiftTiming: 'Morning (09:00 AM - 05:00 PM)',
  status: 'Active',
  password: 'password123',
  avatar: '',
  isOnline: true,
};

// Safe client-side JWT parser
function parseJwtPayload(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export default function KitchenProfileWidget({
  isDark,
  onLogout,
  onOpenKdsSettings,
}: KitchenProfileWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [manager, setManager] = useState<ManagerProfile>(DEFAULT_MANAGER);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize manager profile from URL params, localStorage, or JWT payload
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      let initialData: Partial<ManagerProfile> = {};

      // 1. Check cached manager profile
      const savedProfile = localStorage.getItem('manager_profile');
      if (savedProfile) {
        try {
          initialData = { ...initialData, ...JSON.parse(savedProfile) };
        } catch {}
      }

      // 2. Check pos_current_manager_data
      const posMgrData = localStorage.getItem('pos_current_manager_data');
      if (posMgrData) {
        try {
          initialData = { ...initialData, ...JSON.parse(posMgrData) };
        } catch {}
      }

      // 3. Check individual localStorage keys
      const savedName = localStorage.getItem('pos_current_cashier') || localStorage.getItem('user_name');
      const savedRole = localStorage.getItem('pos_current_role') || localStorage.getItem('user_role');
      const savedEmail = localStorage.getItem('pos_current_email') || localStorage.getItem('user_email');
      const savedCode = localStorage.getItem('pos_current_code') || localStorage.getItem('employee_code');
      const savedAvatar = localStorage.getItem('pos_current_avatar') || localStorage.getItem('user_avatar');

      if (savedName) initialData.name = savedName;
      if (savedRole) initialData.role = savedRole;
      if (savedEmail) initialData.email = savedEmail;
      if (savedCode) initialData.employeeCode = savedCode;
      if (savedAvatar) initialData.avatar = savedAvatar;

      // 4. Check URL Query Parameters
      const params = new URLSearchParams(window.location.search);
      const urlName = params.get('user_name') || params.get('name');
      const urlRole = params.get('user_role') || params.get('role');
      const urlEmail = params.get('user_email') || params.get('email');
      const urlCode = params.get('employee_code') || params.get('code');
      const urlAvatar = params.get('user_avatar') || params.get('avatar');

      if (urlName) initialData.name = urlName;
      if (urlRole) initialData.role = urlRole;
      if (urlEmail) initialData.email = urlEmail;
      if (urlCode) initialData.employeeCode = urlCode;
      if (urlAvatar) initialData.avatar = urlAvatar;

      // 5. Check Token JWT payload
      const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
      if (token) {
        const decoded = parseJwtPayload(token);
        if (decoded) {
          if (!initialData.name && decoded.name) initialData.name = decoded.name;
          if (!initialData.email && decoded.email) initialData.email = decoded.email;
          if (!initialData.role && decoded.role) initialData.role = decoded.role;
          if (!initialData.avatar && decoded.avatar) initialData.avatar = decoded.avatar;
          if (!initialData.employeeCode && decoded.employee_code) initialData.employeeCode = decoded.employee_code;
        }
      }

      setManager((prev) => ({
        ...prev,
        ...initialData,
        isOnline: true,
      }));
    } catch {}
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getInitials = useCallback((name: string) => {
    const parts = (name || 'Store Manager').trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (name || 'SM').slice(0, 2).toUpperCase();
  }, []);

  const handleUpdateManager = (updated: ManagerProfile) => {
    setManager(updated);
  };

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        {/* Profile Circle Button (Replacing Clock Out) */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`group relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 cursor-pointer active:scale-95 ${
            isOpen
              ? 'ring-2 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-md shadow-orange-500/25'
              : 'border-2 border-slate-200 hover:border-orange-400 dark:border-slate-700 dark:hover:border-orange-500'
          }`}
          title={`Logged in as ${manager.name} (${manager.role})`}
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          {/* Avatar Image or Initials Badge */}
          {manager.avatar ? (
            <img
              src={manager.avatar}
              alt={manager.name}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-orange-600 text-white font-black text-xs shadow-inner">
              {getInitials(manager.name)}
            </div>
          )}

          {/* Active Online Status Indicator Dot */}
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
        </button>

        {/* Invisible Dropdown (Appears on click) */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className={`absolute right-0 mt-2.5 w-64 rounded-2xl border p-2.5 shadow-2xl z-50 backdrop-blur-md ${
                isDark
                  ? 'border-slate-800 bg-slate-900/95 text-slate-100 shadow-black/60'
                  : 'border-slate-200 bg-white/95 text-slate-800 shadow-slate-300/50'
              }`}
            >
              {/* Dropdown Header: Manager Info */}
              <div
                className={`flex items-center gap-3 p-2.5 rounded-xl border-b ${
                  isDark
                    ? 'border-slate-800 bg-slate-800/40'
                    : 'border-slate-100 bg-slate-50/60'
                }`}
              >
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden bg-gradient-to-tr from-amber-500 to-orange-600 text-white font-black text-xs shadow-xs">
                  {manager.avatar ? (
                    <img
                      src={manager.avatar}
                      alt={manager.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(manager.name)
                  )}
                  <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h5 className="text-xs font-black truncate">{manager.name}</h5>
                    <span className="rounded-md bg-orange-500/10 px-1.5 py-0.2 text-[9px] font-bold text-orange-500 border border-orange-500/20">
                      Active
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-slate-400 truncate">
                    {manager.role || 'Store Manager'}
                  </p>
                  <p className="text-[10px] text-slate-400/80 font-mono truncate">
                    {manager.email || 'asad@gmail.com'}
                  </p>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-1.5 space-y-1">
                {/* 1. Profile Setting Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    isDark
                      ? 'text-slate-200 hover:bg-slate-800 hover:text-orange-400'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-orange-600'
                  }`}
                  id="profile-setting-btn"
                >
                  <UserCog className="h-4 w-4 text-orange-500 shrink-0" />
                  <div className="text-left flex-1">
                    <span className="block">Profile Setting</span>
                    <span className="block text-[10px] font-normal text-slate-400">
                      Credentials & Shift Info
                    </span>
                  </div>
                </button>


                {/* Optional KDS Hardware / Audio Settings */}
                {onOpenKdsSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenKdsSettings();
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      isDark
                        ? 'text-slate-200 hover:bg-slate-800 hover:text-amber-400'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-amber-600'
                    }`}
                  >
                    <Settings className="h-4 w-4 text-amber-500 shrink-0" />
                    <div className="text-left flex-1">
                      <span className="block">KDS Audio & Display</span>
                      <span className="block text-[10px] font-normal text-slate-400">
                        Chimes & Kitchen View
                      </span>
                    </div>
                  </button>
                )}
              </div>

              {/* Divider */}
              <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

              {/* 2. Logout Button */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  isDark
                    ? 'bg-rose-950/30 text-rose-300 hover:bg-rose-950/70 hover:text-rose-200 border border-rose-900/40'
                    : 'bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 border border-rose-200'
                }`}
                id="profile-logout-btn"
              >
                <LogOut className="h-4 w-4 text-rose-500 shrink-0" />
                <span>Logout</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Profile Settings Modal */}
      <KitchenProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        isDark={isDark}
        manager={manager}
        onUpdateManager={handleUpdateManager}
        onOpenKdsSettings={onOpenKdsSettings}
      />
    </>
  );
}

