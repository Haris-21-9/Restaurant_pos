import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { ExternalLink, Loader2 } from "lucide-react";
import "./AdminManagerTerminalDropdown.css";

interface ManagerEmployee {
  id: string | number;
  employee_code?: string;
  name: string;
  role?: string;
  department?: string;
  shiftRole: string;
  isActiveShift: boolean;
}

const MANAGER_BASE_URL =
  (import.meta as any).env?.VITE_MANAGER_TERMINAL_URL ||
  (import.meta as any).env?.VITE_MANAGER_URL ||
  "http://localhost:3010";

export function AdminManagerTerminalDropdown({
  onSelect,
}: {
  onSelect?: () => void;
}) {
  const [managers, setManagers] = useState<ManagerEmployee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchManagers = useCallback(async () => {
    try {
      // 1. Fetch live employees with manager or supervisor role
      const { data: empData, error: empErr } = await supabase
        .from("employees")
        .select("id, employee_code, name, role, department, status")
        .or("role.ilike.%manager%,role.ilike.%supervisor%,department.ilike.%management%");

      if (empErr) {
        console.warn("[AdminManagerTerminalDropdown] Employee query notice:", empErr);
      }

      const activeEmployees = empData || [];

      // 2. Fetch live attendances for today (using exact schema: date, sign_in_time, sign_out_time)
      const today = new Date().toISOString().split("T")[0];
      const { data: attData, error: attErr } = await supabase
        .from("attendances")
        .select("id, employee_id, user_id, status, date, sign_in_time, sign_out_time")
        .eq("date", today)
        .is("sign_out_time", null);

      if (attErr) {
        console.warn("[AdminManagerTerminalDropdown] Attendance query notice:", attErr);
      }

      const activeAttendanceSet = new Set<string>();
      (attData || []).forEach((att) => {
        if (att.employee_id) activeAttendanceSet.add(String(att.employee_id));
        if (att.user_id) activeAttendanceSet.add(String(att.user_id));
      });

      // 3. Map into uniform ManagerEmployee items
      const mapped: ManagerEmployee[] = activeEmployees.map((emp) => {
        const empCode = emp.employee_code || String(emp.id);
        const nameLower = (emp.name || "").toLowerCase().trim();

        const isClockedIn =
          activeAttendanceSet.has(nameLower) ||
          activeAttendanceSet.has(String(emp.id)) ||
          activeAttendanceSet.has(empCode);

        const shiftRoleTitle = emp.department || emp.role || "Floor Lead";

        return {
          id: emp.id,
          employee_code: emp.employee_code,
          name: emp.name,
          role: emp.role || "Manager",
          department: emp.department || "Management",
          shiftRole: shiftRoleTitle,
          isActiveShift: isClockedIn,
        };
      });

      // Sort active shifts first, then by name
      mapped.sort((a, b) => (b.isActiveShift ? 1 : 0) - (a.isActiveShift ? 1 : 0));

      setManagers(mapped);
    } catch (err) {
      console.warn("[AdminManagerTerminalDropdown] Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchManagers();

    // Supabase Realtime subscriptions for live shift attendance changes
    const attendanceChannel = supabase
      .channel("admin-sidebar-manager-attendances")
      .on("postgres_changes", { event: "*", schema: "public", table: "attendances" }, () => {
        fetchManagers();
      })
      .subscribe();

    const employeeChannel = supabase
      .channel("admin-sidebar-manager-employees")
      .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, () => {
        fetchManagers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(attendanceChannel);
      supabase.removeChannel(employeeChannel);
    };
  }, [fetchManagers]);

  const handleManagerClick = (mgr: ManagerEmployee, e: React.MouseEvent) => {
    e.preventDefault();
    if (onSelect) onSelect();

    const targetId = mgr.employee_code || String(mgr.id);
    const launchUrl = `${MANAGER_BASE_URL}/?manager_id=${encodeURIComponent(targetId)}&admin_view=true`;

    window.open(launchUrl, "_blank", "noopener,noreferrer");
  };

  const activeShiftCount = managers.filter((m) => m.isActiveShift).length;

  return (
    <div
      className="adminManagerDropdown"
      role="menu"
      aria-label="Manager Dashboard Active Shifts"
    >
      <div className="managerDropdownHeader">
        <span>Manager Roster</span>
        <span className="managerOnlineCount">
          <span className="managerStatusDot activeShift" />
          {activeShiftCount} Active Shift{activeShiftCount === 1 ? "" : "s"}
        </span>
      </div>

      {isLoading ? (
        <div className="managerDropdownLoading">
          <Loader2 size={13} className="animate-spin" />
          <span>Syncing shift roster...</span>
        </div>
      ) : managers.length === 0 ? (
        <div className="managerDropdownEmpty">
          <p>No manager profiles registered yet.</p>
        </div>
      ) : (
        <div className="managerDropdownList">
          {managers.map((mgr) => (
            <div
              key={String(mgr.id)}
              className="managerRow"
              role="menuitem"
              onClick={(e) => handleManagerClick(mgr, e)}
              title={`Open Manager Dashboard for ${mgr.name} (${mgr.shiftRole})`}
            >
              <div className="managerLeft">
                <span
                  className={`managerStatusDot ${mgr.isActiveShift ? "activeShift" : "offline"}`}
                  title={mgr.isActiveShift ? "🟢 Active Shift" : "⚫ Offline"}
                />
                <div className="managerInfo">
                  <span className="managerName">{mgr.name}</span>
                  <span className="managerShiftRole">{mgr.shiftRole}</span>
                </div>
              </div>

              <div className="managerRight">
                <span className="managerRoleBadge">{mgr.role || "Manager"}</span>
                <ExternalLink size={12} className="managerArrowIcon" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default AdminManagerTerminalDropdown;

