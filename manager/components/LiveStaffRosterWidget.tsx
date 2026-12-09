'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import styles from './LiveStaffRosterWidget.module.css';
import {
  UserCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  Coffee,
  LogOut,
  RefreshCw,
  BadgeAlert,
  Flame,
  ChefHat,
  Monitor,
  Users,
} from 'lucide-react';

export interface AttendanceRecord {
  id: string;
  user_id: string;
  employee_name: string;
  role: string;
  station: string;
  shift_date: string;
  clock_in: string;
  clock_out?: string | null;
  status: 'active' | 'completed' | string;
  is_late: boolean;
  late_minutes: number;
  total_hours_worked: number;
  overtime_hours: number;
  undertime_hours: number;
  elapsedDurationFormatted?: string;
}

function getInitialDemoAttendances(): AttendanceRecord[] {
  return [];
}

export default function LiveStaffRosterWidget() {
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [nowMs, setNowMs] = useState<number>(0);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Initialize time on client to avoid Next.js 16 prerender errors
  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const loadAttendance = useCallback(async () => {
    try {
      const res = await fetch('/api/manager/attendance');
      if (res.ok) {
        const json = await res.json();
        if (json.attendances && json.attendances.length > 0) {
          setAttendances(json.attendances);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to direct client
    }

    if (isSupabaseConfigured) {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from('attendances')
          .select(`
            id,
            user_id,
            shift_date,
            clock_in,
            clock_out,
            status,
            is_late,
            late_minutes,
            total_hours_worked,
            overtime_hours,
            undertime_hours
          `)
          .eq('shift_date', todayStr)
          .order('clock_in', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: AttendanceRecord[] = data.map((item: any, idx: number) => ({
            id: item.id,
            user_id: item.user_id,
            employee_name: item.user_id?.split('-')[0] || `Staff Member #${idx + 1}`,
            role: 'Floor Staff',
            station: 'POS Terminal 1',
            shift_date: item.shift_date,
            clock_in: item.clock_in,
            clock_out: item.clock_out,
            status: item.status || 'active',
            is_late: Boolean(item.is_late),
            late_minutes: Number(item.late_minutes || 0),
            total_hours_worked: Number(item.total_hours_worked || 0),
            overtime_hours: Number(item.overtime_hours || 0),
            undertime_hours: Number(item.undertime_hours || 0),
          }));

          setAttendances(mapped);
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn('[LiveStaffRosterWidget] Supabase query failed:', err);
      }
    }

    // Default empty attendances if not yet logged
    setAttendances([]);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadAttendance();

    // Supabase Realtime Subscription for instantaneous shift updates
    if (!isSupabaseConfigured) return;

    try {
      const channel = supabase
        .channel('terminal-staff-roster-changes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'attendances' },
          () => {
            loadAttendance();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch (err) {
      console.warn('[LiveStaffRosterWidget] Realtime subscription error:', err);
    }
  }, [loadAttendance]);

  // Handle Supervisor Emergency / Manual Clock-Out
  const handleClockOut = async (attendanceId: string) => {
    setActionLoadingId(attendanceId);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendance_id: attendanceId }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.attendanceSummary) {
          setAttendances((prev) =>
            prev.map((a) => (a.id === attendanceId ? { ...a, ...json.attendanceSummary } : a))
          );
        }
      }
    } catch (err) {
      console.warn('[LiveStaffRosterWidget] Clock-out failed:', err);
    } finally {
      setActionLoadingId(null);
    }
  };

  const activeStaff = attendances.filter((a) => a.status === 'active');
  const completedStaff = attendances.filter((a) => a.status === 'completed');

  const calculateDuration = (clockInStr: string, clockOutStr?: string | null) => {
    const start = new Date(clockInStr).getTime();
    const currentOrEnd = clockOutStr ? new Date(clockOutStr).getTime() : (nowMs || Date.now());
    const diffSec = Math.max(0, Math.floor((currentOrEnd - start) / 1000));
    const h = Math.floor(diffSec / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className={styles.rosterCard}>
      {/* Widget Header */}
      <div className={styles.rosterHeader}>
        <div className={styles.headerTitleGroup}>
          <UserCheck style={{ width: 16, height: 16, color: '#34d399' }} />
          <h3 className={styles.headerTitle}>Live Automated Shift Attendance</h3>
          <span className={styles.floorBadge}>{activeStaff.length} On Floor</span>
        </div>

        <button
          onClick={loadAttendance}
          className={styles.refreshBtn}
          title="Force Refresh Roster"
        >
          <RefreshCw style={{ width: 14, height: 14 }} />
        </button>
      </div>

      {/* Staff Stream Table */}
      <div className={styles.tableWrapper}>
        <table className={styles.rosterTable}>
          <thead>
            <tr>
              <th className={styles.rosterTh}>Staff Member</th>
              <th className={styles.rosterTh}>Station</th>
              <th className={styles.rosterTh}>Clocked In</th>
              <th className={styles.rosterTh}>Duration</th>
              <th className={styles.rosterTh} style={{ textAlign: 'center' }}>Punctuality</th>
              <th className={styles.rosterTh} style={{ textAlign: 'right' }}>Shift Action</th>
            </tr>
          </thead>
          <tbody>
            {attendances.map((record) => {
              const isActive = record.status === 'active';
              const duration = calculateDuration(record.clock_in, record.clock_out);
              const isActionLoading = actionLoadingId === record.id;

              return (
                <tr key={record.id} className={styles.rosterTr}>
                  {/* Name and Role */}
                  <td className={styles.rosterTd}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className={styles.staffAvatar}>
                        {record.employee_name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#f8fafc' }}>{record.employee_name}</div>
                        <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'capitalize' }}>{record.role}</div>
                      </div>
                    </div>
                  </td>

                  {/* Station */}
                  <td className={styles.rosterTd}>
                    <span className={styles.stationPill}>
                      {record.station}
                    </span>
                  </td>

                  {/* Clock In Time */}
                  <td className={styles.rosterTd} style={{ fontFamily: 'monospace', color: '#94a3b8' }}>
                    {new Date(record.clock_in).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                  </td>

                  {/* Duration */}
                  <td className={styles.rosterTd} style={{ fontFamily: 'monospace', color: '#e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          backgroundColor: isActive ? '#34d399' : '#64748b',
                        }}
                      />
                      <span>{duration}</span>
                    </div>
                  </td>

                  {/* Late / Punctuality Badge */}
                  <td className={styles.rosterTd} style={{ textAlign: 'center' }}>
                    {record.is_late ? (
                      <span className={styles.lateBadge}>
                        <AlertCircle style={{ width: 12, height: 12, color: '#fbbf24' }} />
                        Late (+{record.late_minutes}m)
                      </span>
                    ) : (
                      <span className={styles.onTimeBadge}>
                        <CheckCircle2 style={{ width: 12, height: 12, color: '#34d399' }} />
                        On Time
                      </span>
                    )}
                  </td>

                  {/* Action / Clock-out */}
                  <td className={styles.rosterTd} style={{ textAlign: 'right' }}>
                    {isActive ? (
                      <button
                        onClick={() => handleClockOut(record.id)}
                        disabled={isActionLoading}
                        className={styles.clockOutBtn}
                        title="Clock Out Employee"
                      >
                        <LogOut style={{ width: 12, height: 12 }} />
                        {isActionLoading ? 'Saving...' : 'Clock Out'}
                      </button>
                    ) : (
                      <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>
                        Shift Closed ({record.total_hours_worked}h)
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {attendances.length === 0 && !isLoading && (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#64748b', fontSize: 12 }}>
            No clock-in attendance records found for today.
          </div>
        )}
      </div>

      {/* Widget Footer Stats */}
      <div className={styles.rosterFooter}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>Active Shifts: <strong style={{ color: '#34d399', fontFamily: 'monospace' }}>{activeStaff.length}</strong></span>
          <span>•</span>
          <span>Closed Shifts: <strong style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>{completedStaff.length}</strong></span>
        </div>
        <span style={{ color: '#64748b', fontFamily: 'monospace', fontSize: 10 }}>
          Supabase Realtime Sync • Grace window: 5m
        </span>
      </div>
    </div>
  );
}
