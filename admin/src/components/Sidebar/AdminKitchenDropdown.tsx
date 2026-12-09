import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { ExternalLink, Loader2 } from "lucide-react";
import "./AdminKitchenDropdown.css";

export interface KitchenEmployee {
  id: string | number;
  employee_code?: string;
  name: string;
  role?: string;
  department?: string;
  stationName: string;
  isOnline: boolean;
  activeTickets: number;
}

const KITCHEN_BASE_URL =
  (import.meta as any).env?.VITE_KITCHEN_URL ||
  (import.meta as any).env?.VITE_KDS_URL ||
  "http://localhost:3001";

export function AdminKitchenDropdown({
  onSelect,
}: {
  onSelect?: () => void;
}) {
  const [kitchenStaff, setKitchenStaff] = useState<KitchenEmployee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchKitchenStaff = useCallback(async () => {
    try {
      // 1. Fetch live employees with kitchen, chef, or cook role
      const { data: empData, error: empErr } = await supabase
        .from("employees")
        .select("id, employee_code, name, role, department, status")
        .or("role.ilike.%kitchen%,role.ilike.%chef%,role.ilike.%cook%,department.ilike.%kitchen%");

      if (empErr) {
        console.warn("[AdminKitchenDropdown] Employee query notice:", empErr);
      }

      const activeEmployees = empData || [];

      // 2. Fetch live attendances for today
      const today = new Date().toISOString().split("T")[0];
      const { data: attData, error: attErr } = await supabase
        .from("attendances")
        .select("id, employee_id, user_id, status, date, sign_in_time, sign_out_time")
        .eq("date", today)
        .is("sign_out_time", null);

      if (attErr) {
        console.warn("[AdminKitchenDropdown] Attendance query notice:", attErr);
      }

      const activeAttendanceSet = new Set<string>();
      (attData || []).forEach((att) => {
        if (att.employee_id) activeAttendanceSet.add(String(att.employee_id));
        if (att.user_id) activeAttendanceSet.add(String(att.user_id));
      });

      // 3. Fetch active kitchen order tickets count
      let activeTicketCount = 0;
      try {
        const { count, error: countErr } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .in("status", ["QUEUED", "PREPARING", "PENDING", "IN_PROGRESS", "WAITING"]);

        if (!countErr && typeof count === "number") {
          activeTicketCount = count;
        }
      } catch (orderErr) {
        console.warn("[AdminKitchenDropdown] Orders query notice:", orderErr);
      }

      // 4. Fetch kitchen preferences for assigned stations if available
      const prefsMap = new Map<string, string>();
      try {
        const { data: prefData } = await supabase
          .from("kitchen_preferences")
          .select("kitchen_user_id, assigned_station");

        (prefData || []).forEach((pref) => {
          if (pref.kitchen_user_id) {
            prefsMap.set(String(pref.kitchen_user_id).toLowerCase(), pref.assigned_station);
          }
        });
      } catch (prefErr) {
        console.warn("[AdminKitchenDropdown] Preferences query notice:", prefErr);
      }

      // 5. Map into uniform KitchenEmployee items
      const mapped: KitchenEmployee[] = activeEmployees.map((emp, idx) => {
        const empCode = emp.employee_code || String(emp.id);
        const nameLower = (emp.name || "").toLowerCase().trim();

        const isClockedIn =
          activeAttendanceSet.has(nameLower) ||
          activeAttendanceSet.has(String(emp.id)) ||
          activeAttendanceSet.has(empCode);

        const assignedStation =
          prefsMap.get(empCode.toLowerCase()) ||
          prefsMap.get(String(emp.id).toLowerCase()) ||
          emp.role ||
          "Main Kitchen";

        return {
          id: emp.id,
          employee_code: emp.employee_code,
          name: emp.name,
          role: emp.role || "Kitchen Staff",
          department: emp.department || "Kitchen",
          stationName: assignedStation,
          isOnline: isClockedIn,
          activeTickets: activeTicketCount,
        };
      });

      // Sort online first, then by name
      mapped.sort((a, b) => (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0));

      setKitchenStaff(mapped);
    } catch (err) {
      console.warn("[AdminKitchenDropdown] Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKitchenStaff();

    // Realtime subscriptions for live changes
    const attendanceChannel = supabase
      .channel("admin-sidebar-kitchen-attendances")
      .on("postgres_changes", { event: "*", schema: "public", table: "attendances" }, () => {
        fetchKitchenStaff();
      })
      .subscribe();

    const employeeChannel = supabase
      .channel("admin-sidebar-kitchen-employees")
      .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, () => {
        fetchKitchenStaff();
      })
      .subscribe();

    const ordersChannel = supabase
      .channel("admin-sidebar-kitchen-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchKitchenStaff();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(attendanceChannel);
      supabase.removeChannel(employeeChannel);
      supabase.removeChannel(ordersChannel);
    };
  }, [fetchKitchenStaff]);

  const handleChefClick = (chef: KitchenEmployee, e: React.MouseEvent) => {
    e.preventDefault();
    if (onSelect) onSelect();

    const targetId = chef.employee_code || String(chef.id);
    const launchUrl = `${KITCHEN_BASE_URL}/?kitchen_user_id=${encodeURIComponent(
      targetId
    )}&admin_view=true`;

    window.open(launchUrl, "_blank", "noopener,noreferrer");
  };

  const onlineCount = kitchenStaff.filter((c) => c.isOnline).length;

  return (
    <div className="adminKitchenDropdown" role="menu" aria-label="Kitchen Staff Sessions">
      <div className="kitchenDropdownHeader">
        <span>Kitchen Staff</span>
        <span className="kitchenOnlineCount">
          <span className="kitchenStatusDot online" />
          {onlineCount} Online
        </span>
      </div>

      {isLoading ? (
        <div className="kitchenDropdownLoading">
          <Loader2 size={13} className="animate-spin" />
          <span>Syncing kitchen staff...</span>
        </div>
      ) : kitchenStaff.length === 0 ? (
        <div className="kitchenDropdownEmpty">
          <p>No kitchen staff registered yet.</p>
        </div>
      ) : (
        <div className="kitchenDropdownList">
          {kitchenStaff.map((chef) => (
            <div
              key={String(chef.id)}
              className="kitchenChefRow"
              role="menuitem"
              onClick={(e) => handleChefClick(chef, e)}
              title={`Open Kitchen Terminal for ${chef.name} (${chef.stationName})`}
            >
              <div className="kitchenChefLeft">
                <span
                  className={`kitchenStatusDot ${chef.isOnline ? "online" : "offline"}`}
                  title={chef.isOnline ? "🟢 Online" : "⚫ Offline"}
                />
                <div className="kitchenChefInfo">
                  <span className="kitchenChefName">{chef.name}</span>
                  <span className="kitchenChefStation">{chef.stationName}</span>
                </div>
              </div>

              <div className="kitchenChefRight">
                <span className="kitchenTicketsBadge">
                  {chef.isOnline
                    ? `${chef.activeTickets} ${chef.activeTickets === 1 ? "Ticket" : "Tickets"}`
                    : "Off Duty"}
                </span>
                <ExternalLink size={12} className="kitchenArrowIcon" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminKitchenDropdown;

