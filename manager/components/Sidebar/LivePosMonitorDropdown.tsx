'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Monitor, ChevronDown, ExternalLink } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import './LivePosMonitorDropdown.css';

export interface CashierTerminalItem {
  cashier_id: string;
  cashier_name: string;
  terminal_name: string;
  station: string;
  is_online: boolean;
  register_balance: number;
}

interface LivePosMonitorDropdownProps {
  isCollapsed?: boolean;
}

export default function LivePosMonitorDropdown({ isCollapsed = false }: LivePosMonitorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cashiers, setCashiers] = useState<CashierTerminalItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch real cashiers, attendances, and live register sessions from Supabase
  const loadCashierTerminals = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    try {
      // 1. Fetch real employees with cashier role
      const { data: empData, error: empErr } = await supabase
        .from('employees')
        .select('id, employee_code, name, role, status')
        .ilike('role', '%cashier%');

      if (empErr) {
        console.warn('[LivePosMonitor] Error querying cashiers:', empErr.message);
      }

      // 2. Fetch live open register sessions
      const { data: sessionData } = await supabase
        .from('pos_register_sessions')
        .select('*')
        .eq('status', 'OPEN');

      // 3. Fetch active attendances for today
      const today = new Date().toISOString().split('T')[0];
      const { data: attData } = await supabase
        .from('attendances')
        .select('employee_id, status, sign_in_time, sign_out_time')
        .eq('date', today);

      const activeEmployeeIds = new Set<number>();
      if (Array.isArray(attData)) {
        attData.forEach((att) => {
          if (att.sign_in_time && !att.sign_out_time) {
            activeEmployeeIds.add(att.employee_id);
          }
        });
      }

      // Build unified list of cashier terminals
      const sessionsByCashier = new Map<string, any>();
      if (Array.isArray(sessionData)) {
        sessionData.forEach((s) => {
          sessionsByCashier.set(String(s.cashier_id), s);
        });
      }

      const cashierList: CashierTerminalItem[] = [];

      if (Array.isArray(empData) && empData.length > 0) {
        empData.forEach((emp, index) => {
          const empCode = emp.employee_code || String(emp.id);
          const session = sessionsByCashier.get(empCode) || sessionsByCashier.get(String(emp.id));

          const isOnline =
            activeEmployeeIds.has(emp.id) ||
            emp.status === 'On Duty' ||
            Boolean(session);

          const registerBalance = session
            ? Number(session.cash_sales_total || 0) + Number(session.card_sales_total || 0)
            : 0;

          cashierList.push({
            cashier_id: empCode,
            cashier_name: emp.name || 'Cashier',
            terminal_name: session?.terminal_name || `POS #${String(index + 1).padStart(2, '0')}`,
            station: session?.station || 'Front Counter',
            is_online: isOnline,
            register_balance: registerBalance,
          });
        });
      }

      setCashiers(cashierList);
    } catch (err) {
      console.warn('[LivePosMonitor] Exception loading cashiers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCashierTerminals();

    // Supabase Real-time updates on pos_register_sessions and attendances
    if (isSupabaseConfigured) {
      const channel = supabase
        .channel(`pos_monitor_${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pos_register_sessions' }, () => {
          loadCashierTerminals();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'attendances' }, () => {
          loadCashierTerminals();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [loadCashierTerminals]);

  const handleLaunchTerminal = (
    e: React.MouseEvent,
    cashierId?: string,
    stationName?: string
  ) => {
    e.stopPropagation();
    const posUrl = process.env.NEXT_PUBLIC_POS_URL || 'http://localhost:3000';
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || localStorage.getItem('token') || '' : '';
    const managerName = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || 'Manager' : 'Manager';
    const managerEmail = typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') || '' : '';
    const managerCode = typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') || '' : '';

    let targetUrl = `${posUrl}/terminal`;
    const params = new URLSearchParams({
      auth_token: token,
      user_name: managerName,
      user_role: 'Manager',
      user_email: managerEmail,
      employee_code: managerCode,
      source: 'manager_sidebar',
    });

    if (cashierId) {
      params.set('cashier_id', cashierId);
    }
    if (stationName) {
      params.set('station', stationName);
    }

    targetUrl += `?${params.toString()}`;
    window.open(targetUrl, '_blank');
  };

  if (isCollapsed) {
    return (
      <button
        type="button"
        className="posDropdownHeader"
        onClick={(e) => handleLaunchTerminal(e)}
        title="Live POS Monitor"
      >
        <div className="posHeaderLeft">
          <Monitor className="posHeaderIcon" />
        </div>
      </button>
    );
  }

  return (
    <div className="posDropdownContainer">
      {/* Dropdown Header Row */}
      <div
        className={`posDropdownHeader ${isOpen ? 'posDropdownHeaderOpen' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <div className="posHeaderLeft">
          <Monitor className="posHeaderIcon" />
          <span>Live POS Monitor</span>
        </div>

        <div className="posHeaderRight">
          <ChevronDown
            size={14}
            className={`chevronIcon ${isOpen ? 'chevronExpanded' : ''}`}
          />
          <span
            className="terminalBadge"
            onClick={(e) => handleLaunchTerminal(e)}
            title="Open General POS Terminal"
          >
            Terminal ↗
          </span>
        </div>
      </div>

      {/* Expanded Cashier Terminals List */}
      {isOpen && (
        <div className="cashierList">
          {cashiers.length === 0 ? (
            <div className="emptyCashiers">
              {loading ? 'Loading cashier registers...' : 'No cashier terminals registered'}
            </div>
          ) : (
            cashiers.map((cashier) => (
              <div
                key={cashier.cashier_id}
                className="cashierRow"
                onClick={(e) => handleLaunchTerminal(e, cashier.cashier_id, cashier.station)}
                title={`Open workspace for ${cashier.cashier_name}`}
              >
                <div className="cashierRowLeft">
                  <span
                    className={`statusDot ${
                      cashier.is_online ? 'statusDotOnline' : 'statusDotOffline'
                    }`}
                    title={cashier.is_online ? 'Active / Online Shift' : 'Offline'}
                  />
                  <div className="cashierInfo">
                    <span className="cashierTitle">
                      {cashier.terminal_name} • {cashier.cashier_name}
                    </span>
                    <span className="cashierStation">{cashier.station}</span>
                  </div>
                </div>

                <div className="cashierRowRight">
                  <span className="registerBalance">
                    Rs. {cashier.register_balance.toLocaleString()}
                  </span>
                  <ExternalLink size={12} className="externalLinkIcon" />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

