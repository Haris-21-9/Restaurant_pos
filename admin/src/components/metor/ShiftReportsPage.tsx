import { useState, useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { ShiftMonthlyResponse, ShiftMonthlyItem } from "@/lib/api";
import {
  Clock,
  Calendar,
  Users,
  Search,
  Download,
  RotateCcw,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  UserCheck,
  Filter,
  ArrowUpDown,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import "./ShiftReportsPage.css";

const MONTHS = [
  { value: "all", label: "All Months" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const YEARS = ["2026", "2025", "2024"];

export function ShiftReportsPage() {
  const currentMonthNum = new Date().getMonth() + 1;
  const currentYearNum = new Date().getFullYear();

  // Filters State
  const [selectedMonth, setSelectedMonth] = useState<string>(String(currentMonthNum));
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYearNum));
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"hours" | "name" | "month">("hours");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Dynamic SWR Endpoint
  const queryParams = new URLSearchParams();
  if (selectedYear) queryParams.set("year", selectedYear);
  if (selectedMonth && selectedMonth !== "all") queryParams.set("month", selectedMonth);
  const swrEndpoint = `/shifts/monthly${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

  // Fetch data using SWR
  const { data: responseData, error, isLoading, mutate } = useSWR<ShiftMonthlyResponse>(
    swrEndpoint,
    fetcher,
    {
      revalidateOnFocus: true,
      dedupingInterval: 3000,
    }
  );

  const rawList: ShiftMonthlyItem[] = useMemo(() => {
    if (!responseData) return [];
    if (Array.isArray(responseData)) return responseData;
    if (Array.isArray(responseData.data)) return responseData.data;
    return [];
  }, [responseData]);

  // Client filtering & sorting
  const filteredList = useMemo(() => {
    let list = rawList.map((item) => {
      const mins = Number(item.total_minutes ?? (item as any).duration_minutes ?? 0);
      const hrs = Number.isFinite(Number(item.total_hours))
        ? Number(item.total_hours)
        : Number((mins / 60).toFixed(1));
      const count = Number(item.shifts_count ?? 0);
      const status =
        item.status ||
        ((item as any).is_active_now
          ? "Active"
          : count > 0
          ? "Completed"
          : "No Shifts");

      return {
        ...item,
        user_name: item.user_name || (item as any).cashier_name || `Staff #${item.user_id || "—"}`,
        role: item.role || (item as any).cashier_role || "Employee",
        month: item.month || MONTHS.find((m) => m.value === selectedMonth)?.label || "—",
        year: item.year || Number(selectedYear),
        total_minutes: mins,
        total_hours: hrs,
        shifts_count: count,
        status,
      };
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.user_name.toLowerCase().includes(q) ||
          (item.user_email && item.user_email.toLowerCase().includes(q)) ||
          item.role.toLowerCase().includes(q)
      );
    }

    if (roleFilter !== "all") {
      list = list.filter((item) => item.role.toLowerCase().includes(roleFilter.toLowerCase()));
    }

    list.sort((a, b) => {
      let comp = 0;
      if (sortBy === "hours") {
        comp = Number(a.total_hours) - Number(b.total_hours);
      } else if (sortBy === "name") {
        comp = a.user_name.localeCompare(b.user_name);
      } else if (sortBy === "month") {
        comp = (a.month_number || 0) - (b.month_number || 0);
      }
      return sortOrder === "asc" ? comp : -comp;
    });

    return list;
  }, [rawList, searchQuery, roleFilter, sortBy, sortOrder, selectedMonth, selectedYear]);

  // Aggregate KPI summary
  const summaryMetrics = useMemo(() => {
    const totalHours = filteredList.reduce((acc, curr) => acc + Number(curr.total_hours || 0), 0);
    const totalMinutes = filteredList.reduce((acc, curr) => acc + Number(curr.total_minutes || 0), 0);
    const totalShifts = filteredList.reduce((acc, curr) => acc + Number(curr.shifts_count || 0), 0);
    const activeStaffUsers = new Set(
      filteredList
        .filter((i) => Number(i.shifts_count || 0) > 0 || i.status === "Active" || i.status === "On Break")
        .map((i) => i.user_id)
    ).size;
    const avgShiftMinutes = totalShifts > 0 ? Math.round(totalMinutes / totalShifts) : 0;
    const avgShiftHours = (avgShiftMinutes / 60).toFixed(1);

    return {
      totalHours: totalHours.toFixed(1),
      totalMinutes,
      totalShifts,
      distinctUsers: activeStaffUsers,
      avgShiftHours,
    };
  }, [filteredList]);

  // Toggle sorting
  const handleSort = (field: "hours" | "name" | "month") => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  // CSV Export handler
  const handleExportCsv = () => {
    if (filteredList.length === 0) {
      toast.warning("No shift data to export");
      return;
    }

    const headers = ["Employee Name", "Role", "Email", "Month", "Year", "Total Hours", "Total Minutes", "Shifts Count"];
    const rows = filteredList.map((i) => [
      `"${i.user_name}"`,
      `"${i.role}"`,
      `"${i.user_email || ""}"`,
      `"${i.month}"`,
      i.year,
      i.total_hours,
      i.total_minutes,
      i.shifts_count,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `shift_reports_${selectedYear}_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Shift Report CSV exported successfully!");
  };

  const getRoleBadgeClass = (role: string) => {
    const r = (role || "").toLowerCase();
    if (r.includes("admin")) return "badge-role admin";
    if (r.includes("manager")) return "badge-role manager";
    if (r.includes("kitchen") || r.includes("chef") || r.includes("cook")) return "badge-role kitchen";
    if (r.includes("rider") || r.includes("driver") || r.includes("delivery")) return "badge-role rider";
    return "badge-role cashier";
  };

  return (
    <div className="shift-reports-container">
      {/* 1. Header Banner */}
      <div className="shift-reports-header">
        <div className="header-titles">
          <div className="header-badge">
            <Clock className="w-3.5 h-3.5" />
            <span>Time & Shift Tracking System</span>
          </div>
          <h1 className="header-title">Staff Monthly Shift Reports</h1>
          <p className="header-subtitle">
            Audited accumulated working hours grouped by employee and calendar month with automatic clock-in/out reconciliation.
          </p>
        </div>

        <div className="header-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              mutate();
              toast.info("Refreshed shift logs from database");
            }}
            className="refresh-btn"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            onClick={handleExportCsv}
            className="export-btn bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          >
            <Download className="w-4 h-4 mr-1.5" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* 2. Top Controls & Filters Bar */}
      <div className="shift-filters-card">
        <div className="filters-grid">
          {/* Month Selector */}
          <div className="filter-group">
            <label className="filter-label">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Month</span>
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="filter-select"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Year Selector */}
          <div className="filter-group">
            <label className="filter-label">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Year</span>
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="filter-select"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Role Filter */}
          <div className="filter-group">
            <label className="filter-label">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Role</span>
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Roles</option>
              <option value="cashier">Cashiers</option>
              <option value="manager">Managers</option>
              <option value="kitchen">Kitchen Staff</option>
              <option value="rider">Riders</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          {/* Search Box */}
          <div className="filter-group search-group">
            <label className="filter-label">
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Search Employee</span>
            </label>
            <div className="search-input-wrapper">
              <Search className="w-4 h-4 search-icon" />
              <input
                type="text"
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="filter-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="search-clear-btn"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Summary Metric Cards */}
      <div className="shift-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-box bg-blue-500/10 text-blue-500">
            <Clock className="w-5 h-5" />
          </div>
          <div className="kpi-content">
            <p className="kpi-label">Total Accumulated Hours</p>
            <h3 className="kpi-value">{summaryMetrics.totalHours} <span className="text-sm font-normal text-muted-foreground">hrs</span></h3>
            <span className="kpi-subtext">{summaryMetrics.totalMinutes.toLocaleString()} total logged minutes</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-box bg-emerald-500/10 text-emerald-500">
            <Users className="w-5 h-5" />
          </div>
          <div className="kpi-content">
            <p className="kpi-label">Active Staff Members</p>
            <h3 className="kpi-value">{summaryMetrics.distinctUsers} <span className="text-sm font-normal text-muted-foreground">employees</span></h3>
            <span className="kpi-subtext">Clocked in across this period</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-box bg-amber-500/10 text-amber-500">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="kpi-content">
            <p className="kpi-label">Avg Shift Duration</p>
            <h3 className="kpi-value">{summaryMetrics.avgShiftHours} <span className="text-sm font-normal text-muted-foreground">hrs / shift</span></h3>
            <span className="kpi-subtext">Across {summaryMetrics.totalShifts} recorded shifts</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-box bg-purple-500/10 text-purple-500">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="kpi-content">
            <p className="kpi-label">Total Shifts Logged</p>
            <h3 className="kpi-value">{summaryMetrics.totalShifts} <span className="text-sm font-normal text-muted-foreground">shifts</span></h3>
            <span className="kpi-subtext">Reconciled via JWT sessions</span>
          </div>
        </div>
      </div>

      {/* 4. Data Table Card */}
      <div className="shift-table-card">
        <div className="table-header-bar">
          <div className="table-header-left">
            <h2 className="table-title">Employee Monthly Hours</h2>
            <span className="records-count-badge">
              {filteredList.length} {filteredList.length === 1 ? "Record" : "Records"}
            </span>
          </div>
          <div className="table-header-right text-xs text-muted-foreground">
            Month: <strong className="text-foreground">{MONTHS.find((m) => m.value === selectedMonth)?.label || "All"}</strong> • Year: <strong className="text-foreground">{selectedYear}</strong>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="shift-data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort("name")} className="sortable-th">
                  <div className="th-flex">
                    <span>Employee Name</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th>Role</th>
                <th onClick={() => handleSort("month")} className="sortable-th">
                  <div className="th-flex">
                    <span>Month</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort("hours")} className="sortable-th text-right">
                  <div className="th-flex justify-end">
                    <span>Total Hours Worked</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="text-right">Total Duration</th>
                <th className="text-center">Shifts Count</th>
                <th className="text-center">Shift Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                // Skeleton loading rows
                [1, 2, 3, 4, 5].map((idx) => (
                  <tr key={`skeleton-${idx}`} className="skeleton-row">
                    <td>
                      <div className="skeleton-cell w-36 h-4" />
                    </td>
                    <td>
                      <div className="skeleton-cell w-20 h-4" />
                    </td>
                    <td>
                      <div className="skeleton-cell w-24 h-4" />
                    </td>
                    <td className="text-right">
                      <div className="skeleton-cell w-20 h-4 ml-auto" />
                    </td>
                    <td className="text-right">
                      <div className="skeleton-cell w-20 h-4 ml-auto" />
                    </td>
                    <td className="text-center">
                      <div className="skeleton-cell w-12 h-4 mx-auto" />
                    </td>
                    <td className="text-center">
                      <div className="skeleton-cell w-16 h-4 mx-auto" />
                    </td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={7} className="table-empty-cell error-state">
                    <p className="font-semibold text-rose-500">Failed to load monthly shift reports</p>
                    <p className="text-xs text-muted-foreground mt-1">{error?.message || "Check backend connection"}</p>
                    <Button size="sm" variant="outline" onClick={() => mutate()} className="mt-3">
                      Retry
                    </Button>
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty-cell">
                    <div className="empty-state-content">
                      <FileSpreadsheet className="w-10 h-10 text-muted-foreground opacity-40 mb-2" />
                      <p className="font-semibold text-foreground">No shift records found</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Try selecting another month or year, or ensure employees have logged shifts.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedMonth("all");
                          setSearchQuery("");
                          setRoleFilter("all");
                        }}
                        className="mt-3 text-xs"
                      >
                        Reset Filters
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredList.map((item, idx) => {
                  const initial = (item.user_name || "E").charAt(0).toUpperCase();
                  return (
                    <tr key={`${item.user_id}-${item.month}-${item.year}-${idx}`} className="shift-row">
                      {/* Employee Info */}
                      <td>
                        <div className="employee-info-cell">
                          <div className="employee-avatar">{initial}</div>
                          <div className="employee-details">
                            <span className="employee-name">{item.user_name}</span>
                            {item.user_email && <span className="employee-email">{item.user_email}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td>
                        <span className={getRoleBadgeClass(item.role)}>{item.role || "Employee"}</span>
                      </td>

                      {/* Month & Year */}
                      <td>
                        <div className="month-badge-cell">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground mr-1" />
                          <span className="font-medium text-foreground">{item.month}</span>
                          <span className="text-xs text-muted-foreground ml-1">({item.year})</span>
                        </div>
                      </td>

                      {/* Total Hours Worked */}
                      <td className="text-right">
                        <div className="hours-worked-badge">
                          <span className="hours-number">{Number(item.total_hours).toFixed(1)}</span>
                          <span className="hours-unit">hrs</span>
                        </div>
                      </td>

                      {/* Duration Minutes */}
                      <td className="text-right font-mono text-xs text-muted-foreground">
                        {Number(item.total_minutes || (item as any).duration_minutes || 0).toLocaleString()} mins
                      </td>

                      {/* Shifts Count */}
                      <td className="text-center">
                        <span className="shifts-count-pill">{item.shifts_count} shifts</span>
                      </td>

                      {/* Status */}
                      <td className="text-center">
                        {(() => {
                          const st = String(item.status || "No Shifts");
                          const stLower = st.toLowerCase();
                          const badgeMod = stLower.includes("active")
                            ? "active"
                            : stLower.includes("break")
                            ? "break"
                            : stLower.includes("completed")
                            ? "completed"
                            : "inactive";
                          return (
                            <span className={`status-badge ${badgeMod}`}>
                              <span className="status-dot" />
                              {st}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="table-footer-bar">
          <span className="text-xs text-muted-foreground">
            Displaying accumulated shift logs recorded via authenticated clock-in on login & clock-out on logout.
          </span>
          <span className="text-xs font-mono text-muted-foreground">Multani POS Shift Audit</span>
        </div>
      </div>
    </div>
  );
}
