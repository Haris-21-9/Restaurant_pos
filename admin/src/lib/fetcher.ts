// SWR Reusable Fetcher Utility with Laravel Sanctum Bearer Token Support and Supabase Fallback
import { supabase } from "./supabase";
import { API_BASE, isBackendOnline, markBackendOffline, markBackendOnline } from "./circuitBreaker";
import { normalizeSettingsAssets } from "./brandAsset";

export { API_BASE };

/**
 * Reusable fetcher for SWR that automatically attaches
 * the Laravel Sanctum Bearer token from localStorage,
 * with live Supabase PostgreSQL fallback for offline resilience.
 */
export async function fetcher<T = any>(endpointOrUrl: string): Promise<T> {
  // During SSR in Node.js, do not block the server on external backend HTTP requests.
  if (typeof window === "undefined") {
    if (endpointOrUrl.includes("settings")) {
      return { app_name: "Restaurant", currency: "Rs." } as unknown as T;
    }
    return [] as unknown as T;
  }

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("auth_token") ||
        localStorage.getItem("token") ||
        localStorage.getItem("multani_token")
      : null;

  let cleanEndpoint = endpointOrUrl;
  if (!cleanEndpoint.startsWith("http://") && !cleanEndpoint.startsWith("https://")) {
    if (cleanEndpoint.startsWith("/api/")) {
      cleanEndpoint = cleanEndpoint.substring(4);
    } else if (cleanEndpoint === "/api") {
      cleanEndpoint = "";
    }
  }

  const url =
    endpointOrUrl.startsWith("http://") || endpointOrUrl.startsWith("https://")
      ? endpointOrUrl
      : `${API_BASE}${cleanEndpoint.startsWith("/") ? "" : "/"}${cleanEndpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const executeSupabaseFallback = async (): Promise<T | null> => {
    try {
      const ep = cleanEndpoint.startsWith("/") ? cleanEndpoint : `/${cleanEndpoint}`;
      if (ep === "/products" || ep.startsWith("/products")) {
        const { data, error } = await supabase
          .from("products")
          .select("*, category:categories(*), cuisine_style:cuisine_styles(*), inventory:inventories(*)")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/recipes" || ep.startsWith("/recipes")) {
        const { data, error } = await supabase
          .from("recipes")
          .select("*, product:products(*), raw_ingredient:inventories(*, product:products(*))")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/inventory" || ep.startsWith("/inventory")) {
        const { data, error } = await supabase
          .from("inventories")
          .select("*, product:products(*)")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/categories" || ep.startsWith("/categories")) {
        const { data, error } = await supabase.from("categories").select("*").order("name");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/promotions" || ep.startsWith("/promotions")) {
        const { data, error } = await supabase
          .from("promotions")
          .select("*, promotion_products(*, product:products(*))")
          .order("created_at", { ascending: false });
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/employees" || ep.startsWith("/employees")) {
        const { data, error } = await supabase.from("employees").select("*").order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/orders" || ep.startsWith("/orders")) {
        const { data, error } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("id", { ascending: false })
          .limit(500);
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep.startsWith("/shifts/monthly")) {
        const qs = ep.includes("?") ? ep.split("?")[1] : "";
        const params = new URLSearchParams(qs);
        const reqYear = params.get("year") ? Number(params.get("year")) : new Date().getFullYear();
        const reqMonthParam = params.get("month") || "all";
        const reqMonth = reqMonthParam !== "all" ? Number(reqMonthParam) : null;

        const [{ data: shiftsData }, { data: empsData }, { data: usersData }] = await Promise.all([
          supabase.from("shift_logs").select("*").order("clock_in", { ascending: false }).limit(500),
          supabase.from("employees").select("*"),
          supabase.from("users").select("id, name, email"),
        ]);

        const empList = (empsData || []).filter((e: any) => {
          const r = String(e.role || "").toLowerCase().trim();
          const n = String(e.name || "").toLowerCase().trim();
          return r !== "admin" && n !== "system admin";
        });
        const userById: Record<string, any> = {};
        (usersData || []).forEach((u: any) => {
          userById[String(u.id)] = u;
        });

        const findEmpForShift = (s: any) => {
          const u = userById[String(s.user_id)];
          if (u?.email) {
            const byEmail = empList.find(
              (e: any) => e.email && String(e.email).toLowerCase().trim() === String(u.email).toLowerCase().trim(),
            );
            if (byEmail) return byEmail;
          }
          if (u?.name) {
            const byName = empList.find(
              (e: any) => e.name && String(e.name).toLowerCase().trim() === String(u.name).toLowerCase().trim(),
            );
            if (byName) return byName;
          }
          return empList.find((e: any) => String(e.id) === String(s.user_id)) || null;
        };

        const buckets: Record<string, any> = {};
        if (reqMonth && reqYear) {
          const monthLabel = new Date(reqYear, reqMonth - 1, 1).toLocaleString("en-US", { month: "long" });
          empList.forEach((emp: any) => {
            const key = `${emp.id}_${reqYear}_${reqMonth}`;
            buckets[key] = {
              user_id: emp.id,
              employee_id: emp.id,
              user_name: emp.name || "Staff Member",
              user_email: emp.email || "",
              role: emp.role || "Staff",
              month: monthLabel,
              month_number: reqMonth,
              year: reqYear,
              total_minutes: 0,
              total_hours: 0,
              shifts_count: 0,
              has_open_shift: false,
              emp_status: emp.status || "",
            };
          });
        }

        (shiftsData || []).forEach((s: any) => {
          if (!s.clock_in) return;
          const dt = new Date(s.clock_in);
          if (Number.isNaN(dt.getTime())) return;
          const y = dt.getFullYear();
          const m = dt.getMonth() + 1;
          if (reqYear && y !== reqYear) return;
          if (reqMonth && m !== reqMonth) return;

          const emp = findEmpForShift(s);
          if (!emp) return;

          let mins = Number(s.duration_minutes || 0);
          if (mins <= 0 && s.clock_out) {
            mins = Math.max(1, Math.round((new Date(s.clock_out).getTime() - dt.getTime()) / 60000));
          } else if (mins <= 0 && !s.clock_out) {
            const todayStr = new Date().toISOString().slice(0, 10);
            mins = dt.toISOString().slice(0, 10) === todayStr
              ? Math.max(1, Math.round((Date.now() - dt.getTime()) / 60000))
              : 480;
          }

          const key = `${emp.id}_${y}_${m}`;
          const monthLabel = dt.toLocaleString("en-US", { month: "long" });
          if (!buckets[key]) {
            buckets[key] = {
              user_id: emp.id,
              employee_id: emp.id,
              user_name: emp.name || "Staff Member",
              user_email: emp.email || "",
              role: emp.role || "Staff",
              month: monthLabel,
              month_number: m,
              year: y,
              total_minutes: 0,
              total_hours: 0,
              shifts_count: 0,
              has_open_shift: false,
              emp_status: emp.status || "",
            };
          }

          buckets[key].total_minutes += mins;
          buckets[key].shifts_count += 1;
          if (!s.clock_out && dt.toDateString() === new Date().toDateString()) {
            buckets[key].has_open_shift = true;
          }
        });

        const aggregated = Object.values(buckets).map((b: any) => {
          const empStatus = String(b.emp_status || "").toLowerCase().trim();
          const isActive = b.has_open_shift || empStatus === "on duty" || empStatus === "active";
          const isBreak = empStatus === "on break" || empStatus === "break";
          const status = isBreak
            ? "On Break"
            : isActive
            ? "Active"
            : b.shifts_count > 0
            ? "Completed"
            : "No Shifts";
          return {
            user_id: b.user_id,
            employee_id: b.employee_id,
            user_name: b.user_name,
            user_email: b.user_email,
            role: b.role,
            month: b.month,
            month_number: b.month_number,
            year: b.year,
            total_minutes: b.total_minutes,
            total_hours: Number((b.total_minutes / 60).toFixed(1)),
            shifts_count: b.shifts_count,
            status,
            is_active_now: isActive,
          };
        });

        return aggregated as unknown as T;
      } else if (ep === "/shifts" || ep.startsWith("/shifts")) {
        const { data, error } = await supabase
          .from("shift_logs")
          .select("*")
          .order("id", { ascending: false })
          .limit(300);
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep.startsWith("/attendance/employee/")) {
        const pathWithoutQuery = ep.split("?")[0];
        const empId = pathWithoutQuery.replace("/attendance/employee/", "").trim();
        const qs = ep.includes("?") ? ep.split("?")[1] : "";
        const params = new URLSearchParams(qs);
        const now = new Date();
        const month = Number(params.get("month") || now.getMonth() + 1);
        const year = Number(params.get("year") || now.getFullYear());
        const padM = String(month).padStart(2, "0");
        const start = `${year}-${padM}-01`;
        const end = `${year}-${padM}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;

        const [{ data: empRow }, { data: shiftRows }, { data: attRows }] = await Promise.all([
          supabase.from("employees").select("id, employee_code, name, email, phone, role, department, shift_timing, status").eq("id", empId).maybeSingle(),
          supabase.from("employee_shifts").select("*").eq("employee_id", empId).gte("clock_in", `${start}T00:00:00`).lte("clock_in", `${end}T23:59:59`).order("clock_in", { ascending: false }),
          supabase.from("attendances").select("*").eq("employee_id", empId).gte("date", start).lte("date", end).order("date", { ascending: false }),
        ]);

        const merged: Record<string, any> = {};
        (attRows || []).forEach((att: any) => {
          const dStr = String(att.date || "").slice(0, 10);
          if (!dStr) return;
          const activeNow = Boolean(att.sign_in_time && !att.sign_out_time);
          const hrs = activeNow
            ? Number((Math.max(0, Date.now() - new Date(att.sign_in_time).getTime()) / 3600000).toFixed(2))
            : Number(att.total_worked_hours || 0);
          merged[dStr] = {
            id: `att-${att.id}`,
            date: dStr,
            day_name: new Date(`${dStr}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" }),
            scheduled_start_time: att.scheduled_start_time || "09:00:00",
            scheduled_end_time: att.scheduled_end_time || "17:00:00",
            sign_in_iso: att.sign_in_time || null,
            sign_out_iso: att.sign_out_time || null,
            status: att.status || "Present",
            total_worked_hours: hrs,
            leave_hours: Number(att.leave_hours || 0),
            notes: att.notes || null,
            is_active_now: activeNow,
          };
        });
        (shiftRows || []).forEach((s: any) => {
          const dStr = String(s.clock_in || "").slice(0, 10);
          if (!dStr || merged[dStr]) return;
          const activeNow = !s.clock_out;
          const hrs = activeNow
            ? Number((Math.max(0, Date.now() - new Date(s.clock_in).getTime()) / 3600000).toFixed(2))
            : Number(s.total_hours || 0);
          merged[dStr] = {
            id: `shift-${s.id}`,
            date: dStr,
            day_name: new Date(`${dStr}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" }),
            scheduled_start_time: "09:00:00",
            scheduled_end_time: "17:00:00",
            sign_in_iso: s.clock_in || null,
            sign_out_iso: s.clock_out || null,
            status: activeNow ? "Active" : s.status === "half_day" ? "Half Day" : s.status === "late" ? "Late" : "Present",
            total_worked_hours: hrs,
            leave_hours: 0,
            notes: "Operational POS / Floor Shift",
            is_active_now: activeNow,
          };
        });

        const records = Object.values(merged).sort((a: any, b: any) => b.date.localeCompare(a.date));
        let present = 0, late = 0, half = 0, leave = 0, absent = 0, worked = 0, leaveHrs = 0;
        records.forEach((r: any) => {
          worked += Number(r.total_worked_hours || 0);
          leaveHrs += Number(r.leave_hours || 0);
          if (r.status === "Late") late++;
          else if (r.status === "Half Day") half++;
          else if (r.status === "Full Day Leave") leave++;
          else if (r.status === "Absent") absent++;
          else present++;
        });
        const evalTotal = present + late;
        return {
          success: true,
          employee: empRow || { id: empId },
          period: { month, month_name: new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long" }), year },
          summary: {
            total_recorded_days: records.length,
            present_days: present,
            late_days: late,
            half_day_leaves: half,
            full_day_leaves: leave,
            absent_days: absent,
            total_worked_hours: Number(worked.toFixed(2)),
            total_leave_hours: Number(leaveHrs.toFixed(2)),
            punctuality_rate: evalTotal > 0 ? Number(((present / evalTotal) * 100).toFixed(1)) : 100,
            attendance_rate: records.length > 0 ? Number((((present + late + half * 0.5) / records.length) * 100).toFixed(1)) : 0,
          },
          records,
        } as unknown as T;
      } else if (ep === "/settings" || ep === "/api/settings" || ep.endsWith("/settings")) {
        const { data, error } = await supabase.from("settings").select("*");
        if (!error && Array.isArray(data) && data.length > 0) {
          const mapped = data.reduce((acc: any, row: any) => {
            if (row.key) acc[row.key] = row.value;
            return acc;
          }, {});
          return normalizeSettingsAssets(mapped) as unknown as T;
        }
        return {
          app_name: "Restaurant",
          restaurant_name: "Restaurant",
          currency: "Rs.",
        } as unknown as T;
      } else if (ep.includes("/notifications")) {
        const { data, error } = await supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20);
        if (!error && Array.isArray(data)) {
          const alerts = data.map((n: any) => ({
            id: String(n.id),
            title: n.title || "Operations Alert",
            message: n.message || "",
            product_name: n.station || n.origin_terminal || "Terminal",
            urgency: n.is_urgent ? "critical" : "warning",
            created_at: n.created_at || new Date().toISOString(),
          }));
          return {
            unread_count: alerts.length,
            alerts,
          } as unknown as T;
        }
        return { unread_count: 0, alerts: [] } as unknown as T;
      }
    } catch {
      // Fallback below
    }
    return null;
  };

  // Fast path: if backend is offline, bypass network call completely to eliminate ERR_CONNECTION_REFUSED
  const online = await isBackendOnline();
  if (!online) {
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;
    return (cleanEndpoint.includes("settings") ? {} : []) as unknown as T;
  }

  let response: Response;
  try {
    response = await fetch(url, { headers });
    markBackendOnline();
  } catch {
    markBackendOffline();
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;
    return (cleanEndpoint.includes("settings") ? {} : []) as unknown as T;
  }

  if (!response.ok) {
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;

    let errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errJson = await response.json();
      if (errJson.message) errorMsg = errJson.message;
      else if (errJson.errors) {
        errorMsg = Object.values(errJson.errors).flat().join(", ");
      }
    } catch {
      // ignore json parse error
    }
    const error = new Error(errorMsg);
    (error as any).status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();
  if (cleanEndpoint === "/settings" || cleanEndpoint.endsWith("/settings")) {
    return normalizeSettingsAssets(data) as T;
  }
  return data;
}

export default fetcher;
