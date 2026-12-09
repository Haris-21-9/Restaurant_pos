import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { ExternalLink, Loader2, Users } from "lucide-react";
import "./AdminPosTerminalDropdown.css";

interface CashierEmployee {
  id: string | number;
  employee_code?: string;
  name: string;
  role?: string;
  department?: string;
  stationName: string;
  isOnline: boolean;
  totalSales: number;
}

const POS_BASE_URL =
  (import.meta as any).env?.VITE_POS_URL || "http://localhost:3000";

export function AdminPosTerminalDropdown({
  onSelect,
}: {
  onSelect?: () => void;
}) {
  const [cashiers, setCashiers] = useState<CashierEmployee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCashiers = useCallback(async () => {
    try {
      // 1. Fetch live employees with cashier or POS role
      const { data: empData, error: empErr } = await supabase
        .from("employees")
        .select("id, employee_code, name, role, department, status")
        .or("role.ilike.%cashier%,role.ilike.%pos%,department.ilike.%pos%");

      if (empErr) {
        console.warn("[AdminPosTerminalDropdown] Employee query notice:", empErr);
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
        console.warn("[AdminPosTerminalDropdown] Attendance query notice:", attErr);
      }

      const activeAttendanceSet = new Set<string>();
      (attData || []).forEach((att) => {
        if (att.employee_id) activeAttendanceSet.add(String(att.employee_id));
        if (att.user_id) activeAttendanceSet.add(String(att.user_id));
      });

      // 3. Fetch active register sessions for live stations and sales totals (using exact schema: cash_sales_total, total_sales)
      const { data: sessionData, error: sessErr } = await supabase
        .from("pos_register_sessions")
        .select("id, cashier_id, cashier_name, terminal_name, station, status, total_sales, cash_sales_total")
        .eq("status", "OPEN");

      if (sessErr) {
        console.warn("[AdminPosTerminalDropdown] Session query notice:", sessErr);
      }

      const sessionMap = new Map<string, { terminalName: string; sales: number }>();
      (sessionData || []).forEach((sess) => {
        const idKey = String(sess.cashier_id || "").toLowerCase();
        const nameKey = String(sess.cashier_name || "").toLowerCase().trim();
        const info = {
          terminalName: sess.station || sess.terminal_name || "POS #01",
          sales: Number(sess.total_sales || sess.cash_sales_total || 0),
        };
        if (idKey) sessionMap.set(idKey, info);
        if (nameKey) sessionMap.set(nameKey, info);
      });

      // 4. Map into uniform CashierEmployee items
      const mapped: CashierEmployee[] = activeEmployees.map((emp, idx) => {
        const empCode = emp.employee_code || String(emp.id);
        const nameLower = (emp.name || "").toLowerCase().trim();

        const session = sessionMap.get(empCode.toLowerCase()) || sessionMap.get(nameLower);
        const isClockedIn =
          activeAttendanceSet.has(nameLower) ||
          activeAttendanceSet.has(String(emp.id)) ||
          activeAttendanceSet.has(empCode) ||
          Boolean(session);

        const station = session?.terminalName || `POS #${String(idx + 1).padStart(2, "0")}`;
        const sales = session?.sales || 0;

        return {
          id: emp.id,
          employee_code: emp.employee_code,
          name: emp.name,
          role: emp.role || "Cashier",
          department: emp.department || "Front POS",
          stationName: station,
          isOnline: isClockedIn,
          totalSales: sales,
        };
      });

      // Sort online first, then by name
      mapped.sort((a, b) => (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0));

      setCashiers(mapped);
    } catch (err) {
      console.warn("[AdminPosTerminalDropdown] Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCashiers();

    // Supabase Realtime subscriptions for live attendance & register session changes
    const attendanceChannel = supabase
      .channel("admin-sidebar-pos-attendances")
      .on("postgres_changes", { event: "*", schema: "public", table: "attendances" }, () => {
        fetchCashiers();
      })
      .subscribe();

    const sessionChannel = supabase
      .channel("admin-sidebar-pos-sessions")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pos_register_sessions" },
        () => {
          fetchCashiers();
        }
      )
      .subscribe();

    const employeeChannel = supabase
      .channel("admin-sidebar-pos-employees")
      .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, () => {
        fetchCashiers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(attendanceChannel);
      supabase.removeChannel(sessionChannel);
      supabase.removeChannel(employeeChannel);
    };
  }, [fetchCashiers]);

  const handleCashierClick = (cashier: CashierEmployee, e: React.MouseEvent) => {
    e.preventDefault();
    if (onSelect) onSelect();

    const targetId = cashier.employee_code || String(cashier.id);
    const launchUrl = `${POS_BASE_URL}/terminal?cashier_id=${encodeURIComponent(targetId)}&admin_view=true`;

    window.open(launchUrl, "_blank", "noopener,noreferrer");
  };

  const onlineCount = cashiers.filter((c) => c.isOnline).length;

  return (
    <div className="adminPosDropdown" role="menu" aria-label="POS Terminal Cashier Sessions">
      <div className="posDropdownHeader">
        <span>Active Terminals</span>
        <span className="posOnlineCount">
          <span className="posStatusDot online" />
          {onlineCount} Online
        </span>
      </div>

      {isLoading ? (
        <div className="posDropdownLoading">
          <Loader2 size={13} className="animate-spin" />
          <span>Syncing registers...</span>
        </div>
      ) : cashiers.length === 0 ? (
        <div className="posDropdownEmpty">
          <p>No cashier staff registered yet.</p>
        </div>
      ) : (
        <div className="posDropdownList">
          {cashiers.map((cashier) => (
            <div
              key={String(cashier.id)}
              className="posCashierRow"
              role="menuitem"
              onClick={(e) => handleCashierClick(cashier, e)}
              title={`Open POS Terminal for ${cashier.name} (${cashier.stationName})`}
            >
              <div className="posCashierLeft">
                <span
                  className={`posStatusDot ${cashier.isOnline ? "online" : "offline"}`}
                  title={cashier.isOnline ? "🟢 Online" : "⚫ Offline"}
                />
                <div className="posCashierInfo">
                  <span className="posCashierName">{cashier.name}</span>
                  <span className="posCashierStation">{cashier.stationName}</span>
                </div>
              </div>

              <div className="posCashierRight">
                <span className="posSalesBadge">
                  Rs. {Math.round(cashier.totalSales).toLocaleString("en-US")}
                </span>
                <ExternalLink size={12} className="posArrowIcon" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default AdminPosTerminalDropdown;

