'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { StaffMember } from '@/lib/types';
import { fetchEmployeeAttendance, recordEmployeeLeave } from '@/lib/apiService';
import styles from './EmployeeAttendanceModal.module.css';
import {
  X,
  Clock,
  Phone,
  Mail,
  Check,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Coffee,
  Calendar,
  AlertCircle,
  Loader2,
  CalendarDays,
} from 'lucide-react';

export interface EmployeeAttendanceModalProps {
  employee: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleAttendance?: (staff: StaffMember) => void;
  onToggleBreak?: (staff: StaffMember) => void;
  refreshKey?: number;
}

interface BackendAttendanceRecord {
  id: string | number;
  date: string;
  day_name?: string;
  scheduled_start_time?: string | null;
  scheduled_end_time?: string | null;
  sign_in_time?: string | null;
  sign_out_time?: string | null;
  sign_in_iso?: string | null;
  sign_out_iso?: string | null;
  status: string;
  total_worked_hours?: number | string | null;
  leave_hours?: number | string | null;
  notes?: string | null;
  is_active_now?: boolean;
  late_minutes?: number | string | null;
  overtime_hours?: number | string | null;
  undertime_hours?: number | string | null;
}

interface BackendAttendanceSummary {
  total_recorded_days: number;
  present_days: number;
  late_days: number;
  half_day_leaves: number;
  full_day_leaves: number;
  absent_days: number;
  total_worked_hours: number;
  total_leave_hours: number;
  punctuality_rate: number;
  attendance_rate?: number;
}

type DayStatus =
  | 'present'
  | 'active'
  | 'break'
  | 'late'
  | 'half_day'
  | 'day_off'
  | 'absent'
  | 'weekend'
  | 'scheduled';

interface CalendarDayCell {
  day: number;
  dayPadded: string;
  isoDate: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  isWeekend: boolean;
  status: DayStatus;
  statusLabel: string;
  punchIn?: string;
  punchOut?: string;
  hours?: string;
  leaveHours?: number;
  lateMinutes?: number;
  overtimeHours?: number;
  undertimeHours?: number;
  notes?: string;
  isActiveNow?: boolean;
}

function formatLocalTime(iso?: string | null, fallback?: string | null): string | undefined {
  if (iso) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
  }
  return fallback || undefined;
}

function formatTime24To12(timeStr?: string | null): string {
  if (!timeStr) return '';
  if (timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const h = Number(parts[0]);
  const m = parts[1];
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${m} ${suffix}`;
}

export default function EmployeeAttendanceModal({
  employee,
  isOpen,
  onClose,
  onToggleAttendance,
  onToggleBreak,
  refreshKey = 0,
}: EmployeeAttendanceModalProps) {
  const [backendRecords, setBackendRecords] = useState<BackendAttendanceRecord[]>([]);
  const [backendSummary, setBackendSummary] = useState<BackendAttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdatingDay, setIsUpdatingDay] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [now]);

  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth() + 1); // 1-12
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(todayIso);

  // Reset calendar view to current month & today when modal opens for an employee
  useEffect(() => {
    if (isOpen) {
      const current = new Date();
      const y = current.getFullYear();
      const m = current.getMonth() + 1;
      const d = String(current.getDate()).padStart(2, '0');
      setViewYear(y);
      setViewMonth(m);
      setSelectedIsoDate(`${y}-${String(m).padStart(2, '0')}-${d}`);
      setStatusFeedback(null);
    }
  }, [isOpen, employee?.id]);

  const loadMonthAttendance = useCallback(async () => {
    if (!employee?.id || !isOpen) return;
    setIsLoading(true);
    try {
      const res = await fetchEmployeeAttendance(employee.id, viewMonth, viewYear);
      if (res?.success) {
        setBackendRecords(Array.isArray(res.records) ? res.records : []);
        setBackendSummary(res.summary || null);
      } else {
        setBackendRecords([]);
        setBackendSummary(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [employee?.id, isOpen, viewMonth, viewYear]);

  useEffect(() => {
    loadMonthAttendance();
  }, [loadMonthAttendance, refreshKey]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isActive = employee?.status === 'active';
  const isBreak = employee?.status === 'break';

  const initials = employee?.name
    ? employee.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'EM';

  const monthTitle = useMemo(() => {
    return new Date(viewYear, viewMonth - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const current = new Date();
    setViewYear(current.getFullYear());
    setViewMonth(current.getMonth() + 1);
    setSelectedIsoDate(todayIso);
  };

  // Find today's record
  const todayRecord = useMemo(() => {
    return backendRecords.find((r) => r.date === todayIso);
  }, [backendRecords, todayIso]);

  // Dynamic KPIs from real backend data
  const totalWorkedHours = useMemo(() => {
    if (backendSummary && typeof backendSummary.total_worked_hours === 'number') {
      return `${backendSummary.total_worked_hours.toFixed(1)} hrs`;
    }
    const sum = backendRecords.reduce(
      (acc, r) => acc + (parseFloat(String(r.total_worked_hours || 0)) || 0),
      0
    );
    return `${sum.toFixed(1)} hrs`;
  }, [backendSummary, backendRecords]);

  const attendanceRate = useMemo(() => {
    if (backendSummary && typeof backendSummary.attendance_rate === 'number') {
      return `${backendSummary.attendance_rate}%`;
    }
    return '0%';
  }, [backendSummary]);

  const punctualityRate = useMemo(() => {
    if (backendSummary && typeof backendSummary.punctuality_rate === 'number') {
      return `${backendSummary.punctuality_rate}%`;
    }
    return '100%';
  }, [backendSummary]);

  const todayPunchStatus = useMemo(() => {
    if (isBreak) {
      return { time: 'On Break', sub: 'Meal Break (30m)' };
    }
    if (todayRecord) {
      const localIn = formatLocalTime(todayRecord.sign_in_iso, todayRecord.sign_in_time);
      if (localIn) {
        return {
          time: localIn,
          sub:
            todayRecord.status === 'Late'
              ? 'Clocked In (Late)'
              : todayRecord.status === 'Half Day'
              ? 'Half Day Logged'
              : todayRecord.is_active_now || isActive
              ? 'Clocked In (Active On Floor)'
              : `Completed (${Number(todayRecord.total_worked_hours || 0).toFixed(1)}h)`,
        };
      }
      if (todayRecord.status === 'Full Day Leave') {
        return { time: 'On Leave', sub: 'Approved Full Day Leave' };
      }
      if (todayRecord.status === 'Absent') {
        return { time: 'Absent', sub: 'Marked Absent Today' };
      }
    }
    if (isActive) {
      return {
        time: employee?.shiftStart || 'Active',
        sub: 'Clocked In On-Time',
      };
    }
    return { time: 'Off Shift', sub: 'Not Clocked In Today' };
  }, [todayRecord, isActive, isBreak, employee]);

  // Build real Mon-Sun monthly calendar matrix (leading + current month + trailing cells)
  const calendarCells: CalendarDayCell[] = useMemo(() => {
    const recMap: Record<string, BackendAttendanceRecord> = {};
    backendRecords.forEach((r) => {
      if (r.date) recMap[r.date.slice(0, 10)] = r;
    });

    const firstDayOfMonth = new Date(viewYear, viewMonth - 1, 1);
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells: CalendarDayCell[] = [];

    // Leading padding days from previous month
    const prevMonthLastDay = new Date(viewYear, viewMonth - 1, 0).getDate();
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevM = viewMonth === 1 ? 12 : viewMonth - 1;
      const prevY = viewMonth === 1 ? viewYear - 1 : viewYear;
      const isoDate = `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dayPadded: String(d).padStart(2, '0'),
        isoDate,
        isCurrentMonth: false,
        isToday: isoDate === todayIso,
        isFuture: isoDate > todayIso,
        isWeekend: false,
        status: 'scheduled',
        statusLabel: '',
      });
    }

    // Actual days of selected month
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth - 1, d);
      const dayOfWeek = dt.getDay(); // 0=Sun, 6=Sat
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const dayPadded = String(d).padStart(2, '0');
      const isoDate = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${dayPadded}`;
      const isToday = isoDate === todayIso;
      const isFuture = isoDate > todayIso;
      const rec = recMap[isoDate];

      if (rec) {
        const stLower = (rec.status || '').toLowerCase();
        let status: DayStatus = 'present';
        let statusLabel = 'Present';

        if (isToday && isBreak) {
          status = 'break';
          statusLabel = 'On Break';
        } else if (rec.is_active_now || (isToday && isActive && stLower !== 'late')) {
          status = 'active';
          statusLabel = 'Active';
        } else if (stLower.includes('half')) {
          status = 'half_day';
          statusLabel = 'Half Day';
        } else if (stLower.includes('late')) {
          status = 'late';
          statusLabel = 'Late';
        } else if (stLower.includes('leave')) {
          status = 'day_off';
          statusLabel = 'Day Off';
        } else if (stLower.includes('absent')) {
          status = 'absent';
          statusLabel = 'Absent';
        }

        const punchIn = formatLocalTime(rec.sign_in_iso, rec.sign_in_time);
        const punchOut = rec.is_active_now
          ? 'Active On Floor'
          : formatLocalTime(rec.sign_out_iso, rec.sign_out_time);
        const hrsNum = Number(rec.total_worked_hours || 0);

        cells.push({
          day: d,
          dayPadded,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isFuture,
          isWeekend,
          status,
          statusLabel,
          punchIn,
          punchOut,
          hours: hrsNum > 0 ? `${hrsNum.toFixed(1)}h` : rec.is_active_now ? 'Live' : undefined,
          leaveHours: Number(rec.leave_hours || 0),
          lateMinutes: Number(rec.late_minutes || 0),
          overtimeHours: Number(rec.overtime_hours || 0),
          undertimeHours: Number(rec.undertime_hours || 0),
          notes: rec.notes || `${rec.status} (${rec.day_name || ''})`,
          isActiveNow: Boolean(rec.is_active_now),
        });
      } else if (isToday && (isActive || isBreak)) {
        cells.push({
          day: d,
          dayPadded,
          isoDate,
          isCurrentMonth: true,
          isToday: true,
          isFuture: false,
          isWeekend,
          status: isBreak ? 'break' : 'active',
          statusLabel: isBreak ? 'On Break' : 'Active',
          punchIn: employee?.shiftStart || '09:00 AM',
          punchOut: isBreak ? 'Meal Break' : 'Active On Floor',
          hours: 'Live',
          notes: isBreak ? 'Employee currently on meal break' : 'Employee currently active on floor',
          isActiveNow: true,
        });
      } else if (isWeekend) {
        cells.push({
          day: d,
          dayPadded,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isFuture,
          isWeekend: true,
          status: 'weekend',
          statusLabel: 'Weekend',
          notes: 'Weekend / Off-Peak Roster',
        });
      } else if (isFuture) {
        cells.push({
          day: d,
          dayPadded,
          isoDate,
          isCurrentMonth: true,
          isToday: false,
          isFuture: true,
          isWeekend: false,
          status: 'scheduled',
          statusLabel: 'Scheduled',
          notes: `Scheduled Shift (${employee?.shiftDuration || 'Morning'})`,
        });
      } else {
        cells.push({
          day: d,
          dayPadded,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isFuture: false,
          isWeekend: false,
          status: isToday ? 'scheduled' : 'day_off',
          statusLabel: isToday ? 'Pending' : 'Off / Unlogged',
          notes: isToday ? 'Not clocked in yet today' : 'No shift punch recorded',
        });
      }
    }

    // Trailing padding days to complete the last week row (35 or 42 cells)
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const needed = 7 - remainder;
      const nextM = viewMonth === 12 ? 1 : viewMonth + 1;
      const nextY = viewMonth === 12 ? viewYear + 1 : viewYear;
      for (let d = 1; d <= needed; d++) {
        const isoDate = `${nextY}-${String(nextM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({
          day: d,
          dayPadded: String(d).padStart(2, '0'),
          isoDate,
          isCurrentMonth: false,
          isToday: isoDate === todayIso,
          isFuture: true,
          isWeekend: false,
          status: 'scheduled',
          statusLabel: '',
        });
      }
    }

    return cells;
  }, [backendRecords, viewYear, viewMonth, todayIso, isActive, isBreak, employee]);

  const selectedDayCell = useMemo(() => {
    return (
      calendarCells.find((c) => c.isoDate === selectedIsoDate && c.isCurrentMonth) ||
      calendarCells.find((c) => c.isToday && c.isCurrentMonth) ||
      calendarCells.find((c) => c.isCurrentMonth)
    );
  }, [calendarCells, selectedIsoDate]);

  const handleMarkDayStatus = async (
    newStatus: 'Present' | 'Half Day' | 'Full Day Leave' | 'Absent'
  ) => {
    if (!employee?.id || !selectedDayCell) return;
    setIsUpdatingDay(true);
    setStatusFeedback(null);
    try {
      const res = await recordEmployeeLeave({
        employee_id: employee.id,
        date: selectedDayCell.isoDate,
        status: newStatus,
        notes: `Marked ${newStatus} by Manager`,
      });
      if (res?.success) {
        setStatusFeedback(`Updated ${selectedDayCell.isoDate} → ${newStatus}`);
        await loadMonthAttendance();
      } else {
        setStatusFeedback('Unable to update day status. Please try again.');
      }
    } finally {
      setIsUpdatingDay(false);
    }
  };

  // Shift history rows directly from real backend records for the selected month
  const shiftHistoryRows = useMemo(() => {
    return backendRecords.map((r) => {
      const schedStart = formatTime24To12(r.scheduled_start_time);
      const schedEnd = formatTime24To12(r.scheduled_end_time);
      const timing =
        schedStart && schedEnd
          ? `${schedStart} - ${schedEnd}`
          : employee?.shiftDuration || 'Morning (09:00 AM - 05:00 PM)';

      const isToday = r.date === todayIso;
      const dateDisplay = isToday
        ? `${r.date} (Today)`
        : `${r.date}${r.day_name ? ` (${r.day_name})` : ''}`;

      const lateMins = r.late_minutes != null ? Number(r.late_minutes) : 0;
      const otHours = r.overtime_hours != null ? Number(r.overtime_hours) : 0;
      const utHours = r.undertime_hours != null ? Number(r.undertime_hours) : 0;
      const otBalance =
        otHours > 0 ? `+${otHours.toFixed(1)}h OT` : utHours > 0 ? `-${utHours.toFixed(1)}h Under` : '0.0h';
      const lateStr = lateMins > 0 ? `+${lateMins}m Late` : 'On-Time';

      const localIn = formatLocalTime(r.sign_in_iso, r.sign_in_time);
      const localOut = r.is_active_now
        ? 'Active On Floor'
        : formatLocalTime(r.sign_out_iso, r.sign_out_time);

      const workedHrs = Number(r.total_worked_hours || 0);

      return {
        id: r.id,
        date: dateDisplay,
        shiftName: employee?.department || employee?.assignedStation || 'Operational Floor Shift',
        timing,
        punchIn: localIn || 'Not signed in',
        punchOut: localOut || '-',
        hours: workedHrs > 0 ? `${workedHrs.toFixed(2)} hrs` : r.is_active_now ? 'Live' : '0.00 hrs',
        lateDuration: lateStr,
        overtimeUndertime: otBalance,
        leaveHours:
          r.leave_hours && parseFloat(String(r.leave_hours)) > 0
            ? `${Number(r.leave_hours).toFixed(2)} hrs`
            : '0.00 hrs',
        status: r.status || 'Present',
        notes: r.notes || 'Standard shift operation',
      };
    });
  }, [backendRecords, employee, todayIso]);

  if (!isOpen || !employee) return null;

  const presentTotal =
    (backendSummary?.present_days || 0) + (backendSummary?.late_days || 0);
  const recordedTotal = backendSummary?.total_recorded_days || 0;

  return (
    <div className={styles.modalOverlay} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header (Pinned) */}
        <div className={styles.modalHeader}>
          <div className={styles.profileHeaderLeft}>
            <div className={styles.avatarBox}>{initials}</div>
            <div className={styles.empMetaGroup}>
              <div className={styles.nameRow}>
                <h1 className={styles.empName}>{employee.name}</h1>
                <span className={styles.empCode}>
                  {employee.employeeCode || `EMP-${employee.id}`}
                </span>
                <span
                  className={`${styles.statusBadge} ${
                    isActive
                      ? styles.statusActive
                      : isBreak
                      ? styles.statusBreak
                      : styles.statusOff
                  }`}
                >
                  {isActive && <span className={styles.pulseDot} />}
                  {isActive
                    ? 'Active On Floor'
                    : isBreak
                    ? 'On Meal Break'
                    : 'Off Shift'}
                </span>
              </div>
              <div className={styles.roleDeptRow}>
                <span className={styles.rolePill}>{employee.role}</span>
                <span className={styles.deptText}>
                  {employee.department || employee.assignedStation || 'Floor Operations'}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.headerRightGroup}>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close modal"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className={styles.modalBody}>
          {/* Quick Contact & Shift Info */}
          <div className={styles.contactBar}>
            <div className={styles.contactItem}>
              <Phone className="w-3.5 h-3.5 text-sky-500" />
              <span>Phone:</span>
              <a
                href={`tel:${employee.phone || ''}`}
                className={styles.contactLink}
              >
                {employee.phone || 'Not provided'}
              </a>
            </div>

            <div className={styles.contactItem}>
              <Mail className="w-3.5 h-3.5 text-sky-500" />
              <span>Email:</span>
              <span className={styles.contactLink}>
                {employee.email || 'employee@restaurant.pos'}
              </span>
            </div>

            <div className={styles.contactItem} style={{ marginLeft: 'auto' }}>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Shift Timing:</span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {employee.shiftDuration || 'Morning (09:00 AM - 05:00 PM)'}
              </strong>
            </div>
          </div>

          {/* 4 KPI Metrics */}
          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Total Working Hours</span>
              <div className={styles.metricValGroup}>
                <span className={styles.metricVal}>{totalWorkedHours}</span>
              </div>
              <span className={styles.metricSub}>
                {monthTitle} ({recordedTotal} {recordedTotal === 1 ? 'shift' : 'shifts'})
              </span>
            </div>

            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Attendance Rate</span>
              <div className={styles.metricValGroup}>
                <span className={styles.metricVal} style={{ color: '#10b981' }}>
                  {attendanceRate}
                </span>
              </div>
              <span className={styles.metricSub}>
                {presentTotal} Present / {recordedTotal} Recorded Days
              </span>
            </div>

            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Punctuality Rate</span>
              <div className={styles.metricValGroup}>
                <span className={styles.metricVal} style={{ color: '#0284c7' }}>
                  {punctualityRate}
                </span>
              </div>
              <span className={styles.metricSub}>
                {backendSummary?.late_days
                  ? `${backendSummary.late_days} late ${backendSummary.late_days === 1 ? 'punch' : 'punches'} logged`
                  : 'All punches on time'}
              </span>
            </div>

            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Today&apos;s Punch Status</span>
              <div className={styles.metricValGroup}>
                <span className={styles.metricVal}>{todayPunchStatus.time}</span>
              </div>
              <span className={styles.metricSub}>{todayPunchStatus.sub}</span>
            </div>
          </div>

          {/* Professional Monthly Attendance Calendar Section */}
          <div className={styles.attendanceChartSection}>
            <div className={styles.chartTopHeader}>
              <div className={styles.chartTitleArea}>
                <div className={styles.calendarIconBadge}>
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <h2 className={styles.chartTitle}>Monthly Attendance Calendar</h2>
                  <p className={styles.chartSubtitle}>
                    Click any date to inspect punch timestamps or update daily attendance status
                  </p>
                </div>
              </div>

              <div className={styles.monthNavGroup}>
                <button
                  type="button"
                  className={styles.monthNavBtn}
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className={styles.monthDisplayPill}>
                  {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />}
                  {monthTitle}
                </span>
                <button
                  type="button"
                  className={styles.monthNavBtn}
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {!isViewingCurrentMonth && (
                  <button
                    type="button"
                    className={styles.todayJumpBtn}
                    onClick={handleJumpToday}
                  >
                    Today
                  </button>
                )}
              </div>
            </div>

            {/* Status Legend */}
            <div className={styles.legendRow}>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotPresent}`} />
                <span>Present / Active</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotLate}`} />
                <span>Late</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotHalfDay}`} />
                <span>Half Day</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotDayOff}`} />
                <span>Day Off / Leave</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotAbsent}`} />
                <span>Absent</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.dotWeekend}`} />
                <span>Weekend</span>
              </div>
            </div>

            {/* 7-Column Calendar Grid */}
            <div className={styles.calendarGridWrapper}>
              <div className={styles.calendarWeekdays}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => (
                  <div key={wd} className={styles.weekdayHeaderCell}>
                    {wd}
                  </div>
                ))}
              </div>

              <div className={styles.calendarDaysGrid}>
                {calendarCells.map((cell) => {
                  const isSelected = selectedDayCell?.isoDate === cell.isoDate && cell.isCurrentMonth;
                  const cellStatusClass = !cell.isCurrentMonth
                    ? styles.calCellMuted
                    : cell.status === 'active'
                    ? styles.calCellActive
                    : cell.status === 'break'
                    ? styles.calCellBreak
                    : cell.status === 'present'
                    ? styles.calCellPresent
                    : cell.status === 'late'
                    ? styles.calCellLate
                    : cell.status === 'half_day'
                    ? styles.calCellHalfDay
                    : cell.status === 'day_off'
                    ? styles.calCellDayOff
                    : cell.status === 'absent'
                    ? styles.calCellAbsent
                    : cell.status === 'weekend'
                    ? styles.calCellWeekend
                    : styles.calCellScheduled;

                  return (
                    <button
                      key={cell.isoDate}
                      type="button"
                      disabled={!cell.isCurrentMonth}
                      onClick={() => cell.isCurrentMonth && setSelectedIsoDate(cell.isoDate)}
                      className={`${styles.calendarDayCell} ${cellStatusClass} ${
                        cell.isToday ? styles.calCellToday : ''
                      } ${isSelected ? styles.calCellSelected : ''}`}
                    >
                      <div className={styles.calCellTop}>
                        <span className={styles.calDayNum}>{cell.dayPadded}</span>
                        {cell.isToday && <span className={styles.calTodayPill}>Today</span>}
                        {!cell.isToday && cell.isCurrentMonth && (cell.status === 'present' || cell.status === 'active') && (
                          <span className={styles.calCheckBadge}>
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      {cell.isCurrentMonth && (
                        <div className={styles.calCellBody}>
                          <span className={styles.calStatusText}>{cell.statusLabel}</span>
                          {cell.punchIn && (
                            <span className={styles.calMetaText}>
                              {cell.punchIn}
                              {cell.hours ? ` · ${cell.hours}` : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Inspector & Quick Supervisor Actions */}
            {selectedDayCell && (
              <div className={styles.selectedDayPanel}>
                <div className={styles.selectedDayInfo}>
                  <div className={styles.selectedDayTitleRow}>
                    <Calendar className="w-4 h-4 text-sky-500" />
                    <strong className={styles.selectedDayDate}>
                      {new Date(`${selectedDayCell.isoDate}T12:00:00`).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </strong>
                    <span className={styles.selectedDayBadge}>{selectedDayCell.statusLabel}</span>
                  </div>
                  <div className={styles.selectedDayMeta}>
                    {selectedDayCell.punchIn ? (
                      <>
                        <span>
                          Punch In: <strong>{selectedDayCell.punchIn}</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Punch Out: <strong>{selectedDayCell.punchOut || '-'}</strong>
                        </span>
                        {selectedDayCell.hours && (
                          <>
                            <span>·</span>
                            <span>
                              Duration: <strong>{selectedDayCell.hours}</strong>
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <span>{selectedDayCell.notes || 'No punch logged for this date'}</span>
                    )}
                  </div>
                  {statusFeedback && (
                    <div className={styles.statusFeedbackMsg}>{statusFeedback}</div>
                  )}
                </div>

                {!selectedDayCell.isFuture && (
                  <div className={styles.quickMarkActions}>
                    <span className={styles.quickMarkLabel}>Set Day Status:</span>
                    {(['Present', 'Half Day', 'Full Day Leave', 'Absent'] as const).map(
                      (statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          disabled={isUpdatingDay}
                          onClick={() => handleMarkDayStatus(statusOption)}
                          className={styles.quickMarkBtn}
                        >
                          {statusOption === 'Full Day Leave' ? 'Leave' : statusOption}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Recent Shifts & Punch History Table */}
          <div className={styles.shiftHistorySection}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Shift History & Punch Records ({monthTitle})</h3>
                <span className={styles.sectionSubtitle}>
                  Individual clock-in, clock-out timestamps, shift hours, and leave breakdown
                </span>
              </div>
              <span className={styles.sectionSubtitle} style={{ fontWeight: 600 }}>
                {shiftHistoryRows.length} {shiftHistoryRows.length === 1 ? 'Record' : 'Records'} Logged
              </span>
            </div>

            <div className={styles.tableResponsive}>
              <table className={styles.table}>
                <thead className={styles.thead}>
                  <tr>
                    <th className={styles.th}>Shift Date</th>
                    <th className={styles.th}>Shift / Station</th>
                    <th className={styles.th}>Schedule</th>
                    <th className={styles.th}>Clock-In Punch</th>
                    <th className={styles.th}>Clock-Out Punch</th>
                    <th className={styles.th}>Duration</th>
                    <th className={styles.th}>Late / Punctuality</th>
                    <th className={styles.th}>OT / Undertime</th>
                    <th className={styles.th}>Leave Hours</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.th}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {shiftHistoryRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className={styles.emptyTableCell}>
                        <div className={styles.emptyTableContent}>
                          <AlertCircle className="w-4 h-4 text-slate-400" />
                          <span>No shift or punch records logged for {monthTitle}.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    shiftHistoryRows.map((log) => {
                      const st = log.status.toLowerCase();
                      const badgeClass = st.includes('active')
                        ? styles.statusActive
                        : st.includes('break')
                        ? styles.statusBreak
                        : st.includes('leave')
                        ? styles.statusLeave
                        : st.includes('absent')
                        ? styles.statusAbsent
                        : st.includes('half')
                        ? styles.statusHalfDay
                        : st.includes('late')
                        ? styles.statusLate
                        : styles.statusPresent;

                      const isLatePunch =
                        log.lateDuration.includes('Late') || log.lateDuration.includes('+');

                      return (
                        <tr key={log.id} className={styles.tr}>
                          <td className={styles.td}>
                            <strong>{log.date}</strong>
                          </td>
                          <td className={styles.td}>{log.shiftName}</td>
                          <td className={styles.td}>{log.timing}</td>
                          <td className={styles.td}>
                            <span
                              style={{
                                fontWeight: 600,
                                color: log.punchIn.includes('Not') ? '#94a3b8' : 'inherit',
                              }}
                            >
                              {log.punchIn}
                            </span>
                          </td>
                          <td className={styles.td}>{log.punchOut}</td>
                          <td className={styles.td}>
                            <strong>{log.hours}</strong>
                          </td>
                          <td className={styles.td}>
                            <span
                              style={{
                                color: isLatePunch ? '#f59e0b' : '#10b981',
                                fontWeight: 650,
                                fontSize: '0.8rem',
                              }}
                            >
                              {log.lateDuration}
                            </span>
                          </td>
                          <td className={styles.td}>
                            <span
                              style={{
                                color: log.overtimeUndertime.includes('OT')
                                  ? '#0284c7'
                                  : log.overtimeUndertime.includes('Under')
                                  ? '#f43f5e'
                                  : 'inherit',
                                fontWeight: 600,
                                fontSize: '0.8rem',
                              }}
                            >
                              {log.overtimeUndertime}
                            </span>
                          </td>
                          <td className={styles.td}>
                            <span
                              style={{
                                color: log.leaveHours !== '0.00 hrs' ? '#f43f5e' : '#64748b',
                                fontWeight: 600,
                              }}
                            >
                              {log.leaveHours}
                            </span>
                          </td>
                          <td className={styles.td}>
                            <span className={`${styles.statusBadge} ${badgeClass}`}>
                              {st.includes('active') && <span className={styles.pulseDot} />}
                              {log.status}
                            </span>
                          </td>
                          <td
                            className={styles.td}
                            style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}
                          >
                            {log.notes}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer (Pinned at Bottom) */}
        <div className={styles.modalFooter}>
          <div className={styles.footerActionsLeft}>
            {onToggleAttendance && (
              <button
                type="button"
                className={`${styles.actionBtn} ${
                  isActive ? styles.actionBtn : styles.actionBtnSuccess
                }`}
                onClick={() => onToggleAttendance(employee)}
              >
                {isActive ? (
                  <>
                    <UserX className="w-4 h-4 text-rose-500" />
                    <span>Clock Out Employee</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 text-emerald-500" />
                    <span>Clock In Employee</span>
                  </>
                )}
              </button>
            )}

            {onToggleBreak && (
              <button
                type="button"
                className={`${styles.actionBtn} ${isBreak ? styles.actionBtnPrimary : ''}`}
                onClick={() => onToggleBreak(employee)}
              >
                <Coffee className="w-4 h-4 text-amber-500" />
                <span>{isBreak ? 'End Meal Break' : 'Assign 30m Meal Break'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
