'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { ManagerProfile } from '@/lib/types';
import { CURRENT_MANAGER } from '@/lib/mockData';
import {
  fetchManagerFromDatabase,
  fetchAllManagers,
  updateManagerProfile,
  subscribeToManagerChanges,
} from '@/lib/managerService';

interface ManagerNotification {
  name: string;
  role: string;
  employeeCode: string;
  action: 'created' | 'updated';
}

interface AuthContextType {
  manager: ManagerProfile;
  allManagers: ManagerProfile[];
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  newManagerNotification: ManagerNotification | null;
  updateManager: (updates: Partial<ManagerProfile>) => Promise<boolean>;
  switchManager: (manager: ManagerProfile) => void;
  refreshManagerProfile: () => Promise<void>;
  clearNewManagerNotification: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  manager: CURRENT_MANAGER,
  allManagers: [CURRENT_MANAGER],
  token: null,
  isAuthenticated: false,
  isLoading: true,
  newManagerNotification: null,
  updateManager: async () => false,
  switchManager: () => {},
  refreshManagerProfile: async () => {},
  clearNewManagerNotification: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [manager, setManager] = useState<ManagerProfile>(CURRENT_MANAGER);
  const [allManagers, setAllManagers] = useState<ManagerProfile[]>([CURRENT_MANAGER]);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [newManagerNotification, setNewManagerNotification] = useState<ManagerNotification | null>(null);

  const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
  const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
  const loginUrl =
    envLogin && (!isVercel || !envLogin.includes('localhost'))
      ? envLogin
      : isVercel
        ? 'https://restaurant-login.vercel.app'
        : 'http://localhost:3005';

  const clearNewManagerNotification = useCallback(() => {
    setNewManagerNotification(null);
  }, []);

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('pos_current_cashier');
      localStorage.removeItem('pos_current_role');
      localStorage.removeItem('pos_current_email');
      localStorage.removeItem('pos_current_code');
      localStorage.removeItem('pos_current_manager_data');
      document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
      window.location.href = loginUrl;
    }
  }, [loginUrl]);

  /**
   * Update active manager profile and persist across Supabase DB & Backend API
   */
  const updateManager = useCallback(
    async (updates: Partial<ManagerProfile>): Promise<boolean> => {
      const activeId = manager.id || 13;
      try {
        const result = await updateManagerProfile(activeId, updates);
        if (result.success && result.data) {
          setManager(result.data);
          // Also update in allManagers list
          setAllManagers((prev) =>
            prev.map((m) =>
              (m.id && m.id === result.data?.id) || m.employeeCode === result.data?.employeeCode
                ? result.data!
                : m
            )
          );
          return true;
        }
      } catch (err) {
        console.error('Failed to update manager profile:', err);
      }
      return false;
    },
    [manager.id]
  );

  /**
   * Switch the active manager profile in this terminal session
   */
  const switchManager = useCallback((targetManager: ManagerProfile) => {
    setManager(targetManager);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pos_current_manager_data', JSON.stringify(targetManager));
      if (targetManager.name) localStorage.setItem('pos_current_cashier', targetManager.name);
      if (targetManager.email) localStorage.setItem('pos_current_email', targetManager.email);
      if (targetManager.employeeCode) localStorage.setItem('pos_current_code', targetManager.employeeCode);
      if (targetManager.role) localStorage.setItem('pos_current_role', targetManager.role);
    }
  }, []);

  /**
   * Refresh current manager and manager list from database / backend
   */
  const refreshManagerProfile = useCallback(async () => {
    try {
      const [latestManager, list] = await Promise.all([
        fetchManagerFromDatabase({
          employeeCode: manager.employeeCode,
          email: manager.email,
          id: manager.id,
        }),
        fetchAllManagers(),
      ]);

      if (latestManager) setManager(latestManager);
      if (list && list.length > 0) setAllManagers(list);
    } catch (err) {
      console.warn('Failed to refresh manager profile:', err);
    }
  }, [manager.employeeCode, manager.email, manager.id]);

  // Initial authentication & database hydration
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isMounted = true;

    async function initAuth() {
      try {
        const params = new URLSearchParams(window.location.search);
        const urlToken = params.get('auth_token');
        const urlName = params.get('user_name');
        const urlRole = params.get('user_role');
        const urlEmail = params.get('user_email');
        const urlCode = params.get('employee_code');

        let targetCode = urlCode;
        let targetEmail = urlEmail;
        let targetName = urlName;
        let activeToken = urlToken;

        // 1. Process inbound credentials from URL
        if (urlToken) {
          localStorage.setItem('auth_token', urlToken);
          localStorage.setItem('token', urlToken);
          document.cookie = `auth_token=${encodeURIComponent(urlToken)}; path=/; max-age=86400; SameSite=Lax`;
          if (urlName) localStorage.setItem('pos_current_cashier', urlName);
          if (urlRole) localStorage.setItem('pos_current_role', urlRole);
          if (urlEmail) localStorage.setItem('pos_current_email', urlEmail);
          if (urlCode) localStorage.setItem('pos_current_code', urlCode);

          // Clean query params from address bar
          window.history.replaceState({}, document.title, window.location.pathname);
        } else {
          // 2. Or read stored session from localStorage
          activeToken = localStorage.getItem('auth_token') || localStorage.getItem('token');
          targetName = localStorage.getItem('pos_current_cashier');
          targetEmail = localStorage.getItem('pos_current_email');
          targetCode = localStorage.getItem('pos_current_code');
        }

        // 3. Query real profile from Supabase Database & Backend API
        const [loadedManager, managerList] = await Promise.all([
          fetchManagerFromDatabase({
            employeeCode: targetCode || undefined,
            email: targetEmail || undefined,
            name: targetName || undefined,
          }),
          fetchAllManagers(),
        ]);

        if (isMounted) {
          setToken(activeToken || 'session-authorized');
          setManager(loadedManager);
          if (managerList && managerList.length > 0) {
            setAllManagers(managerList);
          }
          setIsAuthenticated(true);
          setIsLoading(false);
        }
      } catch (err) {
        console.warn('Error during manager auth initialization:', err);
        if (isMounted) {
          setManager(CURRENT_MANAGER);
          setIsAuthenticated(true);
          setIsLoading(false);
        }
      }
    }

    initAuth();

    // 4. Real-time subscription to employee management changes made by Admin
    const subscription = subscribeToManagerChanges((updatedManager, eventType) => {
      if (!isMounted) return;

      if (eventType === 'INSERT') {
        // Admin created a new manager in Employee Management!
        setNewManagerNotification({
          name: updatedManager.name,
          role: updatedManager.role,
          employeeCode: updatedManager.employeeCode || 'EMP-NEW',
          action: 'created',
        });

        // Add to all managers collection
        setAllManagers((prev) => {
          const exists = prev.some((m) => m.employeeCode === updatedManager.employeeCode);
          return exists ? prev : [updatedManager, ...prev];
        });
      } else if (eventType === 'UPDATE') {
        // Admin or manager updated details
        setAllManagers((prev) =>
          prev.map((m) =>
            m.employeeCode === updatedManager.employeeCode || (m.id && m.id === updatedManager.id)
              ? updatedManager
              : m
          )
        );

        // If the updated manager is currently active in this terminal, update immediately
        setManager((current) => {
          if (
            current.employeeCode === updatedManager.employeeCode ||
            (current.id && current.id === updatedManager.id)
          ) {
            return updatedManager;
          }
          return current;
        });
      }
    });

    // Resilient polling fallback to keep manager list synchronized with Admin portal
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchAllManagers().then((list) => {
          if (isMounted && list.length > 0) setAllManagers(list);
        });
      }
    }, 12000);

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
      clearInterval(pollInterval);
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        manager,
        allManagers,
        token,
        isAuthenticated,
        isLoading,
        newManagerNotification,
        updateManager,
        switchManager,
        refreshManagerProfile,
        clearNewManagerNotification,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
