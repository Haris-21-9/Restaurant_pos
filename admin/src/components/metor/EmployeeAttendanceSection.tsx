import { useState, useMemo, useEffect, useCallback } from "react";
import { fetcher, API_BASE } from "@/lib/fetcher";
import { supabase } from "@/lib/supabase";
import {
  CalendarDays,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";

interface AttendanceRecordItem {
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
}

interface AttendanceSummary {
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

interface EmployeeAttendanceSectionProps {
  employeeId: string | number;
  employeeName: string;
  employeeStatus?: string;
  shiftTiming?: string;
}

type DayStatus =
  | "present"
  | "active"
  | "break"
  | "late"
  | "half_day"
  | "absent"
  | "weekend"
  | "unlogged"
  | "scheduled";

function formatLocalTime(iso?: string | null, fallback?: string | null): string | undefined {
  if (iso) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
  }
  return fallback || undefined;
}

function formatTime24Input(iso?: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
}

export function EmployeeAttendanceSection({
  employeeId,
  employeeName,
  employeeStatus,
  shiftTiming,
}: EmployeeAttendanceSectionProps) {
  const now = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [now]);

  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth() + 1);
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(todayIso);

  const [records, setRecords] = useState<AttendanceRecordItem[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Add / Update Attendance Form State
  const [entryStatus, setEntryStatus] = useState<
    "Present" | "Late" | "Half Day" | "Absent"
  >("Present");
  const [entryInTime, setEntryInTime] = useState<string>("09:00");
  const [entryOutTime, setEntryOutTime] = useState<string>("17:00");
  const [entryNotes, setEntryNotes] = useState<string>("");

  const loadAttendance = useCallback(async () => {
    if (!employeeId) return;
    setIsLoading(true);
    try {
      const res: any = await fetcher(
        `/attendance/employee/${encodeURIComponent(String(employeeId))}?month=${viewMonth}&year=${viewYear}`,
      );
      if (res?.success) {
        setRecords(Array.isArray(res.records) ? res.records : []);
        setSummary(res.summary || null);
      } else {
        setRecords([]);
        setSummary(null);
      }
    } catch {
      setRecords([]);
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, [employeeId, viewMonth, viewYear]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    const rec = records.find((r) => r.date?.slice(0, 10) === selectedIsoDate);
    if (rec) {
      const st = rec.status;
      if (st === "Full Day Leave" || st === "Absent") {
        setEntryStatus("Absent");
      } else if (st === "Late" || st === "Half Day") {
        setEntryStatus(st);
      } else {
        setEntryStatus("Present");
      }
      setEntryInTime(formatTime24Input(rec.sign_in_iso) || "09:00");
      setEntryOutTime(formatTime24Input(rec.sign_out_iso) || "17:00");
      setEntryNotes(rec.notes || "");
    } else {
      setEntryStatus("Present");
      setEntryInTime("09:00");
      setEntryOutTime("17:00");
      setEntryNotes("");
    }
  }, [selectedIsoDate, records]);

  const monthTitle = useMemo(() => {
    return new Date(viewYear, viewMonth - 1, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;

  const isOnDuty = (employeeStatus || "").toLowerCase().includes("duty") || (employeeStatus || "").toLowerCase() === "active";
  const isOnBreak = (employeeStatus || "").toLowerCase().includes("break");

  const todayRecord = useMemo(
    () => records.find((r) => r.date?.slice(0, 10) === todayIso),
    [records, todayIso],
  );

  const todayPunchStatus = useMemo(() => {
    if (isOnBreak) return { time: "On Break", sub: "Meal Break" };
    if (todayRecord) {
      const localIn = formatLocalTime(todayRecord.sign_in_iso, todayRecord.sign_in_time);
      if (localIn) {
        return {
          time: localIn,
          sub:
            todayRecord.is_active_now || isOnDuty
              ? "Clocked In (Active)"
              : `${todayRecord.status} (${Number(todayRecord.total_worked_hours || 0).toFixed(1)}h)`,
        };
      }
      if (todayRecord.status === "Full Day Leave" || todayRecord.status === "Absent") {
        return { time: "Absent", sub: "Absent / Leave" };
      }
    }
    if (isOnDuty) return { time: "Active", sub: "On Duty Today" };
    return { time: "Off Shift", sub: "Not Clocked In" };
  }, [todayRecord, isOnDuty, isOnBreak]);

  const calendarCells = useMemo(() => {
    const recMap: Record<string, AttendanceRecordItem> = {};
    records.forEach((r) => {
      if (r.date) recMap[r.date.slice(0, 10)] = r;
    });

    const firstDay = new Date(viewYear, viewMonth - 1, 1);
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{
      day: number;
      isoDate: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      isWeekend: boolean;
      status: DayStatus;
      statusLabel: string;
      punchIn?: string;
      punchOut?: string;
      hours?: string;
      notes?: string;
    }> = [];

    const prevLast = new Date(viewYear, viewMonth - 1, 0).getDate();
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevLast - i;
      const pm = viewMonth === 1 ? 12 : viewMonth - 1;
      const py = viewMonth === 1 ? viewYear - 1 : viewYear;
      cells.push({
        day: d,
        isoDate: `${py}-${String(pm).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        isCurrentMonth: false,
        isToday: false,
        isWeekend: false,
        status: "scheduled",
        statusLabel: "",
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth - 1, d);
      const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
      const isoDate = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isToday = isoDate === todayIso;
      const isFuture = isoDate > todayIso;
      const rec = recMap[isoDate];

      if (rec) {
        const stLower = (rec.status || "").toLowerCase();
        let status: DayStatus = "present";
        let statusLabel = "Present";
        if (isToday && isOnBreak) {
          status = "break";
          statusLabel = "On Break";
        } else if (rec.is_active_now || (isToday && isOnDuty && stLower !== "late")) {
          status = "active";
          statusLabel = "Active";
        } else if (stLower.includes("half")) {
          status = "half_day";
          statusLabel = "Half Day";
        } else if (stLower.includes("late")) {
          status = "late";
          statusLabel = "Late";
        } else if (stLower.includes("leave") || stLower.includes("absent")) {
          status = "absent";
          statusLabel = "Absent / Leave";
        }
        const hrsNum = Number(rec.total_worked_hours || 0);
        cells.push({
          day: d,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isWeekend,
          status,
          statusLabel,
          punchIn: formatLocalTime(rec.sign_in_iso, rec.sign_in_time),
          punchOut: rec.is_active_now
            ? "Active On Floor"
            : formatLocalTime(rec.sign_out_iso, rec.sign_out_time),
          hours: hrsNum > 0 ? `${hrsNum.toFixed(1)}h` : rec.is_active_now ? "Live" : undefined,
          notes: rec.notes || rec.status,
        });
      } else if (isToday && (isOnDuty || isOnBreak)) {
        cells.push({
          day: d,
          isoDate,
          isCurrentMonth: true,
          isToday: true,
          isWeekend,
          status: isOnBreak ? "break" : "active",
          statusLabel: isOnBreak ? "On Break" : "Active",
          hours: "Live",
          notes: isOnBreak ? "Currently on meal break" : "Currently active on duty",
        });
      } else if (isWeekend) {
        cells.push({
          day: d,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isWeekend: true,
          status: "weekend",
          statusLabel: "Weekend",
          notes: "Weekend / Rest Day",
        });
      } else if (isFuture) {
        cells.push({
          day: d,
          isoDate,
          isCurrentMonth: true,
          isToday: false,
          isWeekend: false,
          status: "scheduled",
          statusLabel: "Scheduled",
          notes: `Scheduled (${shiftTiming || "Morning Shift"})`,
        });
      } else {
        cells.push({
          day: d,
          isoDate,
          isCurrentMonth: true,
          isToday,
          isWeekend: false,
          status: isToday ? "scheduled" : "unlogged",
          statusLabel: isToday ? "Pending" : "No Record",
          notes: isToday ? "Not clocked in yet today" : "No punch recorded",
        });
      }
    }

    const rem = cells.length % 7;
    if (rem !== 0) {
      const needed = 7 - rem;
      const nm = viewMonth === 12 ? 1 : viewMonth + 1;
      const ny = viewMonth === 12 ? viewYear + 1 : viewYear;
      for (let d = 1; d <= needed; d++) {
        cells.push({
          day: d,
          isoDate: `${ny}-${String(nm).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
          isCurrentMonth: false,
          isToday: false,
          isWeekend: false,
          status: "scheduled",
          statusLabel: "",
        });
      }
    }

    return cells;
  }, [records, viewYear, viewMonth, todayIso, isOnDuty, isOnBreak, shiftTiming]);

  const selectedDay = useMemo(() => {
    return (
      calendarCells.find((c) => c.isoDate === selectedIsoDate && c.isCurrentMonth) ||
      calendarCells.find((c) => c.isToday && c.isCurrentMonth) ||
      calendarCells.find((c) => c.isCurrentMonth)
    );
  }, [calendarCells, selectedIsoDate]);

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay) return;
    setIsSaving(true);
    const includeTimes =
      entryStatus === "Present" || entryStatus === "Late" || entryStatus === "Half Day";

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("auth_token") || localStorage.getItem("token")
          : null;

      let saved = false;
      try {
        const res = await fetch(`${API_BASE}/attendance/record-leave`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            employee_id: Number(employeeId),
            date: selectedDay.isoDate,
            status: entryStatus,
            sign_in_time: includeTimes ? entryInTime : undefined,
            sign_out_time: includeTimes ? entryOutTime : undefined,
            notes: entryNotes.trim() || `Logged ${entryStatus} by Admin`,
          }),
        });
        if (res.ok) saved = true;
      } catch {
        // Fallback to direct Supabase upsert below
      }

      if (!saved) {
        const isAbsent = entryStatus === "Absent";
        let workedHrs =
          entryStatus === "Present" || entryStatus === "Late"
            ? 8
            : entryStatus === "Half Day"
            ? 4
            : 0;
        const signInIso =
          !isAbsent && includeTimes && entryInTime
            ? new Date(`${selectedDay.isoDate}T${entryInTime}`).toISOString()
            : null;
        const signOutIso =
          !isAbsent && includeTimes && entryOutTime
            ? new Date(`${selectedDay.isoDate}T${entryOutTime}`).toISOString()
            : null;
        if (signInIso && signOutIso) {
          const diff = (new Date(signOutIso).getTime() - new Date(signInIso).getTime()) / 3600000;
          if (diff > 0) workedHrs = Number(diff.toFixed(2));
        }
        const leaveHrs = isAbsent
          ? 8
          : entryStatus === "Half Day"
          ? Math.max(0, 8 - workedHrs)
          : 0;

        const payloadRow = {
          employee_id: Number(employeeId),
          date: selectedDay.isoDate,
          status: entryStatus,
          leave_hours: leaveHrs,
          total_worked_hours: workedHrs,
          sign_in_time: signInIso,
          sign_out_time: signOutIso,
          notes: entryNotes.trim() || `Logged ${entryStatus} by Admin`,
        };

        const { data: existingRow } = await supabase
          .from("attendances")
          .select("id")
          .eq("employee_id", Number(employeeId))
          .eq("date", selectedDay.isoDate)
          .maybeSingle();

        if (existingRow?.id) {
          await supabase.from("attendances").update(payloadRow).eq("id", existingRow.id);
        } else {
          await supabase.from("attendances").insert(payloadRow);
        }
      }

      toast.success(`Attendance saved for ${employeeName} (${selectedDay.isoDate})`);
      await loadAttendance();
    } catch {
      toast.error("Failed to save attendance entry");
    } finally {
      setIsSaving(false);
    }
  };

  const dotColorClass = (status: DayStatus) => {
    if (status === "half_day") return "bg-rose-500";
    if (status === "late" || status === "break") return "bg-amber-500";
    return "";
  };

  const presentTotal = (summary?.present_days || 0) + (summary?.late_days || 0);
  const recordedTotal = summary?.total_recorded_days || 0;

  return (
    <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
      {/* Header & Legend */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays size={17} className="text-sky-500" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Attendance &amp; Calendar Overview ({monthTitle})
          </h4>
        </div>
        <div className="flex items-center flex-wrap gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500" /> Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Late
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Half Day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-red-500" /> Absent / Leave
          </span>
        </div>
      </div>

      {/* 4 Attendance KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Working Hours
          </span>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {(summary?.total_worked_hours ?? 0).toFixed(1)} hrs
          </div>
          <span className="text-[11px] text-slate-400">
            {recordedTotal} {recordedTotal === 1 ? "shift" : "shifts"} logged
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Attendance Rate
          </span>
          <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {summary?.attendance_rate ?? 0}%
          </div>
          <span className="text-[11px] text-slate-400">
            {presentTotal} / {recordedTotal} recorded
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Punctuality
          </span>
          <div className="text-lg font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
            {summary?.punctuality_rate ?? 100}%
          </div>
          <span className="text-[11px] text-slate-400">
            {summary?.late_days ? `${summary.late_days} late` : "On-time record"}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Today&apos;s Punch
          </span>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {todayPunchStatus.time}
          </div>
          <span className="text-[11px] text-slate-400">{todayPunchStatus.sub}</span>
        </div>
      </div>

      {/* 2-Column Split: Left Details + Add Form | Right Compact Phone Calendar */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_292px] gap-4 items-start">
        {/* Left: Selected Date Details + Add/Update Form */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-3">
          {selectedDay && (
            <>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-sky-500" />
                  <strong className="text-sm text-slate-900 dark:text-white">
                    {new Date(`${selectedDay.isoDate}T12:00:00`).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </strong>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25">
                  {selectedDay.statusLabel}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-2">
                {selectedDay.punchIn ? (
                  <>
                    <span>
                      Punch In: <strong>{selectedDay.punchIn}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Punch Out: <strong>{selectedDay.punchOut || "-"}</strong>
                    </span>
                    {selectedDay.hours && (
                      <>
                        <span>·</span>
                        <span>
                          Worked: <strong>{selectedDay.hours}</strong>
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <span>{selectedDay.notes || "No punch data recorded for this date."}</span>
                )}
              </div>

              <form onSubmit={handleSaveAttendance} className="space-y-2.5 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <PlusCircle size={14} className="text-sky-500" />
                  <span>Add / Update Attendance ({selectedDay.isoDate})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Status
                    </label>
                    <select
                      value={entryStatus}
                      onChange={(e) => setEntryStatus(e.target.value as any)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white"
                    >
                      <option value="Present">Present</option>
                      <option value="Late">Late</option>
                      <option value="Half Day">Half Day</option>
                      <option value="Absent">Absent / Leave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Clock In
                    </label>
                    <input
                      type="time"
                      value={entryInTime}
                      onChange={(e) => setEntryInTime(e.target.value)}
                      disabled={entryStatus === "Absent"}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Clock Out
                    </label>
                    <input
                      type="time"
                      value={entryOutTime}
                      onChange={(e) => setEntryOutTime(e.target.value)}
                      disabled={entryStatus === "Absent"}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Optional note..."
                    value={entryNotes}
                    onChange={(e) => setEntryNotes(e.target.value)}
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="h-8 px-3.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {isSaving && <Loader2 size={12} className="animate-spin" />}
                    <span>{isSaving ? "Saving..." : "Save"}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Right: Compact Phone-Style Calendar Widget */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-1 mb-2">
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 1) {
                  setViewMonth(12);
                  setViewYear((y) => y - 1);
                } else {
                  setViewMonth((m) => m - 1);
                }
              }}
              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-sky-600 hover:text-white transition cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5">
              {isLoading && <Loader2 size={12} className="animate-spin text-sky-500" />}
              <span className="text-xs font-bold text-slate-900 dark:text-white">{monthTitle}</span>
              {!isViewingCurrentMonth && (
                <button
                  type="button"
                  onClick={() => {
                    const c = new Date();
                    setViewYear(c.getFullYear());
                    setViewMonth(c.getMonth() + 1);
                    setSelectedIsoDate(todayIso);
                  }}
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-600 cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (viewMonth === 12) {
                  setViewMonth(1);
                  setViewYear((y) => y + 1);
                } else {
                  setViewMonth((m) => m + 1);
                }
              }}
              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-sky-600 hover:text-white transition cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 mb-1">
            {["M", "T", "W", "T", "F", "S", "S"].map((wd, i) => (
              <span key={i}>{wd}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              const isSelected = selectedDay?.isoDate === cell.isoDate && cell.isCurrentMonth;
              const isPresentBox = cell.isCurrentMonth && (cell.status === "present" || cell.status === "active");
              const isAbsentBox = cell.isCurrentMonth && cell.status === "absent";
              const dotClass = cell.isCurrentMonth ? dotColorClass(cell.status) : "";
              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  disabled={!cell.isCurrentMonth}
                  onClick={() => cell.isCurrentMonth && setSelectedIsoDate(cell.isoDate)}
                  title={cell.isCurrentMonth ? `${cell.isoDate}: ${cell.statusLabel}` : undefined}
                  className={`h-8 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition cursor-pointer ${
                    !cell.isCurrentMonth
                      ? "opacity-20 cursor-default"
                      : isPresentBox
                      ? "bg-emerald-500 text-white shadow-xs hover:bg-emerald-600"
                      : isAbsentBox
                      ? "bg-red-500 text-white shadow-xs hover:bg-red-600"
                      : cell.isToday
                      ? "border border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                      : cell.isWeekend
                      ? "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      : "text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  } ${
                    isSelected
                      ? isPresentBox || isAbsentBox
                        ? "ring-2 ring-sky-600 ring-offset-1 dark:ring-offset-slate-950"
                        : "ring-2 ring-sky-600 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      : ""
                  }`}
                >
                  <span className="leading-none">{cell.day}</span>
                  {dotClass && (
                    <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EmployeeAttendanceSection;
