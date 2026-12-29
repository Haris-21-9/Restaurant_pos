import { useState, useMemo, useEffect, useRef } from "react";
import useSWR from "swr";
import { api, type ApiEmployee, type ApiOrder } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import {
  motion,
  AnimatePresence,
  tableContainerVariants,
  tableRowVariants,
} from "@/components/animations";
import {
  Users,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  EyeOff,
  KeyRound,
  Copy,
  Sparkles,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Briefcase,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Calendar,
  X,
  Check,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Shield,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import { resolveBrandAssetUrl } from "@/lib/brandAsset";
import { applyFavicon } from "@/lib/metor/theme";
import { EmployeeAttendanceSection } from "./EmployeeAttendanceSection";
import "./EmployeeManagementPage.css";

interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  status: "On Duty" | "Off Duty" | "On Leave" | "Active" | "Inactive";
  designatedPosition: string;
  months: number;
  days: number;
  hasSchedule: boolean;
  leastPriceAssigned: number;
  totalInvoices: number;
  shiftHours?: number;
  shiftMinutes?: number;
  shiftDurationFormatted?: string;
  productsSold: number;
  totalRevenue?: number;
  invoices?: ApiOrder[];
  shifts?: any[];
  avatar?: string;
  joinDate?: string;
  department?: string;
  shiftTiming?: string;
  password?: string;
  isSalesRole?: boolean;
}

export type { Employee };

function formatShiftDuration(totalMinutes?: number, totalHours?: number): string {
  let mins = 0;
  if (typeof totalMinutes === "number" && !isNaN(totalMinutes) && totalMinutes > 0) {
    mins = Math.round(totalMinutes);
  } else if (typeof totalHours === "number" && !isNaN(totalHours) && totalHours > 0) {
    mins = Math.round(totalHours * 60);
  }

  if (mins <= 0) return "—";

  const h = Math.floor(mins / 60);
  const m = mins % 60;

  if (h > 0 && m > 0) {
    return `${h} hrs ${m} mins`;
  }
  if (h > 0) {
    return `${h} ${h === 1 ? "hr" : "hrs"}`;
  }
  return `${m} ${m === 1 ? "min" : "mins"}`;
}

const initialEmployees: Employee[] = [];

export function EmployeeManagementPage() {
  const {
    data: rawEmployees,
    mutate: mutateEmployees,
    isLoading,
  } = useSWR<ApiEmployee[]>("/employees", {
    refreshInterval: 30000,
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });
  const { data: rawOrders, mutate: mutateOrders } = useSWR<ApiOrder[]>("/orders", {
    refreshInterval: 60000,
    revalidateOnFocus: false,
    dedupingInterval: 10000,
  });
  const { data: rawShifts, mutate: mutateShifts } = useSWR<any[]>("/shifts", {
    refreshInterval: 30000,
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });

  // Real-time Supabase Orders State (syncs live delivery completions from Delivery Terminal)
  const [supabaseOrders, setSupabaseOrders] = useState<any[]>([]);

  // Real-time Supabase Attendances & POS Sessions State (syncs live staff login, sign-in, and sign-out in real-time)
  const [supabaseAttendances, setSupabaseAttendances] = useState<any[]>([]);
  const [supabaseSessions, setSupabaseSessions] = useState<any[]>([]);

  // Stable mutator refs to prevent unnecessary effect teardown & WebSocket reconnect loops
  const mutateEmployeesRef = useRef(mutateEmployees);
  mutateEmployeesRef.current = mutateEmployees;
  const mutateShiftsRef = useRef(mutateShifts);
  mutateShiftsRef.current = mutateShifts;
  const mutateOrdersRef = useRef(mutateOrders);
  mutateOrdersRef.current = mutateOrders;

  useEffect(() => {
    let isMounted = true;
    const today = new Date().toISOString().split("T")[0];

    const fetchSupabaseOrders = async () => {
      try {
        const { data, error } = await supabase
          .from("orders")
          .select("*, order_items(quantity)")
          .order("id", { ascending: false })
          .limit(500);
        if (!error && data && isMounted) {
          setSupabaseOrders(data);
        }
      } catch (err) {
        console.warn("Supabase orders sync notice:", err);
      }
    };

    const fetchLiveDutyState = async () => {
      try {
        const [attRes, sessRes] = await Promise.all([
          supabase
            .from("attendances")
            .select("id, employee_id, user_id, status, date, sign_in_time, sign_out_time")
            .eq("date", today)
            .is("sign_out_time", null),
          supabase
            .from("pos_register_sessions")
            .select("id, cashier_id, cashier_name, terminal_name, status")
            .eq("status", "OPEN"),
        ]);

        if (isMounted) {
          if (!attRes.error && attRes.data) setSupabaseAttendances(attRes.data);
          if (!sessRes.error && sessRes.data) setSupabaseSessions(sessRes.data);
        }
      } catch (err) {
        console.warn("[EmployeeManagement] Duty sync notice:", err);
      }
    };

    // Parallel initial fetch
    fetchSupabaseOrders();
    fetchLiveDutyState();

    const handleOrdersSync = () => {
      fetchSupabaseOrders();
      if (mutateOrdersRef.current) mutateOrdersRef.current();
    };

    const handleDutyChange = () => {
      fetchLiveDutyState();
      if (mutateEmployeesRef.current) mutateEmployeesRef.current();
      if (mutateShiftsRef.current) mutateShiftsRef.current();
    };

    window.addEventListener("multani_orders_updated", handleOrdersSync);
    window.addEventListener("multani_settlement_updated", handleOrdersSync);
    window.addEventListener("multani_shift_updated", handleDutyChange);
    window.addEventListener("multani_attendance_updated", handleDutyChange);

    // Single unified realtime channel to prevent multiple simultaneous socket handshakes and abrupt aborts
    const unifiedChannel = supabase
      .channel("emp-mgmt-unified-stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        handleOrdersSync();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "attendances" }, () => {
        handleDutyChange();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "pos_register_sessions" }, () => {
        handleDutyChange();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, () => {
        handleDutyChange();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.debug("[Realtime] Stream status notice:", status);
        }
      });

    return () => {
      isMounted = false;
      window.removeEventListener("multani_orders_updated", handleOrdersSync);
      window.removeEventListener("multani_settlement_updated", handleOrdersSync);
      window.removeEventListener("multani_shift_updated", handleDutyChange);
      window.removeEventListener("multani_attendance_updated", handleDutyChange);

      try {
        supabase.removeChannel(unifiedChannel);
      } catch (e) {
        // Safe unmount
      }
    };
  }, []);

  // Merge backend /orders and Supabase orders into a unified real-time orders pool
  const allOrders = useMemo(() => {
    const list: any[] = [];
    const seenMap = new Map<string, any>();

    // 1. Supabase orders first (has real-time Delivery Terminal telemetry and authoritative state)
    (supabaseOrders || []).forEach((ord: any) => {
      const statusUpper = (ord.status || "").toUpperCase();
      if (statusUpper !== "CANCELLED" && statusUpper !== "VOID" && statusUpper !== "DELETED") {
        const key = String(ord.order_number || ord.id);
        seenMap.set(key, { ...ord });
        list.push(ord);
      }
    });

    // 2. Only if Supabase has not loaded any orders yet, fallback to backend orders
    if ((!supabaseOrders || supabaseOrders.length === 0) && rawOrders) {
      const backendOrders = Array.isArray(rawOrders)
        ? rawOrders
        : (rawOrders as any)?.data && Array.isArray((rawOrders as any).data)
        ? (rawOrders as any).data
        : [];

      backendOrders.forEach((bOrd: any) => {
        const statusUpper = (bOrd.status || "").toUpperCase();
        if (statusUpper !== "CANCELLED" && statusUpper !== "VOID" && statusUpper !== "DELETED") {
          const key = String(bOrd.order_number || bOrd.id);
          if (!seenMap.has(key)) {
            seenMap.set(key, { ...bOrd });
            list.push(bOrd);
          }
        }
      });
    }

    return list;
  }, [rawOrders, supabaseOrders]);

  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncShifts = async () => {
    setIsSyncing(true);
    try {
      await Promise.all([mutateEmployees(), mutateShifts()]);
      toast.success("Shift hours & days synchronized with database!");
    } catch {
      toast.error("Failed to sync shifts");
    } finally {
      setIsSyncing(false);
    }
  };

  const employees: Employee[] = useMemo(() => {
    if (!rawEmployees) return [];

    const activeAttendanceSet = new Set<string>();
    (supabaseAttendances || []).forEach((att) => {
      if (att.employee_id) activeAttendanceSet.add(String(att.employee_id));
      if (att.user_id) activeAttendanceSet.add(String(att.user_id));
    });

    const activeSessionSet = new Set<string>();
    (supabaseSessions || []).forEach((sess) => {
      if (sess.cashier_id) activeSessionSet.add(String(sess.cashier_id).toLowerCase().trim());
      if (sess.cashier_name) activeSessionSet.add(String(sess.cashier_name).toLowerCase().trim());
    });

    return rawEmployees.map((e) => {
      const empNameLower = (e.name || "").toLowerCase().trim();
      const empCodeLower = (e.employee_code || `EMP-${e.id}`).toLowerCase().trim();
      const posRoleLower = (e.role || "").toLowerCase().trim();
      const posDeptLower = (e.department || "").toLowerCase().trim();

      // Only Cashiers and Delivery Riders punch POS invoices or deliver customer orders.
      // Store Managers, Kitchen Supervisors, and general staff do NOT handle sales/invoices.
      const isCashier = posRoleLower.includes("cashier") || posRoleLower.includes("billing");
      const isRider =
        posRoleLower.includes("rider") ||
        posRoleLower.includes("delivery") ||
        posRoleLower.includes("driver") ||
        posDeptLower.includes("delivery");
      const isSalesRole = isCashier || isRider;

      // Attribute orders where this cashier punched or this rider was assigned/delivered
      const empOrders = !isSalesRole
        ? []
        : (allOrders || []).filter((ord: any) => {
            const statusUpper = (ord.status || "").toUpperCase();
            if (statusUpper === "CANCELLED" || statusUpper === "VOID" || statusUpper === "DELETED") {
              return false;
            }

            const notes = ord.notes || "";
            const notesLower = notes.toLowerCase();
            const ordCashierName = (ord.cashier_name || "").toLowerCase().trim();
            const ordCashierId = String(ord.cashier_id || "");
            const ordRiderName = (ord.rider_name || "").toLowerCase().trim();
            const ordRiderId = String(ord.rider_id || "");
            const empIdStr = String(e.id);

            if (isCashier) {
              if (ordCashierId && (ordCashierId === empIdStr || ordCashierId === String(e.id))) return true;
              if (ordCashierName && ordCashierName === empNameLower) return true;
              if (notesLower.includes(`cashier: ${empNameLower}`)) return true;
              if (notesLower.includes(`[cashier: ${empNameLower}]`)) return true;
              if (notesLower.includes(`settled by ${empNameLower}`)) return true;
              if (empCodeLower && notesLower.includes(empCodeLower)) return true;
              if (empNameLower && notesLower.includes("cashier") && notesLower.includes(empNameLower)) return true;
            }

            if (isRider) {
              if (ordRiderId && (ordRiderId === empIdStr || ordRiderId === `rider-${empIdStr}`)) return true;
              if (ordRiderName && ordRiderName === empNameLower) return true;
              if (notesLower.includes(`rider: ${empNameLower}`)) return true;
              if (notesLower.includes(`assigned to rider: ${empNameLower}`)) return true;
              if (notesLower.includes(`rider: ${empNameLower} (${empIdStr})`)) return true;
              if (notesLower.includes(`(${empIdStr})`) && (notesLower.includes("rider") || notesLower.includes("delivery"))) return true;
              if (notesLower.includes(`(rider-${empIdStr})`)) return true;
              if (empNameLower && notesLower.includes("rider") && notesLower.includes(empNameLower)) return true;
            }

            return false;
          });

      // Attribute shift logs by employee_id, user_id, email, or name
      const empShifts = (rawShifts || []).filter((s: any) => {
        const sUserId = String(s.user_id || "");
        const sEmpId = String(s.employee_id || "");
        const sEmail = (s.cashier_email || s.user?.email || s.employee?.email || "").toLowerCase().trim();
        const sName = (s.cashier_name || s.user?.name || s.employee?.name || "").toLowerCase().trim();
        const currentEmpId = String(e.id);
        const currentEmail = (e.email || "").toLowerCase().trim();

        return (
          sEmpId === currentEmpId ||
          sUserId === currentEmpId ||
          (currentEmail && sEmail === currentEmail) ||
          (empNameLower && sName === empNameLower)
        );
      });

      // Determine if employee has shift records or assigned timing
      const rawTiming = (e.shift_timing || "").trim();
      const hasAssignedSchedule = Boolean(
        rawTiming &&
        rawTiming !== "No Schedule" &&
        rawTiming !== "None" &&
        rawTiming.toLowerCase() !== "unscheduled"
      );

      // Has the employee recorded or worked any shifts?
      const hasShiftRecords = empShifts.length > 0 || Boolean(e.shifts_count && e.shifts_count > 0);
      const hasSchedule = hasAssignedSchedule || hasShiftRecords;

      // Automatic On Duty / Off Duty determination strictly based on live sign-in TODAY, active shift, attendance & register
      const todayDateStr = new Date().toISOString().slice(0, 10);
      const isAttClockedIn =
        activeAttendanceSet.has(String(e.id)) ||
        activeAttendanceSet.has(empCodeLower) ||
        activeAttendanceSet.has(empNameLower);
      const isSessionOpen =
        activeSessionSet.has(String(e.id)) ||
        activeSessionSet.has(empCodeLower) ||
        activeSessionSet.has(empNameLower);

      const hasActiveShift = empShifts.some((s: any) => {
        if (!s.clock_in || s.clock_out) return false;
        try {
          return new Date(s.clock_in).toISOString().slice(0, 10) === todayDateStr;
        } catch {
          return false;
        }
      });

      let resolvedStatus: "On Duty" | "Off Duty" | "On Leave" = "Off Duty";
      if (e.status === "On Leave" || e.status === "Leave") {
        resolvedStatus = "On Leave";
      } else if (e.status === "Off Duty" && !isSessionOpen) {
        resolvedStatus = "Off Duty";
      } else if ((hasActiveShift && e.status === "On Duty") || isAttClockedIn || isSessionOpen || e.status === "On Duty") {
        resolvedStatus = "On Duty";
      } else {
        resolvedStatus = "Off Duty";
      }

      const isLiveOnDuty = resolvedStatus === "On Duty";

      // Exact shift minutes and hours accumulated from all shifts worked via POS Terminal API or backend precomputed
      let computedShiftMinutes = 0;
      if (empShifts.length > 0) {
        computedShiftMinutes = empShifts.reduce((sum: number, s: any) => {
          let mins = Number(s.duration_minutes);
          if (isNaN(mins) || mins <= 0) {
            if (s.total_hours) {
              mins = Math.round(Number(s.total_hours) * 60);
            } else if (s.clock_in && !s.clock_out) {
              // Unclosed shift: ONLY accumulate live minutes if employee is actively On Duty today
              const isToday = s.clock_in.startsWith(todayDateStr);
              if (isToday && isLiveOnDuty) {
                const elapsed = Math.round((Date.now() - new Date(s.clock_in).getTime()) / 60000);
                mins = Math.min(480, Math.max(1, elapsed)); // Cap at 8 hours max
              } else {
                mins = 0; // Stale or off-duty unclosed shift does not accumulate runaway hours
              }
            }
          }
          return sum + (isNaN(mins) ? 0 : mins);
        }, 0);
      } else if (e.shift_minutes !== undefined && e.shift_minutes > 0) {
        computedShiftMinutes = Number(e.shift_minutes);
      } else if (e.shift_hours !== undefined && e.shift_hours > 0) {
        computedShiftMinutes = Math.round(Number(e.shift_hours) * 60);
      }

      let computedShiftHours = computedShiftMinutes > 0 ? Number((computedShiftMinutes / 60).toFixed(2)) : 0;
      let durationFormatted = formatShiftDuration(computedShiftMinutes, computedShiftHours);
      if (computedShiftMinutes <= 0) {
        durationFormatted = "—";
        computedShiftHours = 0;
        computedShiftMinutes = 0;
      }

      // Distinct calendar days on which cashier worked shifts from POS terminal
      const distinctShiftDays = new Set(
        empShifts
          .map((s: any) => {
            if (!s.clock_in) return null;
            try {
              return new Date(s.clock_in).toISOString().slice(0, 10);
            } catch {
              return null;
            }
          })
          .filter(Boolean)
      ).size;

      // Calculate days tenure or worked days strictly from actual login and logout shifts
      let computedDays = 0;
      if (empShifts.length > 0) {
        computedDays = distinctShiftDays;
      } else if (e.days !== undefined && Number(e.days) > 0) {
        computedDays = Number(e.days);
      } else {
        computedDays = 0;
      }

      const computedInvoices = isSalesRole ? empOrders.length : 0;

      // Filter orders where delivery is COMPLETE (or POS order settled/paid for cashier)
      // Pending, in-transit, or cancelled orders do NOT count towards products sold.
      const completedOrders = !isSalesRole
        ? []
        : empOrders.filter((ord: any) => {
            const statusUpper = (ord.status || "").toUpperCase();
            const deliveryStatusUpper = (ord.delivery_status || "").toUpperCase();
            const notesUpper = (ord.notes || "").toUpperCase();

            // Cancelled or Voided orders never count as completed sales
            if (statusUpper === "CANCELLED" || statusUpper === "VOID" || deliveryStatusUpper === "CANCELLED") {
              return false;
            }

            if (isRider) {
              // Rider products sold strictly counted when delivery is complete / delivered
              return (
                ["DELIVERED", "COMPLETED", "PAID"].includes(statusUpper) ||
                ["DELIVERED", "COMPLETED"].includes(deliveryStatusUpper) ||
                notesUpper.includes("DELIVERED AT") ||
                notesUpper.includes("PAYMENT RECEIVED & DELIVERED") ||
                notesUpper.includes("HANDOVER CONFIRMED")
              );
            }

            if (isCashier) {
              // Cashier products sold counted on paid / completed / delivered POS transactions
              return ["COMPLETED", "PAID", "DELIVERED", "SETTLED"].includes(statusUpper);
            }

            return false;
          });

      // Compute products sold accurately from completed orders only
      const computedProductsSold = !isSalesRole
        ? 0
        : completedOrders.reduce((sum: number, ord: any) => {
            let itemsCount = 0;

            // 1. Direct order_items relation
            if (Array.isArray(ord.order_items) && ord.order_items.length > 0) {
              itemsCount = ord.order_items.reduce(
                (itemSum: number, item: any) => itemSum + Number(item.quantity || 1),
                0,
              );
            }

            // 2. Direct items array or JSON string on order
            if (itemsCount === 0 && ord.items) {
              const rawItems = ord.items;
              if (Array.isArray(rawItems)) {
                itemsCount = rawItems.reduce(
                  (itemSum: number, item: any) => itemSum + Number(item.quantity || 1),
                  0,
                );
              } else if (typeof rawItems === "string") {
                try {
                  const parsed = JSON.parse(rawItems);
                  if (Array.isArray(parsed)) {
                    itemsCount = parsed.reduce(
                      (itemSum: number, item: any) => itemSum + Number(item.quantity || 1),
                      0,
                    );
                  }
                } catch {}
              }
            }

            // 3. Fallback: derive realistic sold items from grand_total / subtotal (avg Rs 1,000 / portion)
            if (itemsCount === 0 && (ord.grand_total || ord.subtotal)) {
              const totalAmount = Number(ord.grand_total || ord.subtotal || 0);
              itemsCount = Math.max(1, Math.round(totalAmount / 1000));
            }

            return sum + itemsCount;
          }, 0);

      const computedRevenue = !isSalesRole
        ? 0
        : completedOrders.reduce(
            (sum: number, ord: any) => sum + (Number(ord.grand_total || ord.subtotal) || 0),
            0,
          );

      const computedMonths = computedDays > 0 ? Math.max(1, Math.floor(computedDays / 30)) : 0;

      // Dynamic assigned price: check API response fields, then cached local storage map, fallback to 45000
      let resolvedPrice = 45000;
      if (e.least_price_assigned !== undefined && e.least_price_assigned !== null) {
        resolvedPrice = Number(e.least_price_assigned);
      } else if ((e as any).leastPriceAssigned !== undefined && (e as any).leastPriceAssigned !== null) {
        resolvedPrice = Number((e as any).leastPriceAssigned);
      } else if (e.salary !== undefined && e.salary !== null && Number(e.salary) > 0) {
        resolvedPrice = Number(e.salary);
      } else if (typeof window !== "undefined") {
        try {
          const map = JSON.parse(localStorage.getItem("multani_employee_least_prices") || "{}");
          const cached = map[String(e.id)] ?? map[Number(e.id)];
          if (cached !== undefined && cached !== null) {
            resolvedPrice = Number(cached);
          }
        } catch {}
      }



      return {
        id: String(e.id),
        employeeCode: e.employee_code || `EMP-${e.id}`,
        name: e.name,
        email: e.email || "",
        phone: e.phone || "",
        status: resolvedStatus,
        designatedPosition: e.role || "Staff Member",
        months: computedMonths,
        days: computedDays,
        hasSchedule,
        leastPriceAssigned: resolvedPrice,
        totalInvoices: computedInvoices,
        shiftHours: computedShiftHours,
        shiftMinutes: computedShiftMinutes,
        shiftDurationFormatted: durationFormatted,
        productsSold: computedProductsSold,
        totalRevenue: computedRevenue,
        invoices: empOrders,
        shifts: empShifts,
        department: e.department || "Operations",
        shiftTiming: rawTiming || "No Schedule",
        joinDate: e.created_at ? new Date(e.created_at).toLocaleDateString() : "Today",
        password: e.password || "",
        isSalesRole,
      };
    });
  }, [rawEmployees, allOrders, rawShifts, supabaseAttendances, supabaseSessions]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  // Modal States
  const [viewEmployee, setViewEmployee] = useState<Employee | null>(null);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Password Visibility & Generation States
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showViewPassword, setShowViewPassword] = useState(false);
  const [brandFaviconUrl, setBrandFaviconUrl] = useState<string>(() =>
    resolveBrandAssetUrl("/api/branding/favicon", "/favicon.ico") || "/favicon.ico",
  );

  useEffect(() => {
    const syncBrand = () => {
      try {
        const savedLogo = localStorage.getItem("website-brand-logo");
        const resolved =
          resolveBrandAssetUrl(savedLogo || "/api/branding/favicon", "/favicon.ico") || "/favicon.ico";
        setBrandFaviconUrl(resolved);
      } catch {
        // ignore
      }
    };
    syncBrand();
    window.addEventListener("website-branding-change", syncBrand);
    return () => window.removeEventListener("website-branding-change", syncBrand);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    applyFavicon(brandFaviconUrl);
    if (viewEmployee) {
      document.title = `${viewEmployee.name} (${viewEmployee.employeeCode}) — Admin dashboard`;
    } else {
      document.title = "Employee Management — Admin dashboard";
    }
  }, [viewEmployee, brandFaviconUrl]);

  // Helpers to generate quick 4-digit POS PIN or 6-digit alphanumeric password
  const generatePin = () => {
    return Math.floor(1000 + Math.random() * 9000).toString();
  };

  const generateStrongPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  // New Employee Form State
  const [newEmployee, setNewEmployee] = useState<Partial<Employee>>({
    name: "",
    email: "",
    phone: "",
    status: "Active",
    designatedPosition: "Cashier / POS Billing",
    months: 0,
    days: 0,
    hasSchedule: false,
    leastPriceAssigned: 45000,
    totalInvoices: 0,
    productsSold: 0,
    department: "Front Desk",
    shiftTiming: "No Schedule",
    password: "",
  });

  // Unique positions for filtering
  const positions = useMemo(() => {
    const list = Array.from(new Set(employees.map((e) => e.designatedPosition)));
    return ["All", ...list];
  }, [employees]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchSearch =
        searchQuery.trim() === "" ||
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.designatedPosition.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.employeeCode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchPosition =
        selectedPosition === "All" || emp.designatedPosition === selectedPosition;

      const matchStatus = selectedStatus === "All" || emp.status === selectedStatus;

      return matchSearch && matchPosition && matchStatus;
    });
  }, [employees, searchQuery, selectedPosition, selectedStatus]);

  // Statistics
  const totalEmployeesCount = employees.length;
  const onDutyCount = employees.filter((e) => e.status === "On Duty").length;
  const activeCount = employees.filter(
    (e) => e.status === "Active" || e.status === "On Duty",
  ).length;
  const totalInvoicesSum = employees
    .filter((e) => e.isSalesRole)
    .reduce((acc, curr) => acc + curr.totalInvoices, 0);
  const totalProductsSoldSum = employees
    .filter((e) => e.isSalesRole)
    .reduce((acc, curr) => acc + curr.productsSold, 0);

  // Format currency in PKR
  const formatPKR = (amount: number) => {
    return `PKR ${amount.toLocaleString()}`;
  };

  // Add Employee Handler with Optimistic Database Save (Instant Modal Close & Cache Update)
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmployee.name || !newEmployee.phone) {
      toast.error("Please fill in Name and Phone");
      return;
    }

    const assignedPrice = Number(newEmployee.leastPriceAssigned || 45000);

    const payload: any = {
      name: newEmployee.name,
      email: newEmployee.email || undefined,
      phone: newEmployee.phone,
      role: newEmployee.designatedPosition || "Cashier / POS Billing",
      department: newEmployee.department || "Operations",
      shift_timing: newEmployee.shiftTiming || "Standard Shift",
      status: (newEmployee.status as any) || "Active",
      least_price_assigned: assignedPrice,
      leastPriceAssigned: assignedPrice,
      salary: assignedPrice,
    };
    if (newEmployee.password && newEmployee.password.trim()) {
      payload.password = newEmployee.password.trim();
    }

    const tempId = Date.now();

    try {
      const map = JSON.parse(localStorage.getItem("multani_employee_least_prices") || "{}");
      map[String(tempId)] = assignedPrice;
      localStorage.setItem("multani_employee_least_prices", JSON.stringify(map));
    } catch {}

    const optimisticEmployee: ApiEmployee = {
      id: tempId,
      name: newEmployee.name,
      email: newEmployee.email || "",
      phone: newEmployee.phone,
      role: newEmployee.designatedPosition || "Cashier / POS Billing",
      department: newEmployee.department || "Operations",
      shift_timing: newEmployee.shiftTiming || "Standard Shift",
      status: (newEmployee.status as any) || "Active",
      employee_code: `EMP-${Math.floor(100 + Math.random() * 900)}`,
      password: newEmployee.password || "",
      least_price_assigned: assignedPrice,
      leastPriceAssigned: assignedPrice,
      salary: assignedPrice,
      created_at: new Date().toISOString(),
    };

    // 1. Immediately close modal and reset form (zero UI blocking)
    setIsAddOpen(false);
    setNewEmployee({
      name: "",
      email: "",
      phone: "",
      status: "Active",
      designatedPosition: "Cashier / POS Billing",
      months: 0,
      days: 0,
      hasSchedule: false,
      leastPriceAssigned: 45000,
      totalInvoices: 0,
      productsSold: 0,
      department: "Front Desk",
      shiftTiming: "No Schedule",
      password: "",
    });

    toast.success(
      `Employee "${newEmployee.name}" added instantly! ${
        payload.password ? `POS Access PIN: ${payload.password}` : ""
      }`,
    );

    // 2. Optimistic mutate update
    mutateEmployees(
      async (current) => {
        const created = await api.createEmployee(payload);

        if (created?.id) {
          try {
            const map = JSON.parse(localStorage.getItem("multani_employee_least_prices") || "{}");
            map[String(created.id)] = assignedPrice;
            localStorage.setItem("multani_employee_least_prices", JSON.stringify(map));
          } catch {}
        }

        // If newly created employee is a Delivery Rider, automatically sync to Supabase rider_profiles
        const isRider =
          (payload.role || "").toLowerCase().includes("rider") ||
          (payload.role || "").toLowerCase().includes("delivery") ||
          (payload.department || "").toLowerCase().includes("delivery");

        if (isRider && created) {
          try {
            await supabase
              .from("rider_profiles")
              .upsert(
                {
                  rider_id: `rider-${created.id}`,
                  name: created.name,
                  phone: created.phone || payload.phone || "",
                  is_online: created.status === "Active" || created.status === "On Duty",
                  duty_status:
                    created.status === "Active" || created.status === "On Duty"
                      ? "IDLE_WAITING"
                      : "OFFLINE",
                  active_orders_count: 0,
                  vehicle_type: "Motorbike",
                  station_name: "Main Dispatch Hub",
                  payout_rate: 150,
                  is_approved: true,
                  total_cod_held: 0,
                  last_status_changed_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "rider_id" }
              );
          } catch (supaErr) {
            console.warn("Notice syncing new rider to Supabase rider_profiles:", supaErr);
          }
        }

        return [created, ...(current || []).filter((item) => item.id !== tempId)];
      },
      {
        optimisticData: [optimisticEmployee, ...(rawEmployees || [])],
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to save employee to database");
    });
  };

  // Edit Employee Handler with Optimistic Update
  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;

    const targetEmp = editEmployee;
    const targetPrice = Number(targetEmp.leastPriceAssigned ?? 45000);

    const payload: any = {
      name: targetEmp.name,
      email: targetEmp.email || undefined,
      phone: targetEmp.phone,
      role: targetEmp.designatedPosition,
      department: targetEmp.department,
      shift_timing: targetEmp.shiftTiming,
      status: targetEmp.status,
      least_price_assigned: targetPrice,
      leastPriceAssigned: targetPrice,
      salary: targetPrice,
    };
    if (targetEmp.password !== undefined) {
      payload.password = targetEmp.password;
    }

    // Save to local cache for instant UI continuity
    try {
      const map = JSON.parse(localStorage.getItem("multani_employee_least_prices") || "{}");
      map[String(targetEmp.id)] = targetPrice;
      localStorage.setItem("multani_employee_least_prices", JSON.stringify(map));
    } catch {}

    // 1. Immediately close modal (zero UI blocking)
    setEditEmployee(null);
    toast.success(`Employee "${targetEmp.name}" updated!`);

    const optimisticList: ApiEmployee[] = (rawEmployees || []).map((emp) => {
      if (String(emp.id) === String(targetEmp.id)) {
        return {
          ...emp,
          name: targetEmp.name,
          email: targetEmp.email || emp.email || "",
          phone: targetEmp.phone || emp.phone || "",
          role: targetEmp.designatedPosition || emp.role || "Staff",
          department: targetEmp.department || emp.department || "Operations",
          shift_timing: targetEmp.shiftTiming || emp.shift_timing || "Standard Shift",
          status: targetEmp.status,
          least_price_assigned: targetPrice,
          leastPriceAssigned: targetPrice,
          salary: targetPrice,
          ...(targetEmp.password ? { password: targetEmp.password } : {}),
        };
      }
      return emp;
    });

    // 2. Optimistic mutate update
    mutateEmployees(
      async (current) => {
        const res = await api.updateEmployee(targetEmp.id, payload);

        // If employee is a Delivery Rider, update their Supabase rider profile
        const isRider =
          (payload.role || "").toLowerCase().includes("rider") ||
          (payload.role || "").toLowerCase().includes("delivery") ||
          (payload.department || "").toLowerCase().includes("delivery");

        if (isRider) {
          try {
            await supabase
              .from("rider_profiles")
              .upsert(
                {
                  rider_id: `rider-${targetEmp.id}`,
                  name: targetEmp.name,
                  phone: targetEmp.phone,
                  is_online: targetEmp.status === "Active" || targetEmp.status === "On Duty",
                  duty_status:
                    targetEmp.status === "Active" || targetEmp.status === "On Duty"
                      ? "IDLE_WAITING"
                      : "OFFLINE",
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "rider_id" }
              );
          } catch (supaErr) {
            console.warn("Notice syncing updated rider to Supabase:", supaErr);
          }
        } else {
          // If role changed away from rider, remove profile
          try {
            await supabase
              .from("rider_profiles")
              .delete()
              .or(`rider_id.eq.rider-${targetEmp.id},name.eq.${targetEmp.name}`);
          } catch {}
        }

        return (current || []).map((emp) => (String(emp.id) === String(targetEmp.id) ? res : emp));
      },
      {
        optimisticData: optimisticList,
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to update employee in database");
    });
  };

  // Delete Employee Handler with Instant Optimistic Removal & Supabase Fleet Sync
  const handleDeleteEmployee = async (id: string) => {
    // Locate target employee details before removal for Supabase synchronization
    const targetEmp = (rawEmployees || []).find((emp) => String(emp.id) === String(id));

    // 1. Immediately close delete confirmation modal
    setDeleteId(null);
    toast.success("Employee removed successfully");

    try {
      const map = JSON.parse(localStorage.getItem("multani_employee_least_prices") || "{}");
      delete map[String(id)];
      delete map[Number(id)];
      localStorage.setItem("multani_employee_least_prices", JSON.stringify(map));
    } catch {}

    const optimisticList = (rawEmployees || []).filter((emp) => String(emp.id) !== String(id));

    // 2. Optimistic mutate update
    mutateEmployees(
      async (current) => {
        try {
          await api.deleteEmployee(id);
        } catch (err: any) {
          if (
            err.message &&
            (err.message.includes("404") ||
              err.message.toLowerCase().includes("not found") ||
              err.message.toLowerCase().includes("removed"))
          ) {
            // Already removed, treat as resolved
          } else {
            throw err;
          }
        }

        // Also delete from Supabase rider_profiles so Fleet & Delivery Audit is instantly synchronized
        try {
          if (targetEmp) {
            await supabase
              .from("rider_profiles")
              .delete()
              .or(`rider_id.eq.rider-${id},rider_id.eq.rider-${targetEmp.id},name.eq.${targetEmp.name}`);

            if (targetEmp.phone) {
              await supabase
                .from("rider_profiles")
                .delete()
                .eq("phone", targetEmp.phone);
            }
          }
        } catch (supaErr) {
          console.warn("Notice syncing employee deletion to Supabase rider_profiles:", supaErr);
        }

        return (current || []).filter((emp) => String(emp.id) !== String(id));
      },
      {
        optimisticData: optimisticList,
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to delete employee from database");
    });
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      "Employee Code",
      "Name",
      "Email",
      "Phone",
      "Status",
      "Designated Position",
      "Months",
      "Days",
      "Least Price (Assigned)",
      "Total Invoices",
      "Shift Hours",
      "Products Sold",
    ];

    const rows = filteredEmployees.map((e) => [
      `"${e.employeeCode}"`,
      `"${e.name}"`,
      `"${e.email}"`,
      `"${e.phone}"`,
      `"${e.status}"`,
      `"${e.designatedPosition}"`,
      e.hasSchedule && e.months > 0 ? e.months : "—",
      e.hasSchedule && e.days > 0 ? e.days : "—",
      `"PKR ${e.leastPriceAssigned}"`,
      e.isSalesRole ? e.totalInvoices : "—",
      e.hasSchedule && (e.shiftHours || 0) > 0 ? (e.shiftHours || 0).toFixed(1) : "—",
      e.isSalesRole ? e.productsSold : "—",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `employees_roster_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Employee list exported to CSV successfully!");
  };

  // Color generator for initials avatar
  const getAvatarGradient = (name: string) => {
    const colors = [
      "linear-gradient(135deg, #4f46e5, #7c3aed)",
      "linear-gradient(135deg, #059669, #10b981)",
      "linear-gradient(135deg, #d97706, #f59e0b)",
      "linear-gradient(135deg, #0284c7, #38bdf8)",
      "linear-gradient(135deg, #db2777, #f43f5e)",
      "linear-gradient(135deg, #7c2d12, #ea580c)",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <div className="employee-mgmt-container">
      {/* 1. TOP STATS OVERVIEW CARDS */}
      <div className="employee-stats-grid">
        <div className="employee-stat-card">
          <div className="employee-stat-icon-wrap stat-icon-blue">
            <Users size={22} />
          </div>
          <div className="employee-stat-info">
            <span className="employee-stat-label">Total Staff</span>
            <div className="employee-stat-val">
              {totalEmployeesCount}
              <small className="employee-stat-sub">({activeCount} Active)</small>
            </div>
          </div>
        </div>

        <div className="employee-stat-card">
          <div className="employee-stat-icon-wrap stat-icon-emerald">
            <CheckCircle2 size={22} />
          </div>
          <div className="employee-stat-info">
            <span className="employee-stat-label">On Duty Right Now</span>
            <div className="employee-stat-val">
              {onDutyCount}
              <span className="live-pulse-dot" title="Live Shift Active" />
            </div>
          </div>
        </div>

        <div className="employee-stat-card">
          <div className="employee-stat-icon-wrap stat-icon-amber">
            <Receipt size={22} />
          </div>
          <div className="employee-stat-info">
            <span className="employee-stat-label">Total Invoices Handled</span>
            <div className="employee-stat-val">{totalInvoicesSum.toLocaleString()}</div>
          </div>
        </div>

        <div className="employee-stat-card">
          <div className="employee-stat-icon-wrap stat-icon-purple">
            <ShoppingBag size={22} />
          </div>
          <div className="employee-stat-info">
            <span className="employee-stat-label">Total Products Sold</span>
            <div className="employee-stat-val">{totalProductsSoldSum.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* 2. FILTER & ACTION TOOLBAR */}
      <div className="employee-toolbar">
        <div className="employee-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, email, phone, position..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery("")}
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="employee-filters-group">
          {/* Designated Position Filter */}
          <div className="employee-select-wrap">
            <Briefcase size={15} className="select-icon" />
            <select
              value={selectedPosition}
              onChange={(e) => setSelectedPosition(e.target.value)}
              aria-label="Filter by designated position"
            >
              <option value="All">All Positions</option>
              {positions
                .filter((p) => p !== "All")
                .map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="employee-select-wrap">
            <Filter size={15} className="select-icon" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="On Duty">On Duty</option>
              <option value="Off Duty">Off Duty</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>

          {(searchQuery || selectedPosition !== "All" || selectedStatus !== "All") && (
            <Button
              variant="ghost"
              size="sm"
              className="reset-filter-btn"
              onClick={() => {
                setSearchQuery("");
                setSelectedPosition("All");
                setSelectedStatus("All");
              }}
            >
              <RotateCcw size={14} className="mr-1" /> Reset
            </Button>
          )}
        </div>

        <div className="employee-actions-group">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSyncShifts}
            disabled={isSyncing}
            className="sync-shifts-btn"
            title="Refresh latest shift hours & days directly from POS Terminal & Database"
          >
            <RotateCcw size={14} className={`mr-1.5 ${isSyncing ? "animate-spin text-amber-500" : ""}`} />
            <span>{isSyncing ? "Syncing..." : "Sync Shifts"}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download size={15} className="mr-1.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)}>
            <Plus size={16} className="mr-1.5" /> Add Employee
          </Button>
        </div>
      </div>

      {/* 3. TABLE CARD CONTAINER MATCHING USER SCREENSHOT */}
      <div className="employee-table-card">
        {/* Dark Navy Header matching Screenshot: "👥 Employee List" */}
        <div className="employee-header-banner">
          <div className="employee-header-title">
            <Users size={22} className="employee-header-icon" />
            <h2>Employee List</h2>
          </div>
          <span className="employee-header-badge">
            {filteredEmployees.length} {filteredEmployees.length === 1 ? "Employee" : "Employees"}
          </span>
        </div>

        {/* The Listing Table with Exact 10 Columns from User Screenshot */}
        <div className="employee-table-scroll">
          <table className="employee-data-table">
            <thead className="bg-slate-900 text-slate-200">
              <tr>
                <th className="bg-slate-900 text-slate-200" style={{ width: "15%" }}>
                  Name
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "13%" }}>
                  Email
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "11%" }}>
                  Phone
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "9%" }}>
                  Status
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "13%" }}>
                  Designated Position
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "6%" }}>
                  Months
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "6%" }}>
                  Days
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "11%" }}>
                  Least Price (Assigned)
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "8%" }}>
                  Total Invoices
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "10%" }}>
                  Shift Time
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "8%" }}>
                  Products Sold
                </th>
                <th
                  className="bg-slate-900 text-slate-200"
                  style={{ width: "8%", textAlign: "center" }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <motion.tbody variants={tableContainerVariants} initial="hidden" animate="visible">
              {filteredEmployees.length === 0 ? (
                /* Matching Screenshot Empty State row when no employees found */
                <tr className="empty-row">
                  <td colSpan={12} className="empty-cell">
                    <div className="empty-message-wrap">
                      <p className="empty-text">No employees found</p>
                      {(searchQuery || selectedPosition !== "All" || selectedStatus !== "All") && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() => {
                            setSearchQuery("");
                            setSelectedPosition("All");
                            setSelectedStatus("All");
                          }}
                        >
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredEmployees.map((emp) => (
                    <motion.tr
                      key={emp.id}
                      layout
                      variants={tableRowVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="employee-row"
                    >
                      {/* 1. Name */}
                      <td className="cell-name">
                        <div className="employee-avatar-wrapper">
                          {emp.avatar ? (
                            <img src={emp.avatar} alt={emp.name} className="employee-avatar-img" />
                          ) : (
                            <div
                              className="employee-avatar-fallback"
                              style={{ background: getAvatarGradient(emp.name) }}
                            >
                              {getInitials(emp.name)}
                            </div>
                          )}
                          <div className="employee-name-details">
                            <strong className="employee-name-text">{emp.name}</strong>
                            <span className="employee-code-text">{emp.employeeCode}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Email */}
                      <td className="cell-email">
                        <a
                          href={`mailto:${emp.email}`}
                          className="employee-email-link"
                          title={`Send email to ${emp.name}`}
                        >
                          {emp.email}
                        </a>
                      </td>

                      {/* 3. Phone */}
                      <td className="cell-phone">
                        <a
                          href={`tel:${emp.phone.replace(/[^0-9+]/g, "")}`}
                          className="employee-phone-link"
                          title={`Call ${emp.name}`}
                        >
                          {emp.phone}
                        </a>
                      </td>

                      {/* 4. Status */}
                      <td className="cell-status">
                        {emp.status === "On Duty" ? (
                          <span className="employee-status-badge status-on-duty">
                            <span className="status-indicator-dot" />
                            On Duty
                          </span>
                        ) : emp.status === "On Leave" ? (
                          <span className="employee-status-badge status-on-leave">
                            <span className="status-indicator-dot" />
                            On Leave
                          </span>
                        ) : (
                          <span className="employee-status-off-duty">
                            Off Duty
                          </span>
                        )}
                      </td>

                      {/* 5. Designated Position */}
                      <td className="cell-position">
                        <span className="position-pill">{emp.designatedPosition}</span>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {emp.shiftTiming && emp.shiftTiming !== "No Schedule" ? (
                            <span
                              className="schedule-pill"
                              title={`Assigned Schedule: ${emp.shiftTiming}`}
                            >
                              <Clock size={9} className="opacity-70" />
                              <span>{emp.shiftTiming.split(" ")[0]} Shift</span>
                            </span>
                          ) : emp.hasSchedule ? (
                            <span
                              className="schedule-pill"
                              title="Clocked shifts recorded from terminal"
                            >
                              <Clock size={9} className="opacity-70" />
                              <span>Terminal Shift</span>
                            </span>
                          ) : (
                            <span
                              className="schedule-pill schedule-pill-none"
                              title="No Assigned Schedule"
                            >
                              No Schedule
                            </span>
                          )}
                          {emp.password ? (
                            <span
                              className="pos-pin-badge"
                              title={`Admin assigned POS Access: ${emp.password}`}
                            >
                              <KeyRound size={10} />
                              <span>PIN: {emp.password.length <= 4 ? emp.password : "••••"}</span>
                            </span>
                          ) : (
                            <span className="pos-pin-badge-none" title="No POS Password set">
                              No PIN
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Months */}
                      <td className="cell-months">
                        {emp.hasSchedule && emp.months > 0 ? (
                          <span className="months-badge">{emp.months} {emp.months === 1 ? "Month" : "Months"}</span>
                        ) : (
                          <span className="months-badge months-none" title="No Schedule">—</span>
                        )}
                      </td>

                      {/* 7. Days */}
                      <td className="cell-days">
                        {emp.hasSchedule && emp.days > 0 ? (
                          <span className="days-badge">{emp.days} {emp.days === 1 ? "Day" : "Days"}</span>
                        ) : (
                          <span className="days-badge days-none" title="No Schedule">—</span>
                        )}
                      </td>

                      {/* 8. Least Price (Assigned) */}
                      <td className="cell-least-price">
                        <strong className="least-price-val">
                          {formatPKR(emp.leastPriceAssigned)}
                        </strong>
                      </td>

                      {/* 8. Total Invoices */}
                      <td className="cell-invoices">
                        {emp.isSalesRole ? (
                          <div className="count-badge-wrap">
                            <Receipt size={13} className="count-icon" />
                            <span>{emp.totalInvoices.toLocaleString()}</span>
                          </div>
                        ) : (
                          <div
                            className="count-badge-wrap count-badge-none"
                            title="Manager / Non-sales roles do not handle customer invoices"
                          >
                            <span className="no-schedule-dash">—</span>
                          </div>
                        )}
                      </td>

                      {/* 9. Shift Time (Hrs & Mins) */}
                      <td className="cell-shift-hrs">
                        {emp.hasSchedule && (emp.shiftMinutes || 0) > 0 ? (
                          <div
                            className="count-badge-wrap count-badge-shifts"
                            title={`${emp.shiftDurationFormatted || formatShiftDuration(emp.shiftMinutes, emp.shiftHours)} (${(emp.shiftHours || 0).toFixed(2)} hrs)`}
                          >
                            <Clock size={13} className="count-icon text-amber-500" />
                            <span>{emp.shiftDurationFormatted || formatShiftDuration(emp.shiftMinutes, emp.shiftHours)}</span>
                          </div>
                        ) : (
                          <div
                            className="count-badge-wrap count-badge-none"
                            title="No Schedule / No Shifts Clocked"
                          >
                            <span className="no-schedule-dash">—</span>
                          </div>
                        )}
                      </td>

                      {/* 10. Products Sold */}
                      <td className="cell-products-sold">
                        {emp.isSalesRole ? (
                          <div className="count-badge-wrap count-badge-sold">
                            <ShoppingBag size={13} className="count-icon text-indigo-500" />
                            <span>{emp.productsSold.toLocaleString()}</span>
                          </div>
                        ) : (
                          <div
                            className="count-badge-wrap count-badge-none"
                            title="Manager / Non-sales roles do not sell dishes or portions"
                          >
                            <span className="no-schedule-dash">—</span>
                          </div>
                        )}
                      </td>

                      {/* 10. Actions */}
                      <td className="cell-actions">
                        <div className="employee-actions-cell">
                          <button
                            type="button"
                            className="action-icon-btn action-view"
                            title="View Details"
                            onClick={() => setViewEmployee(emp)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="action-icon-btn action-edit"
                            title="Edit Employee"
                            onClick={() => setEditEmployee({ ...emp })}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="action-icon-btn action-delete"
                            title="Delete Employee"
                            onClick={() => setDeleteId(emp.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </motion.tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        <div className="employee-table-footer">
          <span className="footer-count">
            Showing <strong>{filteredEmployees.length}</strong> of{" "}
            <strong>{employees.length}</strong> employees
          </span>
          <div className="footer-quick-legend">
            <span className="legend-item">
              <span className="legend-dot active" /> Active
            </span>
            <span className="legend-item">
              <span className="legend-dot on-duty" /> On Duty
            </span>
            <span className="legend-item">
              <span className="legend-dot on-leave" /> On Leave
            </span>
            <span className="legend-item">
              <span className="legend-dot inactive" /> Inactive
            </span>
          </div>
        </div>
      </div>

      {/* ===================== MODAL 1: VIEW EMPLOYEE DETAILS ===================== */}
      <Dialog open={!!viewEmployee} onOpenChange={(open) => !open && setViewEmployee(null)}>
        <DialogContent className="employee-dialog-content employee-dialog-content-view p-0 gap-0 overflow-hidden max-w-[900px] w-[min(900px,94vw)] max-h-[86vh] h-[86vh] flex flex-col min-h-0">
          {viewEmployee && (
            <div className="employee-profile-modal h-full max-h-full flex flex-col min-h-0 overflow-hidden">
              {/* Modal Header Banner */}
              <div className="modal-header-banner">
                <div className="modal-header-info">
                  <div className="modal-avatar-lg">
                    {viewEmployee.avatar ? (
                      <img src={viewEmployee.avatar} alt={viewEmployee.name} />
                    ) : (
                      <div
                        className="modal-avatar-fallback"
                        style={{ background: getAvatarGradient(viewEmployee.name) }}
                      >
                        {getInitials(viewEmployee.name)}
                      </div>
                    )}
                  </div>
                  <div className="modal-header-text-stack">
                    <div className="modal-header-name-row">
                      <h3 className="modal-profile-name">{viewEmployee.name}</h3>
                      <span className="modal-profile-code">{viewEmployee.employeeCode}</span>
                    </div>
                    <div className="modal-header-meta-row">
                      <span className="modal-profile-role">{viewEmployee.designatedPosition}</span>
                      <span className="modal-profile-dept">
                        <Briefcase size={12} />
                        <span>{viewEmployee.department || "Front Desk"}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="modal-header-right-actions">
                  <div className="modal-brand-favicon-pill" title="Active Terminal Brand">
                    <img
                      src={brandFaviconUrl}
                      alt="Brand Favicon"
                      className="w-4 h-4 rounded-sm object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/favicon.ico";
                      }}
                    />
                  </div>
                  {viewEmployee.status === "On Duty" ? (
                    <span className="employee-status-badge status-on-duty">
                      <span className="status-indicator-dot" />
                      On Duty
                    </span>
                  ) : viewEmployee.status === "On Leave" ? (
                    <span className="employee-status-badge status-on-leave">
                      <span className="status-indicator-dot" />
                      On Leave
                    </span>
                  ) : (
                    <span className="modal-status-off-duty">
                      <span className="modal-off-duty-dot" />
                      Off Duty
                    </span>
                  )}
                  <button
                    type="button"
                    className="modal-close-icon-btn"
                    onClick={() => setViewEmployee(null)}
                    title="Close (Esc)"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="modal-profile-body">
                <div className="modal-stats-row">
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-sky">
                      <Calendar size={14} />
                    </span>
                    <span className="stat-box-label">Tenure</span>
                    <strong className="stat-box-val text-sky-600">
                      {viewEmployee.hasSchedule && viewEmployee.days > 0
                        ? `${viewEmployee.days} Days`
                        : "—"}
                    </strong>
                  </div>
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-indigo">
                      <DollarSign size={14} />
                    </span>
                    <span className="stat-box-label">Least Price (Assigned)</span>
                    <strong className="stat-box-val text-indigo-600">
                      {formatPKR(viewEmployee.leastPriceAssigned)}
                    </strong>
                  </div>
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-slate">
                      <Receipt size={14} />
                    </span>
                    <span className="stat-box-label">Total Invoices</span>
                    <strong className="stat-box-val">
                      {viewEmployee.isSalesRole ? viewEmployee.totalInvoices.toLocaleString() : "— (Management)"}
                    </strong>
                  </div>
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-amber">
                      <Clock size={14} />
                    </span>
                    <span className="stat-box-label">Shift Time</span>
                    <strong className="stat-box-val text-amber-500">
                      {viewEmployee.hasSchedule && (viewEmployee.shiftMinutes || 0) > 0
                        ? (viewEmployee.shiftDurationFormatted || formatShiftDuration(viewEmployee.shiftMinutes, viewEmployee.shiftHours))
                        : "—"}
                    </strong>
                  </div>
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-emerald">
                      <ShoppingBag size={14} />
                    </span>
                    <span className="stat-box-label">Products Sold</span>
                    <strong className="stat-box-val text-emerald-600">
                      {viewEmployee.isSalesRole ? viewEmployee.productsSold.toLocaleString() : "— (Management)"}
                    </strong>
                  </div>
                  <div className="modal-stat-box">
                    <span className="stat-box-icon stat-icon-blue">
                      <TrendingUp size={14} />
                    </span>
                    <span className="stat-box-label">Sales Revenue</span>
                    <strong className="stat-box-val text-blue-600">
                      {viewEmployee.isSalesRole ? formatPKR(viewEmployee.totalRevenue || 0) : "—"}
                    </strong>
                  </div>
                </div>

                <div className="modal-info-grid">
                  <div className="info-item">
                    <Mail size={16} className="info-icon" />
                    <div>
                      <span className="info-label">Email Address</span>
                      <strong className="info-val">{viewEmployee.email}</strong>
                    </div>
                  </div>

                  <div className="info-item">
                    <Phone size={16} className="info-icon" />
                    <div>
                      <span className="info-label">Phone Number</span>
                      <strong className="info-val">{viewEmployee.phone}</strong>
                    </div>
                  </div>

                  <div className="info-item">
                    <Briefcase size={16} className="info-icon" />
                    <div>
                      <span className="info-label">Department</span>
                      <strong className="info-val">
                        {viewEmployee.department || "Operations"}
                      </strong>
                    </div>
                  </div>

                  <div className="info-item">
                    <Clock size={16} className="info-icon" />
                    <div>
                      <span className="info-label">Current Shift</span>
                      <strong className="info-val">
                        {viewEmployee.shiftTiming || "No Schedule"}
                      </strong>
                    </div>
                  </div>

                  <div className="info-item">
                    <Calendar size={16} className="info-icon" />
                    <div>
                      <span className="info-label">Joining Date</span>
                      <strong className="info-val">{viewEmployee.joinDate || "N/A"}</strong>
                    </div>
                  </div>

                  <div className="info-item">
                    <Shield size={16} className="info-icon" />
                    <div>
                      <span className="info-label">POS Security Level</span>
                      <strong className="info-val">Verified Staff Access</strong>
                    </div>
                  </div>

                  <div className="info-item col-span-2">
                    <KeyRound size={16} className="info-icon text-indigo-600" />
                    <div className="w-full">
                      <span className="info-label">Admin-Assigned POS Password / PIN</span>
                      <div className="flex items-center justify-between mt-0.5">
                        <strong className="info-val font-mono text-indigo-600 dark:text-indigo-400">
                          {viewEmployee.password
                            ? showViewPassword
                              ? viewEmployee.password
                              : "••••••••"
                            : "No PIN configured"}
                        </strong>
                        {viewEmployee.password && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 flex items-center gap-1 font-medium"
                              onClick={() => setShowViewPassword(!showViewPassword)}
                            >
                              {showViewPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                              <span>{showViewPassword ? "Hide" : "Reveal"}</span>
                            </button>
                            <button
                              type="button"
                              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 font-medium"
                              onClick={() => {
                                navigator.clipboard.writeText(viewEmployee.password || "");
                                toast.success("Password/PIN copied to clipboard!");
                              }}
                            >
                              <Copy size={13} />
                              <span>Copy</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ===================== INDIVIDUAL ATTENDANCE & CALENDAR SECTION ===================== */}
                <EmployeeAttendanceSection
                  employeeId={viewEmployee.id}
                  employeeName={viewEmployee.name}
                  employeeStatus={viewEmployee.status}
                  shiftTiming={viewEmployee.shiftTiming}
                />

                {/* ===================== ASSIGNED INVOICES & ORDERS LEDGER ===================== */}
                <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Receipt size={17} className="text-emerald-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Assigned Invoices &amp; Handled Orders ({viewEmployee.invoices?.length || 0}
                        )
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      Real-time POS Cashier sync
                    </span>
                  </div>

                  {!viewEmployee.invoices || viewEmployee.invoices.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                      <Receipt className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600 mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        No invoices handled by {viewEmployee.name} yet
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        When this staff member places or settles orders at any POS terminal, their
                        invoices appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-60 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 font-bold sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3.5">Invoice #</th>
                            <th className="py-2.5 px-3">Date &amp; Time</th>
                            <th className="py-2.5 px-3">Customer / Table</th>
                            <th className="py-2.5 px-3">Items Breakdown</th>
                            <th className="py-2.5 px-3">Payment</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3.5 text-right">Total (PKR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {viewEmployee.invoices.map((inv) => (
                            <tr
                              key={inv.id || inv.order_number}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                            >
                              <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 dark:text-white">
                                {inv.order_number}
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                                {inv.created_at
                                  ? new Date(inv.created_at).toLocaleString([], {
                                      dateStyle: "short",
                                      timeStyle: "short",
                                    })
                                  : "Recent"}
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                <span className="font-semibold">
                                  {inv.customer_name || "Walk-in"}
                                </span>
                                <span className="text-slate-400 block text-[10px]">
                                  {inv.table_number || "Takeaway"}
                                </span>
                              </td>
                              <td
                                className="py-2.5 px-3 text-slate-500 max-w-[180px] truncate"
                                title={inv.order_items
                                  ?.map((i) => `${i.quantity}x ${i.product?.name || "Item"}`)
                                  .join(", ")}
                              >
                                {inv.order_items && inv.order_items.length > 0 ? (
                                  inv.order_items
                                    .map((i) => `${i.quantity}x ${i.product?.name || "Item"}`)
                                    .join(", ")
                                ) : (
                                  <span className="text-slate-400 italic">Details in POS</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                  {inv.payment_method || "Cash"}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                  {inv.status || "Completed"}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                                {formatPKR(Number(inv.grand_total) || 0)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>



                {/* ===================== CASHIER SHIFT HOURS PER DAY LEDGER ===================== */}
                <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Clock size={17} className="text-amber-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Cashier Shift Records &amp; Exact Worked Hours ({viewEmployee.shifts?.length || 0})
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      Exact hours &amp; days via POS Terminal API
                    </span>
                  </div>

                  {!viewEmployee.shifts || viewEmployee.shifts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                      <Clock className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600 mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        No shift records for {viewEmployee.name} yet
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        When this cashier clocks in or ends their shift at the POS terminal, their exact hours per day are automatically synchronized here.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-60 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 font-bold sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3.5">Shift #</th>
                            <th className="py-2.5 px-3">Date / Day</th>
                            <th className="py-2.5 px-3">Clock In</th>
                            <th className="py-2.5 px-3">Clock Out</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3.5 text-right">Duration (Hrs &amp; Mins)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {viewEmployee.shifts.map((sh: any, sIdx: number) => {
                            const clockInDate = sh.clock_in ? new Date(sh.clock_in) : null;
                            const clockOutDate = sh.clock_out ? new Date(sh.clock_out) : null;
                            const hrs = Number(sh.total_hours ?? (sh.duration_minutes ? sh.duration_minutes / 60 : 0));
                            const isActive = !sh.clock_out;

                            return (
                              <tr
                                key={sh.id || sIdx}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                              >
                                <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 dark:text-white">
                                  #{sh.id || sIdx + 1}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                                  {clockInDate
                                    ? clockInDate.toLocaleDateString([], {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      })
                                    : "Today"}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                                  {clockInDate
                                    ? clockInDate.toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        hour12: true,
                                      })
                                    : "—"}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                                  {clockOutDate
                                    ? clockOutDate.toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        hour12: true,
                                      })
                                    : <span className="text-amber-500 font-bold">Active in POS</span>}
                                </td>
                                <td className="py-2.5 px-3">
                                  {(() => {
                                    if (isActive) {
                                      return (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-300">
                                          ● Active on Duty
                                        </span>
                                      );
                                    }
                                    const st = sh.status || sh.attendance_status || "";
                                    if (st === "half_day" || (hrs >= 2 && hrs < 5)) {
                                      return (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-300">
                                          ◑ Half Day ({hrs.toFixed(1)}h)
                                        </span>
                                      );
                                    }
                                    if (st === "few_hours" || (hrs > 0 && hrs < 2)) {
                                      return (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400 border border-orange-300">
                                          ⚠ Few Hours ({hrs.toFixed(1)}h)
                                        </span>
                                      );
                                    }
                                    if (st === "late") {
                                      return (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-300">
                                          ⏱ Late Arrival ({hrs.toFixed(1)}h)
                                        </span>
                                      );
                                    }
                                    if (st === "overtime" || hrs >= 9) {
                                      return (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-300">
                                          ★ Overtime ({hrs.toFixed(1)}h)
                                        </span>
                                      );
                                    }
                                    return (
                                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300">
                                        ✓ Full Day Present
                                      </span>
                                    );
                                  })()}
                                </td>
                                <td className="py-2.5 px-3.5 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                                  {formatShiftDuration(sh.duration_minutes, hrs)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="modal-profile-footer">
                <Button variant="outline" onClick={() => setViewEmployee(null)}>
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setEditEmployee({ ...viewEmployee });
                    setViewEmployee(null);
                  }}
                >
                  <Pencil size={15} className="mr-1.5" /> Edit Profile
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 2: ADD EMPLOYEE ===================== */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="employee-dialog-content max-w-2xl max-h-[88vh] overflow-y-auto">
          <div className="form-modal-header">
            <h3>Add New Employee</h3>
            <p className="text-xs text-muted-foreground">
              Add a new staff member to the restaurant POS management system
            </p>
          </div>

          <form onSubmit={handleAddEmployee} className="employee-modal-form">
            <div className="form-row-2">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Asad Ali"
                  value={newEmployee.name || ""}
                  onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. asad.ali@pos.com"
                  value={newEmployee.email || ""}
                  onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +92 300 1234567"
                  value={newEmployee.phone || ""}
                  onChange={(e) => setNewEmployee({ ...newEmployee, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Status *</label>
                <select
                  value={newEmployee.status}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, status: e.target.value as any })
                  }
                >
                  <option value="On Duty">On Duty</option>
                  <option value="Off Duty">Off Duty</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Designated Position *</label>
                <select
                  value={newEmployee.designatedPosition}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, designatedPosition: e.target.value })
                  }
                >
                  <option value="Store Manager">Store Manager</option>
                  <option value="Lead Chef">Lead Chef</option>
                  <option value="Cashier / POS Billing">Cashier / POS Billing</option>
                  <option value="Head Barista">Head Barista</option>
                  <option value="Inventory Specialist">Inventory Specialist</option>
                  <option value="Delivery Rider">Delivery Rider</option>
                  <option value="Rider Lead">Rider Lead</option>
                  <option value="Kitchen Supervisor">Kitchen Supervisor</option>
                  <option value="Quality Assurance">Quality Assurance</option>
                  <option value="Delivery Dispatch">Delivery Dispatch</option>
                </select>
              </div>

              <div className="form-group">
                <label>Work Schedule / Shift Timing *</label>
                <select
                  value={newEmployee.shiftTiming || "No Schedule"}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, shiftTiming: e.target.value })
                  }
                >
                  <option value="No Schedule">No Schedule (Unscheduled)</option>
                  <option value="Morning (09:00 AM - 05:00 PM)">Morning (09:00 AM - 05:00 PM)</option>
                  <option value="Evening (05:00 PM - 01:00 AM)">Evening (05:00 PM - 01:00 AM)</option>
                  <option value="Night (01:00 AM - 09:00 AM)">Night (01:00 AM - 09:00 AM)</option>
                  <option value="Standard Shift (09:00 AM - 06:00 PM)">Standard Shift (09:00 AM - 06:00 PM)</option>
                </select>
              </div>
            </div>

            {/* Admin-assigned POS Password / Cashier PIN */}
            <div className="pos-password-card">
              <div className="pos-password-header">
                <div className="flex items-center gap-1.5 font-semibold text-xs text-indigo-950 dark:text-indigo-200">
                  <KeyRound size={15} className="text-indigo-600 dark:text-indigo-400" />
                  <span>Admin-Assigned POS Password / Cashier PIN</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="pin-quick-btn"
                    onClick={() => setNewEmployee({ ...newEmployee, password: generatePin() })}
                    title="Generate 4-Digit PIN for Cashier"
                  >
                    <Sparkles size={12} className="mr-1" /> 4-Digit PIN
                  </button>
                  <button
                    type="button"
                    className="pin-quick-btn"
                    onClick={() =>
                      setNewEmployee({ ...newEmployee, password: generateStrongPassword() })
                    }
                    title="Generate Alpha-Numeric Password"
                  >
                    Random Key
                  </button>
                </div>
              </div>

              <div className="pos-password-input-wrap">
                <input
                  type={showAddPassword ? "text" : "password"}
                  placeholder="e.g. 4821 or Cashier@2026"
                  value={newEmployee.password || ""}
                  onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })}
                  className="pos-password-input"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowAddPassword(!showAddPassword)}
                  title={showAddPassword ? "Hide password" : "Show password"}
                >
                  {showAddPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="pos-password-hint">
                Admin gives this password/PIN to cashier(s) or staff members for terminal login,
                shift sign-in, and authorization. Multiple cashiers can each have their own
                credentials.
              </p>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label>Least Price (Assigned) (PKR) *</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  required
                  placeholder="45000"
                  value={newEmployee.leastPriceAssigned || 0}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, leastPriceAssigned: Number(e.target.value) })
                  }
                />
              </div>

              <div className="form-group">
                <label>Total Invoices</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={newEmployee.totalInvoices || 0}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, totalInvoices: Number(e.target.value) })
                  }
                />
              </div>

              <div className="form-group">
                <label>Products Sold</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={newEmployee.productsSold || 0}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, productsSold: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="modal-buttons-row">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Check size={16} className="mr-1.5" /> Save Employee
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 3: EDIT EMPLOYEE ===================== */}
      <Dialog open={!!editEmployee} onOpenChange={(open) => !open && setEditEmployee(null)}>
        <DialogContent className="employee-dialog-content max-w-2xl max-h-[88vh] overflow-y-auto">
          <div className="form-modal-header">
            <h3>Edit Employee Profile</h3>
            <p className="text-xs text-muted-foreground">
              Modify designated position, status, assigned pricing and sales metrics
            </p>
          </div>

          {editEmployee && (
            <form onSubmit={handleUpdateEmployee} className="employee-modal-form">
              <div className="form-row-2">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editEmployee.name}
                    onChange={(e) => setEditEmployee({ ...editEmployee, name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={editEmployee.email}
                    onChange={(e) => setEditEmployee({ ...editEmployee, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={editEmployee.phone}
                    onChange={(e) => setEditEmployee({ ...editEmployee, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Status *</label>
                  <select
                    value={editEmployee.status}
                    onChange={(e) =>
                      setEditEmployee({ ...editEmployee, status: e.target.value as any })
                    }
                  >
                    <option value="On Duty">On Duty</option>
                    <option value="Off Duty">Off Duty</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Designated Position *</label>
                  <input
                    type="text"
                    required
                    value={editEmployee.designatedPosition}
                    onChange={(e) =>
                      setEditEmployee({ ...editEmployee, designatedPosition: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Work Schedule / Shift Timing *</label>
                  <select
                    value={editEmployee.shiftTiming || "No Schedule"}
                    onChange={(e) =>
                      setEditEmployee({ ...editEmployee, shiftTiming: e.target.value })
                    }
                  >
                    <option value="No Schedule">No Schedule (Unscheduled)</option>
                    <option value="Morning (09:00 AM - 05:00 PM)">Morning (09:00 AM - 05:00 PM)</option>
                    <option value="Evening (05:00 PM - 01:00 AM)">Evening (05:00 PM - 01:00 AM)</option>
                    <option value="Night (01:00 AM - 09:00 AM)">Night (01:00 AM - 09:00 AM)</option>
                    <option value="Standard Shift (09:00 AM - 06:00 PM)">Standard Shift (09:00 AM - 06:00 PM)</option>
                  </select>
                </div>
              </div>

              {/* Admin-assigned POS Password / Cashier PIN */}
              <div className="pos-password-card">
                <div className="pos-password-header">
                  <div className="flex items-center gap-1.5 font-semibold text-xs text-indigo-950 dark:text-indigo-200">
                    <KeyRound size={15} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Admin-Assigned POS Password / Cashier PIN</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="pin-quick-btn"
                      onClick={() => setEditEmployee({ ...editEmployee, password: generatePin() })}
                      title="Generate New 4-Digit PIN for Cashier"
                    >
                      <Sparkles size={12} className="mr-1" /> New 4-Digit PIN
                    </button>
                    <button
                      type="button"
                      className="pin-quick-btn"
                      onClick={() =>
                        setEditEmployee({
                          ...editEmployee,
                          password: generateStrongPassword(),
                        })
                      }
                      title="Generate Alpha-Numeric Password"
                    >
                      Random Key
                    </button>
                  </div>
                </div>

                <div className="pos-password-input-wrap">
                  <input
                    type={showEditPassword ? "text" : "password"}
                    placeholder="Set login password or cashier PIN"
                    value={editEmployee.password || ""}
                    onChange={(e) => setEditEmployee({ ...editEmployee, password: e.target.value })}
                    className="pos-password-input"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    title={showEditPassword ? "Hide password" : "Show password"}
                  >
                    {showEditPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p className="pos-password-hint">
                  Admin-managed POS credentials. Used by cashiers and staff at checkout terminals
                  and authorization prompts.
                </p>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label>Least Price (Assigned) (PKR) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={editEmployee.leastPriceAssigned}
                    onChange={(e) =>
                      setEditEmployee({
                        ...editEmployee,
                        leastPriceAssigned: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Total Invoices</label>
                  <input
                    type="number"
                    min="0"
                    value={editEmployee.totalInvoices}
                    onChange={(e) =>
                      setEditEmployee({ ...editEmployee, totalInvoices: Number(e.target.value) })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Products Sold</label>
                  <input
                    type="number"
                    min="0"
                    value={editEmployee.productsSold}
                    onChange={(e) =>
                      setEditEmployee({ ...editEmployee, productsSold: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="modal-buttons-row">
                <Button type="button" variant="outline" onClick={() => setEditEmployee(null)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Check size={16} className="mr-1.5" /> Save Changes
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 4: DELETE CONFIRMATION ===================== */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="employee-dialog-content max-w-sm">
          <div className="p-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <Trash2 size={24} />
            </div>
            <h3 className="font-bold text-lg mb-1">Delete Employee</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Are you sure you want to remove this employee from the roster? This action cannot be
              undone.
            </p>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteId && handleDeleteEmployee(deleteId)}
              >
                Delete Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmployeeManagementPage;
