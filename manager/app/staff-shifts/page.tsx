'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import StaffRosterModal from '@/components/StaffRosterModal';
import EmployeeAttendanceModal from '@/components/EmployeeAttendanceModal';
import GoogleCalendarModal from '@/components/GoogleCalendarModal';
import { fetchStaffMembers, isManagerOrAdminRole, clockInEmployee, clockOutEmployee } from '@/lib/apiService';
import { subscribeToEmployees } from '@/lib/supabaseClient';
import { StaffMember } from '@/lib/types';
import styles from './page.module.css';
import {
  Users,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  Coffee,
  XCircle,
  Phone,
  Building,
  RefreshCw,
  X,
  UserCheck,
  UserX,
  BarChart3,
  TrendingUp,
  Calendar,
} from 'lucide-react';

export default function StaffShiftsPage() {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<StaffMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [upcomingEventsCount, setUpcomingEventsCount] = useState(7);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [calendarDay, setCalendarDay] = useState<number>(1);
  const [liveAttendanceActiveCount, setLiveAttendanceActiveCount] = useState<number | null>(null);

  useEffect(() => {
    setCalendarDay(new Date().getDate());
  }, []);

  const loadActiveAttendance = useCallback(async () => {
    try {
      const res = await fetch('/api/manager/attendance?status=active');
      if (res.ok) {
        const json = await res.json();
        if (typeof json.active_count === 'number') {
          setLiveAttendanceActiveCount(json.active_count);
        }
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  const loadStaff = useCallback(async () => {
    try {
      const data = await fetchStaffMembers();
      // Exclude manager and admin records - only operational staff belong in manager's shift oversight
      const operationalStaff = (data || []).filter(
        (emp) => !isManagerOrAdminRole(emp.role, emp.name)
      );
      setStaffList(operationalStaff);
    } catch (err) {
      console.warn('Failed to load staff roster:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
    loadActiveAttendance();
    const interval = setInterval(() => {
      loadStaff();
      loadActiveAttendance();
    }, 4000);
    const sub = subscribeToEmployees(() => {
      loadStaff();
      loadActiveAttendance();
    });

    return () => {
      clearInterval(interval);
      sub?.unsubscribe();
    };
  }, [loadStaff, loadActiveAttendance]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Toggle Attendance Action (Clock-in / Clock-out with Condition Evaluation)
  const handleToggleAttendance = async (staff: StaffMember) => {
    const isCurrentlyActive = staff.status === 'active';
    const nextStatus: 'active' | 'break' | 'off' = isCurrentlyActive ? 'off' : 'active';

    setStaffList((prev) =>
      prev.map((s) => (s.id === staff.id ? { ...s, status: nextStatus } : s))
    );

    if (isCurrentlyActive) {
      const res = await clockOutEmployee(staff.id);
      const cond = res?.condition_label || 'Shift Concluded';
      const hrs = res?.total_hours !== undefined ? `(${res.total_hours} hrs)` : '';
      showToast(`Clocked OUT: ${staff.name} — Condition: ${cond} ${hrs}`);
    } else {
      const res = await clockInEmployee(staff.id, staff.name);
      const punchTime = res?.clock_in_time || '09:00 AM';
      const punctuality = res?.is_late ? 'Late Arrival' : 'On-Time';
      showToast(`Clocked IN: ${staff.name} at ${punchTime} (${punctuality})`);
    }
  };

  // Assign Break Action
  const handleToggleBreak = (staff: StaffMember) => {
    const isCurrentlyBreak = staff.status === 'break';
    const nextStatus: 'active' | 'break' | 'off' = isCurrentlyBreak ? 'active' : 'break';

    setStaffList((prev) =>
      prev.map((s) => (s.id === staff.id ? { ...s, status: nextStatus } : s))
    );

    showToast(
      isCurrentlyBreak
        ? `Break Ended: ${staff.name} returned to Active Shift.`
        : `Break Logged: ${staff.name} is on Meal Break (30m).`
    );
  };

  // Derived metrics (strictly operational staff with live active attendance count)
  const totalStaffCount = staffList.length;
  const activeStaffCount =
    liveAttendanceActiveCount !== null
      ? liveAttendanceActiveCount
      : staffList.filter((s) => s.status === 'active').length;
  const onBreakCount = staffList.filter((s) => s.status === 'break').length;
  const offShiftCount = staffList.filter((s) => s.status === 'off').length;

  // Unique departments for filter
  const uniqueDepartments = useMemo(() => {
    return Array.from(
      new Set(staffList.map((s) => s.department || s.assignedStation).filter(Boolean))
    );
  }, [staffList]);

  // Filtered operational staff roster
  const filteredStaff = useMemo(() => {
    return staffList.filter((staff) => {
      if (isManagerOrAdminRole(staff.role, staff.name)) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = (staff.name || '').toLowerCase().includes(query);
        const matchesCode = (staff.employeeCode || '').toLowerCase().includes(query);
        const matchesRole = (staff.role || '').toLowerCase().includes(query);
        const matchesDept = (staff.department || staff.assignedStation || '').toLowerCase().includes(query);
        if (!matchesName && !matchesCode && !matchesRole && !matchesDept) {
          return false;
        }
      }

      if (filterDepartment !== 'all') {
        const dept = staff.department || staff.assignedStation || '';
        if (dept !== filterDepartment) return false;
      }

      if (filterStatus !== 'all') {
        if (filterStatus === 'active' && staff.status !== 'active') return false;
        if (filterStatus === 'break' && staff.status !== 'break') return false;
        if (filterStatus === 'off' && staff.status !== 'off') return false;
      }

      return true;
    });
  }, [staffList, searchQuery, filterDepartment, filterStatus]);

  // Weekly attendance sheet chart data
  const liveRate = totalStaffCount > 0 ? Math.round((activeStaffCount / totalStaffCount) * 100) : 0;
  const weeklyAttendanceData = [
    { day: 'Mon', date: 'Oct 26', presentPct: 100, breakPct: 0, statusText: '100% Shift Covered' },
    { day: 'Tue', date: 'Oct 27', presentPct: 100, breakPct: 0, statusText: '100% Shift Covered' },
    { day: 'Wed', date: 'Oct 28', presentPct: 95, breakPct: 5, statusText: '95% On-Time' },
    {
      day: 'Thu',
      date: 'Today',
      presentPct: liveRate,
      breakPct: onBreakCount > 0 ? Math.round((onBreakCount / totalStaffCount) * 100) : 0,
      statusText: liveRate > 0 ? `${liveRate}% Live Today (${activeStaffCount}/${totalStaffCount} on duty)` : '0% Live Today (Both Off Duty)',
    },
    { day: 'Fri', date: 'Oct 30', presentPct: 0, breakPct: 0, statusText: 'Scheduled (Upcoming)' },
    { day: 'Sat', date: 'Oct 31', presentPct: 0, breakPct: 0, statusText: 'Weekend Peak' },
    { day: 'Sun', date: 'Nov 01', presentPct: 0, breakPct: 0, statusText: 'Weekend' },
  ];

  return (
    <ManagerLayoutShell
      activeNavTab="staff-shifts"
      activeStaffCount={activeStaffCount}
      staffList={staffList}
    >
      <div className={styles.container}>
        {/* Toast Feedback Banner */}
        {toastMessage && (
          <div
            style={{
              padding: '12px 20px',
              borderRadius: '10px',
              background: '#0284c7',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 16px rgba(2, 132, 199, 0.35)',
            }}
          >
            <span>{toastMessage}</span>
            <button
              onClick={() => setToastMessage(null)}
              style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Page Header */}
        <section className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIconBox}>
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h1 className={styles.title}>Staff Shifts & Attendance</h1>
              <p className={styles.subtitle}>
                Operational employee shift rostering, attendance punch tracking, and floor supervisor oversight
              </p>
            </div>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setIsRosterModalOpen(true)}
              title="Open full roster sheet"
            >
              <Users className="w-4 h-4" />
              Full Roster Sheet
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={loadStaff}
              title="Refresh staff shifts"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
        </section>

        {/* Top Summary Metrics */}
        <section className={styles.metricsGrid}>
          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#0284c7' }}>
              <Users className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Operational Staff</span>
              <span className={styles.metricVal}>{totalStaffCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Active On Floor</span>
              <span className={styles.metricVal}>{activeStaffCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Coffee className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>On Meal Break</span>
              <span className={styles.metricVal}>{onBreakCount}</span>
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricIcon} style={{ background: 'rgba(100, 116, 139, 0.15)', color: '#64748b' }}>
              <XCircle className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Off Shift</span>
              <span className={styles.metricVal}>{offShiftCount}</span>
            </div>
          </div>
        </section>

        {/* Attendance Sheet Chart Section */}
        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div className={styles.chartHeaderLeft}>
              <div className={styles.chartIconBox}>
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className={styles.chartTitle}>Attendance Sheet & Shift Coverage Chart</h2>
                <p className={styles.chartSubtitle}>
                  Weekly operational staff check-ins, floor attendance rates, and scheduled hours distribution
                </p>
              </div>
            </div>
            <div className={styles.chartHeaderRight}>
              <button
                type="button"
                className={styles.calendarTriggerBtn}
                onClick={() => setIsCalendarModalOpen(true)}
                title="Open Google Calendar - Schedule, Add/Delete Events & Upcoming Shifts"
                id="open-calendar-modal-btn"
              >
                <div className={styles.calendarFaviconBox}>
                  <div className={styles.calendarFaviconRedBar} />
                  <span className={styles.calendarFaviconDayNum}>{calendarDay}</span>
                </div>
                <span className={styles.calendarTriggerLabel}>Google Calendar</span>
                <span className={styles.calendarBadge}>{upcomingEventsCount} Events</span>
              </button>
            </div>
          </div>

          {/* Attendance Sheet KPIs */}
          <div className={styles.chartStatsRow}>
            <div className={styles.chartStatBox}>
              <span className={styles.chartStatLabel}>Overall Attendance</span>
              <div className={styles.chartStatValGroup}>
                <span className={styles.chartStatVal}>96.4%</span>
                <span className={styles.chartStatTrend}>
                  <TrendingUp className="w-3.5 h-3.5 inline mr-1" />
                  +1.8%
                </span>
              </div>
            </div>

            <div className={styles.chartStatBox}>
              <span className={styles.chartStatLabel}>Average Daily Shift</span>
              <div className={styles.chartStatValGroup}>
                <span className={styles.chartStatVal}>7.4 hrs</span>
                <span className={styles.chartStatTrend}>On target</span>
              </div>
            </div>

            <div className={styles.chartStatBox}>
              <span className={styles.chartStatLabel}>Punctuality Rate</span>
              <div className={styles.chartStatValGroup}>
                <span className={styles.chartStatVal}>98.2%</span>
                <span className={styles.chartStatTrend}>On time</span>
              </div>
            </div>

            <div className={styles.chartStatBox}>
              <span className={styles.chartStatLabel}>Floor Coverage</span>
              <div className={styles.chartStatValGroup}>
                <span className={styles.chartStatVal}>
                  {totalStaffCount > 0
                    ? `${Math.round((activeStaffCount / totalStaffCount) * 100)}%`
                    : '100%'}
                </span>
                <span className={styles.chartStatTrend}>
                  {activeStaffCount} / {totalStaffCount} on duty
                </span>
              </div>
            </div>
          </div>

          {/* 7-Day Visual Bars */}
          <div className={styles.chartVisualWrapper}>
            <div className={styles.chartBarsGrid}>
              {weeklyAttendanceData.map((d, idx) => (
                <div key={idx} className={styles.dayCol}>
                  <div className={styles.barTooltipWrapper}>
                    <span className={styles.barPercentTag}>{d.presentPct}%</span>
                    <div className={styles.barTrack} title={`${d.day} (${d.date}): ${d.statusText}`}>
                      <div
                        className={styles.barSegmentPresent}
                        style={{ height: `${d.presentPct}%` }}
                      />
                      {d.breakPct > 0 && (
                        <div
                          className={styles.barSegmentBreak}
                          style={{ height: `${d.breakPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <div className={styles.dayLabelGroup}>
                    <span className={styles.dayName}>{d.day}</span>
                    <span className={styles.dayDate}>{d.date}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Chart Legend */}
            <div className={styles.chartLegend}>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.legendDotPresent}`} />
                <span>Present / On Floor</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.legendDotBreak}`} />
                <span>Meal Break</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.legendDotOff}`} />
                <span>Rest Day / Off Shift</span>
              </div>
            </div>
          </div>
        </section>

        {/* Toolbar & Filter Controls */}
        <section className={styles.toolbarCard}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search staff name, EMP code, department, role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className={styles.filterControls}>
            {/* Department Filter */}
            <div className={styles.selectWrapper}>
              <Building className={styles.selectIcon} />
              <select
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value)}
                className={styles.filterSelect}
                aria-label="Filter by department"
              >
                <option value="all">All Departments</option>
                {uniqueDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Attendance Status Filter */}
            <div className={styles.selectWrapper}>
              <Filter className={styles.selectIcon} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={styles.filterSelect}
                aria-label="Filter by status"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active On Floor</option>
                <option value="break">On Break</option>
                <option value="off">Off Shift</option>
              </select>
            </div>
          </div>
        </section>

        {/* Staff Shift Attendance List Table */}
        <section className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <div className={styles.tableHeaderLeft}>
              <h2 className={styles.tableTitle}>Operational Staff Roster & Punch Log</h2>
              <span className={styles.tableBadge}>
                {filteredStaff.length} {filteredStaff.length === 1 ? 'Employee' : 'Employees'}
              </span>
            </div>
            <div className={styles.tableSubtitle}>
              Floor staff records · Real-time attendance punch & station supervision
            </div>
          </div>

          <div className={styles.tableResponsive}>
            <table className={styles.table}>
              <thead className={styles.thead}>
                <tr>
                  <th className={styles.th}>Employee</th>
                  <th className={styles.th}>Role & Department</th>
                  <th className={styles.th}>Shift Schedule</th>
                  <th className={styles.th}>Attendance Punch</th>
                  <th className={styles.th}>Live Status</th>
                  <th className={styles.th}>Contact</th>
                  <th className={styles.th}>Supervisor Actions</th>
                </tr>
              </thead>
              <tbody className={styles.tbody}>
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={7} className={styles.emptyState}>
                      {staffList.length === 0
                        ? 'No non-management operational staff found. Registered staff will automatically appear here.'
                        : 'No staff members match the selected filters or search query.'}
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((staff) => {
                    const isActive = staff.status === 'active';
                    const isBreak = staff.status === 'break';

                    const initials = staff.name
                      ? staff.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'ST';

                    return (
                      <tr
                        key={staff.id}
                        className={`${styles.tr} ${styles.trClickable}`}
                        onClick={() => setSelectedEmployee(staff)}
                        title="Click to view detailed individual attendance, working hours & shifts"
                      >
                        {/* Employee Name & Code */}
                        <td className={styles.td}>
                          <div className={styles.employeeCell}>
                            <div className={styles.avatarBox}>
                              {initials}
                            </div>
                            <div className={styles.empInfoGroup}>
                              <span className={styles.empName}>{staff.name}</span>
                              <span className={styles.empCode}>
                                {staff.employeeCode || `EMP-${staff.id}`}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role & Department */}
                        <td className={styles.td}>
                          <div className={styles.roleDeptCell}>
                            <span className={styles.rolePill}>{staff.role || 'Staff Member'}</span>
                            <span className={styles.deptText}>
                              {staff.department || staff.assignedStation || 'Floor Operations'}
                            </span>
                          </div>
                        </td>

                        {/* Shift Schedule */}
                        <td className={styles.td}>
                          <div className={styles.shiftCell}>
                            <div className={styles.shiftTime}>
                              <Clock className="w-3.5 h-3.5 text-sky-500" />
                              <span>Starts: {staff.shiftStart || '09:00 AM'}</span>
                            </div>
                            <span className={styles.shiftDuration}>
                              {staff.shiftDuration || 'Morning (09:00 AM - 05:00 PM)'}
                            </span>
                            {staff.shiftHours !== undefined && staff.shiftHours > 0 && (
                              <span style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 600 }}>
                                {staff.shiftHours} hrs worked ({staff.days || 1} {staff.days === 1 ? 'day' : 'days'})
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Attendance Punch */}
                        <td className={styles.td}>
                          <div className={styles.punchCell}>
                            <span
                              className={`${styles.punchDot} ${
                                isActive
                                  ? styles.punchDotIn
                                  : isBreak
                                  ? styles.punchDotBreak
                                  : styles.punchDotOut
                              }`}
                            />
                            <div className={styles.punchTextGroup}>
                              <span className={styles.punchStatus}>
                                {isActive
                                  ? 'Clocked In'
                                  : isBreak
                                  ? 'On Meal Break'
                                  : 'Not Signed In'}
                              </span>
                              <span className={styles.punchTime}>
                                {isActive
                                  ? staff.shiftStart || '09:00 AM punch'
                                  : isBreak
                                  ? 'Paused (Break)'
                                  : 'Off duty today'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Live Status Badge */}
                        <td className={styles.td}>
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
                              : 'Off Duty'}
                          </span>
                        </td>

                        {/* Contact */}
                        <td className={styles.td}>
                          <div className={styles.contactCell}>
                            {staff.phone ? (
                              <a
                                href={`tel:${staff.phone}`}
                                className={styles.contactPhone}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                <span>{staff.phone}</span>
                              </a>
                            ) : (
                              <span className={styles.contactPhone}>
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                <span>—</span>
                              </span>
                            )}
                            {staff.email && (
                              <span className={styles.contactEmail}>{staff.email}</span>
                            )}
                          </div>
                        </td>

                        {/* Supervisor Actions */}
                        <td className={styles.td}>
                          <div className={styles.actionsCell}>
                            <button
                              type="button"
                              className={`${styles.actionBtn} ${styles.actionBtnInfo}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEmployee(staff);
                              }}
                              title="View individual attendance & shift working hours"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Attendance</span>
                            </button>

                            <button
                              type="button"
                              className={`${styles.actionBtn} ${
                                isActive ? styles.actionBtn : styles.actionBtnSuccess
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleAttendance(staff);
                              }}
                              title={isActive ? 'Clock Out Employee' : 'Clock In Employee'}
                            >
                              {isActive ? (
                                <>
                                  <UserX className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Clock Out</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>Clock In</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              className={`${styles.actionBtn} ${
                                isBreak ? styles.actionBtnPrimary : ''
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleBreak(staff);
                              }}
                              title={isBreak ? 'End Meal Break' : 'Grant Meal Break'}
                            >
                              <Coffee className="w-3.5 h-3.5 text-amber-500" />
                              <span>{isBreak ? 'End Break' : 'Break'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Individual Employee Attendance & Working Hours Modal */}
      <EmployeeAttendanceModal
        employee={selectedEmployee}
        isOpen={!!selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onToggleAttendance={handleToggleAttendance}
        onToggleBreak={handleToggleBreak}
      />

      {/* Full Staff Roster Modal */}
      <StaffRosterModal
        staffList={staffList}
        isOpen={isRosterModalOpen}
        onClose={() => setIsRosterModalOpen(false)}
      />

      {/* Interactive Google Calendar Modal with Add/Delete Events & Schedule */}
      <GoogleCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        onEventsCountChange={setUpcomingEventsCount}
      />
    </ManagerLayoutShell>
  );
}
