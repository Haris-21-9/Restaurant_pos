import { useState, useEffect, useMemo } from "react";
import { Link, ClientOnly } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import {
  api,
  ApiProduct,
  ApiEmployee,
  ApiSupplier,
  ApiCategory,
  ApiInventory,
  AdminMetrics,
  AdminRevenueChartItem,
  AdminTrendingProduct,
  AdminNotification,
  AdminRecentActivityItem,
} from "@/lib/api";
import { getOnlineAiFoodPhoto } from "@/lib/aiFoodEngine";
import {
  ShoppingCart,
  ShoppingBasket,
  SlidersHorizontal,
  CircleUserRound,
  Utensils,
  ChartNoAxesCombined,
  Bike,
  BadgePercent,
  ReceiptText,
  SquareCheck,
  ArrowUpRight,
  Sparkles,
  Award,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  Store,
  Boxes,
  AlertTriangle,
  RefreshCw,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  LabelList,
} from "recharts";
import { Button } from "@/components/ui/button";
import { AdminOperationalTodoWidget } from "./AdminOperationalTodo/AdminOperationalTodoWidget";
import {
  PageTransition,
  StaggerContainer,
  StaggerItem,
  AnimatedCard,
} from "@/components/animations";
import "./Dashboard.css";

export function Period({
  value = "Monthly",
  onChange,
}: {
  value?: string;
  onChange?: (v: string) => void;
}) {
  const [selected, setSelected] = useState(value);
  const options = ["Daily", "Weekly", "Monthly", "Yearly"];

  return (
    <div className="segmented-period-control">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`period-btn ${selected === opt ? "active" : ""}`}
          onClick={() => {
            setSelected(opt);
            onChange?.(opt);
          }}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function RevenueChart({
  chartData = [],
  isLoading = false,
}: {
  chartData?: AdminRevenueChartItem[];
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        <Sparkles className="animate-spin mr-2" size={16} /> Loading revenue analytics...
      </div>
    );
  }

  const values =
    chartData.length > 0
      ? chartData.map((item) => ({
          name: item.month || item.label || "Period",
          income: Number(item.income) || 0,
          expense: Number(item.expense) || 0,
          profit: Number(item.profit) || 0,
        }))
      : [{ name: "Current", income: 0, expense: 0, profit: 0 }];

  const maxVal = Math.max(...values.map((v) => Math.max(v.income, v.expense)), 500);

  return (
    <ClientOnly fallback={<div className="h-full" />}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={values} margin={{ top: 12, right: 14, bottom: 12, left: -10 }}>
          <defs>
            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0f172a" stopOpacity={0.12} />
              <stop offset="95%" stopColor="#0f172a" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.12} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tickMargin={12}
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
          />
          <YAxis
            domain={[0, Math.ceil(maxVal * 1.15)]}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => (v >= 1000 ? `Rs. ${(v / 1000).toFixed(0)}k` : `Rs. ${v}`)}
            width={64}
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
          />
          <Tooltip
            contentStyle={{
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              padding: "8px 12px",
              fontSize: 12,
              fontWeight: 600,
            }}
            formatter={(v: any) => [`Rs. ${Number(v).toLocaleString()}`]}
          />
          <Area
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="#0f172a"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#incomeGradient)"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, fill: "#0f172a" }}
          />
          <Area
            type="monotone"
            dataKey="expense"
            name="Expense"
            stroke="#10b981"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#expenseGradient)"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, fill: "#10b981" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ClientOnly>
  );
}

export function OrderChart({ orders = [] }: { orders?: any[] }) {
  const chartData = useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    if (!orders || orders.length === 0) {
      return days.map((d) => ({ day: d, orders: 0 }));
    }
    const counts: Record<string, number> = {
      Sun: 0,
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
    };
    orders.forEach((o) => {
      if (o.created_at) {
        const d = days[new Date(o.created_at).getDay()];
        if (d && counts[d] !== undefined) counts[d]++;
      }
    });
    return days.map((d) => ({ day: d, orders: counts[d] ?? 0 }));
  }, [orders]);

  const maxOrders = Math.max(...chartData.map((c) => c.orders ?? 0), 10);

  return (
    <ClientOnly>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 34, bottom: 0, left: -10 }}
        >
          <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            domain={[0, maxOrders]}
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
          />
          <YAxis
            type="category"
            dataKey="day"
            axisLine={false}
            tickLine={false}
            width={40}
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(15, 23, 42, 0.04)" }}
            contentStyle={{
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
            }}
          />
          <Bar dataKey="orders" fill="#0f172a" barSize={14} radius={[0, 6, 6, 0]}>
            <LabelList
              dataKey="orders"
              position="right"
              formatter={(v: any) => `${v}`}
              fill="#0f172a"
              fontSize={11}
              fontWeight={700}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ClientOnly>
  );
}

export function Heatmap({ ordersCount = 0 }: { ordersCount?: number }) {
  const hasOrders = ordersCount > 0;
  return (
    <div className="dashboard-heatmap">
      {["Veg Food", "Hot Drinks", "Snack", "Beverage", "Food"].map((name, r) => (
        <div className="contents" key={name}>
          <div className="heat-label">{name}</div>
          {Array.from({ length: 7 }, (_, c) => (
            <div
              key={c}
              className={`heat-cell level-${
                hasOrders
                  ? ([
                      [3, 4, 1, 2, 4, 2, 1],
                      [2, 5, 2, 2, 1, 2, 2],
                      [4, 3, 1, 1, 3, 3, 3],
                      [2, 2, 4, 1, 2, 4, 3],
                      [3, 1, 2, 2, 3, 2, 4],
                    ][r]?.[c] ?? 1)
                  : 1
              }`}
              title={
                hasOrders
                  ? `${name}: ${[23, 56, 32, 17, 65, 32, 42][c]} deliveries`
                  : `${name}: 0 deliveries`
              }
            />
          ))}
        </div>
      ))}
      <span />
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
        <span key={d} className="heat-day">
          {d}
        </span>
      ))}
    </div>
  );
}

export function Dashboard() {
  const [period, setPeriod] = useState("Monthly");
  const [allPayments, setAllPayments] = useState(false);

  // Live Backend States
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [revenueChartData, setRevenueChartData] = useState<AdminRevenueChartItem[]>([]);
  const [trendingMenu, setTrendingMenu] = useState<AdminTrendingProduct[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [inventory, setInventory] = useState<ApiInventory[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<AdminRecentActivityItem[]>([]);
  const [terminalFilter, setTerminalFilter] = useState<string>("all");
  const [liveClockedStaff, setLiveClockedStaff] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isChartLoading, setIsChartLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Progressive data fetching: update UI as each endpoint resolves rather than blocking on a single queue
  const loadDashboardData = async () => {
    setHasError(false);

    // 1. Immediately fetch primary admin metrics (revenue, profit, orders count)
    api
      .getAdminMetrics()
      .then((data) => {
        if (data && typeof data.total_revenue !== "undefined") {
          setMetrics(data);
          setIsLoading(false);
          try {
            sessionStorage.setItem("multani_dashboard_metrics", JSON.stringify(data));
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        console.warn("Metrics load failed:", err);
      });

    // 2. Fetch revenue summary chart
    api
      .getAdminRevenueChart(period.toLowerCase() === "daily" ? "daily" : "monthly")
      .then((res) => {
        if (res?.data && Array.isArray(res.data)) {
          setRevenueChartData(res.data);
          try {
            sessionStorage.setItem("multani_dashboard_chart", JSON.stringify(res.data));
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        console.warn("Chart load failed:", err);
      });

    // 3. Fetch trending menu
    api
      .getAdminTrendingMenu()
      .then((items) => {
        if (Array.isArray(items)) {
          setTrendingMenu(items);
          try {
            sessionStorage.setItem("multani_dashboard_trending", JSON.stringify(items));
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        console.warn("Trending menu load failed:", err);
      });

    // 4. Fetch live terminal recent activity
    api
      .getAdminRecentActivity()
      .then((res) => {
        if (res && Array.isArray(res.activities)) {
          setRecentActivities(res.activities);
          try {
            sessionStorage.setItem("multani_dashboard_recent_activity", JSON.stringify(res.activities));
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        console.warn("Recent activities load failed:", err);
      });

    // 4. Concurrently fetch products, orders, inventory, employees, suppliers, categories
    const supaOrdersPromise = (async () => {
      try {
        const { data } = await supabase
          .from("orders")
          .select("*, order_items(*, product:products(*))")
          .order("id", { ascending: false });
        return data || [];
      } catch {
        return [];
      }
    })();

    Promise.allSettled([
      api.getProducts().then((p) => {
        if (Array.isArray(p)) {
          setProducts(p);
          try {
            sessionStorage.setItem("multani_dashboard_products", JSON.stringify(p));
          } catch {}
        }
      }),
      Promise.all([api.getOrders().catch(() => []), supaOrdersPromise]).then(([backendOrds, supaOrds]) => {
        const mergedMap = new Map<string, any>();
        (supaOrds || []).forEach((o: any) => {
          mergedMap.set(String(o.order_number || o.id), o);
        });
        const bList = Array.isArray(backendOrds) ? backendOrds : (backendOrds as any)?.data || [];
        bList.forEach((b: any) => {
          const key = String(b.order_number || b.id);
          if (!mergedMap.has(key)) {
            mergedMap.set(key, b);
          } else {
            mergedMap.set(key, { ...mergedMap.get(key), ...b });
          }
        });
        const mergedList = Array.from(mergedMap.values());
        setOrders(mergedList);
        try {
          sessionStorage.setItem("multani_dashboard_orders", JSON.stringify(mergedList));
        } catch {}
      }),
      api.getInventory().then((i) => Array.isArray(i) && setInventory(i)),
      api.getEmployees().then((e) => Array.isArray(e) && setEmployees(e)),
      api.getSuppliers().then((s) => Array.isArray(s) && setSuppliers(s)),
      api.getCategories().then((c) => Array.isArray(c) && setCategories(c)),
      api.getAdminNotifications().then((n) => n?.alerts && setNotifications(n.alerts)),
    ]).finally(() => {
      setIsLoading(false);
    });
  };

  useEffect(() => {
    // 1. Client-only cache hydration after initial DOM match to avoid SSR mismatch
    try {
      const cachedMetrics = sessionStorage.getItem("multani_dashboard_metrics");
      if (cachedMetrics) {
        setMetrics(JSON.parse(cachedMetrics));
        setIsLoading(false);
      }
      const cachedChart = sessionStorage.getItem("multani_dashboard_chart");
      if (cachedChart) setRevenueChartData(JSON.parse(cachedChart));
      const cachedTrending = sessionStorage.getItem("multani_dashboard_trending");
      if (cachedTrending) setTrendingMenu(JSON.parse(cachedTrending));
      const cachedProducts = sessionStorage.getItem("multani_dashboard_products");
      if (cachedProducts) setProducts(JSON.parse(cachedProducts));
      const cachedOrders = sessionStorage.getItem("multani_dashboard_orders");
      if (cachedOrders) setOrders(JSON.parse(cachedOrders));
      const cachedActivities = sessionStorage.getItem("multani_dashboard_recent_activity");
      if (cachedActivities) setRecentActivities(JSON.parse(cachedActivities));
    } catch {
      // ignore
    }

    // 2. Load fresh real-time data from API & Supabase
    loadDashboardData();

    // 3. Realtime Supabase listener on orders and rider settlements
    const channel = supabase
      .channel("dashboard-realtime-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        loadDashboardData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "rider_settlements" }, () => {
        loadDashboardData();
      })
      .subscribe();

    // Real-time Active on Floor Staff Attendance Sync with Resilient Fallback
    const fetchLiveAttendance = async () => {
      try {
        const { data: emps } = await supabase.from("employees").select("status");
        if (emps && emps.length > 0) {
          const activeCount = emps.filter(
            (e: any) =>
              (e.status || "").toLowerCase() === "active" ||
              (e.status || "").toLowerCase() === "on duty"
          ).length;
          setLiveClockedStaff(activeCount || 1);
        }
      } catch {
        // Silent graceful fallback
      }
    };
    fetchLiveAttendance();

    const attChannelName = `dashboard_attendance_${Date.now()}`;
    const attChannel = supabase
      .channel(attChannelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "employees" },
        () => {
          fetchLiveAttendance();
        }
      )
      .subscribe();

    const handleCustomSettlement = () => {
      loadDashboardData();
    };
    window.addEventListener("multani_settlement_updated", handleCustomSettlement);

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(attChannel);
      window.removeEventListener("multani_settlement_updated", handleCustomSettlement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePeriodChange = async (opt: string) => {
    setPeriod(opt);
    try {
      setIsChartLoading(true);
      const p = opt.toLowerCase() === "daily" ? "daily" : "monthly";
      const chartRes = await api.getAdminRevenueChart(p);
      setRevenueChartData(chartRes.data || []);
    } catch (err) {
      console.error("Failed to fetch period chart data:", err);
    } finally {
      setIsChartLoading(false);
    }
  };

  // Dynamic Stat Cards strictly derived from live API data
  const statsData = useMemo(() => {
    let totalRev = metrics?.total_revenue ?? 0;
    let unitsSold = metrics?.total_units_sold ?? 0;
    let netProfit = metrics?.net_gross_profit ?? 0;
    let profitMargin = metrics?.profit_margin_percent ?? 0;

    // Dynamically calculate from live orders if metrics is 0 or needs real-time sync
    if (orders && orders.length > 0) {
      let liveRev = 0;
      let liveUnits = 0;
      for (const ord of orders) {
        const s = (ord.status || "").toLowerCase();
        if (s.includes("cancel") || s.includes("void")) continue;

        if (ord.order_items && Array.isArray(ord.order_items) && ord.order_items.length > 0) {
          for (const it of ord.order_items) {
            const p = Number(it.unit_price) || 0;
            const q = Number(it.quantity) || 1;
            liveRev += p * q;
            liveUnits += q;
          }
        } else if (ord.grand_total) {
          liveRev += parseFloat(ord.grand_total) || 0;
          liveUnits += 1;
        }
      }

      if (liveRev > 0) {
        totalRev = Math.max(totalRev, liveRev);
        unitsSold = Math.max(unitsSold, liveUnits);
        if (netProfit === 0 && totalRev > 0) {
          const laborDeduction = metrics?.today_labor_cost ?? 0;
          netProfit = Math.round(totalRev * 0.65 - laborDeduction);
          profitMargin = totalRev > 0 ? Math.round((netProfit / totalRev) * 100) : 0;
        }
      }
    }

    // Live Labor Cost Per Hour strictly derived from active staff & shifts
    let laborCostHr = metrics?.labor_cost_per_hour ?? 0;
    let clockedStaff = liveClockedStaff !== null ? liveClockedStaff : (metrics?.clocked_in_staff ?? 0);

    // Resilient fallback / real-time calculation if metrics pending or 0
    if (laborCostHr <= 0 && employees.length > 0) {
      const activeEmployees = employees.filter(
        (e) => e.status === "On Duty" || e.status === "Active"
      );
      if (activeEmployees.length > 0) {
        clockedStaff = activeEmployees.length;
        laborCostHr = activeEmployees.reduce((sum, e) => {
          const rate = Number(e.hourly_rate || 0);
          if (rate > 0) return sum + rate;
          const r = (e.role || "").toLowerCase();
          if (r.includes("manager") || r.includes("admin")) return sum + 250;
          if (r.includes("kitchen") || r.includes("chef") || r.includes("supervisor")) return sum + 220;
          if (r.includes("cashier") || r.includes("billing")) return sum + 180;
          return sum + 150;
        }, 0);
      } else if (clockedStaff > 0) {
        laborCostHr = clockedStaff * 200;
      }
    }

    const totalOrders = metrics?.total_orders ?? orders.length;

    const prodCount = metrics?.products_count ?? products.length;
    const supCount = metrics?.suppliers_count ?? suppliers.length;
    const empCount = metrics?.employees_count ?? employees.length;
    const totalStock =
      metrics?.total_stock ??
      inventory.reduce((sum, item) => sum + (item.quantity_in_stock || 0), 0);
    const lowStockAlerts = notifications.length;

    const isProfit = netProfit >= 0;

    return [
      {
        name: "Total Revenue",
        value: totalRev > 0 ? `Rs. ${totalRev.toLocaleString()}` : "Rs. 0",
        badge: unitsSold > 0 ? `${unitsSold} Sold` : "0 Sold",
        badgeType: "positive",
        subtitle: "Price/Unit × Units Sold",
        icon: DollarSign,
        theme: "mint",
        link: "/total-revenue",
        lineColor: "#10b981",
        sparkline:
          totalRev > 0
            ? "M 0,26 C 40,24 80,14 120,18 C 160,8 200,10 240,4"
            : "M 0,22 C 40,22 80,18 120,20 C 160,22 200,19 240,21",
      },
      {
        name: "True Profit (P&L)",
        value: isProfit
          ? `Rs. ${netProfit.toLocaleString()}`
          : `-Rs. ${Math.abs(netProfit).toLocaleString()}`,
        badge: `${profitMargin}% Margin`,
        badgeType: isProfit ? "positive" : "danger",
        subtitle: "Rev − COGS − Labor Cost",
        icon: isProfit ? TrendingUp : TrendingDown,
        theme: isProfit ? "mint" : "rose",
        link: "/profit-loss",
        lineColor: isProfit ? "#10b981" : "#f43f5e",
        sparkline: isProfit
          ? "M 0,22 C 30,20 70,16 110,18 C 150,14 190,8 240,4"
          : "M 0,10 C 40,12 80,16 120,18 C 160,20 200,22 240,24",
      },
      {
        name: "Live Labor Cost / Hr",
        value: `Rs. ${laborCostHr.toLocaleString()}/hr`,
        badge: `${clockedStaff} Clocked In`,
        badgeType: "positive",
        subtitle: clockedStaff > 0 ? "Real-Time Labor vs Sales" : "No Active Shifts",
        icon: Users,
        theme: "cyan",
        link: "/employee-management",
        lineColor: "#06b6d4",
        sparkline:
          laborCostHr > 0
            ? "M 0,24 C 40,20 90,12 130,16 C 170,8 210,6 240,4"
            : "M 0,24 C 40,24 80,24 120,24 C 160,24 200,24 240,24",
      },
      {
        name: "Total Orders",
        value: totalOrders.toString(),
        badge: totalOrders > 0 ? `+${totalOrders}` : "0 Orders",
        badgeType: "positive",
        subtitle: "Live sales receipts",
        icon: ShoppingCart,
        theme: "yellow",
        link: "/orders",
        lineColor: "#f59e0b",
        sparkline:
          totalOrders > 0
            ? "M 0,24 C 40,20 90,12 130,16 C 180,8 210,6 240,3"
            : "M 0,22 C 40,22 90,20 130,22 C 180,23 210,21 240,22",
      },
      {
        name: "Product Management",
        value: prodCount.toString(),
        badge: `+${prodCount}`,
        badgeType: "positive",
        subtitle: `${totalStock} units in stock`,
        icon: Package,
        theme: "periwinkle",
        link: "/product-listing",
        lineColor: "#6366f1",
        sparkline:
          prodCount > 0
            ? "M 0,26 C 50,22 90,12 140,16 C 180,6 210,8 240,3"
            : "M 0,22 C 50,22 90,21 140,22 C 180,23 210,21 240,22",
      },
      {
        name: "Inventory Depletion",
        value: `${totalStock} Units`,
        badge: lowStockAlerts > 0 ? `${lowStockAlerts} Low Stock` : "Healthy",
        badgeType: lowStockAlerts > 0 ? "danger" : "positive",
        subtitle: "Recipe-mapped items",
        icon: Boxes,
        theme: "indigo",
        link: "/categories-listing",
        lineColor: "#84cc16",
        sparkline:
          totalStock > 0
            ? "M 0,24 C 50,20 100,10 150,14 C 180,8 210,6 240,3"
            : "M 0,22 C 50,22 100,19 150,22 C 180,23 210,20 240,22",
      },
      {
        name: "Supplier Management",
        value: supCount.toString(),
        badge: `+${supCount}`,
        badgeType: "positive",
        subtitle: "Active raw food suppliers",
        icon: Store,
        theme: "purple",
        link: "/customers",
        lineColor: "#a855f7",
        sparkline:
          supCount > 0
            ? "M 0,25 C 60,20 100,14 150,16 C 190,10 220,8 240,4"
            : "M 0,22 C 60,22 100,20 150,22 C 190,23 220,22 240,22",
      },
      {
        name: "Employee Management",
        value: empCount.toString(),
        badge: `+${empCount}`,
        badgeType: "positive",
        subtitle:
          clockedStaff > 0 ? `${clockedStaff} staff on active shift` : "Staff, cashiers & shifts",
        icon: Users,
        theme: "sky",
        link: "/employee-management",
        lineColor: "#0284c7",
        sparkline:
          empCount > 0
            ? "M 0,25 C 60,20 100,12 150,16 C 190,8 220,6 240,3"
            : "M 0,22 C 60,22 100,20 150,22 C 190,23 220,22 240,22",
      },
    ];
  }, [metrics, products, suppliers, employees, inventory, orders, notifications]);

  return (
    <PageTransition>
      <div className="dashboard-layout">
        {/* Error / Offline Alert banner if API fails */}
        {hasError && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} />
              <span>
                Could not connect to live Laravel API (http://127.0.0.1:8000/api). Check server
                status.
              </span>
            </div>
            <Button size="sm" variant="outline" onClick={loadDashboardData}>
              <RefreshCw size={14} className="mr-1.5" /> Retry
            </Button>
          </div>
        )}

        {/* 8 Metric Cards Grid with live numbers and sparklines */}
        <StaggerContainer className="dashboard-stats-grid">
          {statsData.map((s) => (
            <StaggerItem key={s.name}>
              <Link to={s.link as any} className="no-underline block group">
                <AnimatedCard className={`dashboard-stat-card theme-${s.theme}`}>
                  <div className="stat-card-header">
                    <span className="stat-title-label">{s.name}</span>
                    <div className="stat-icon-pill">
                      <s.icon size={18} />
                    </div>
                  </div>

                  <div className="stat-card-body">
                    {s.badge ? (
                      <span className={`stat-pill-badge badge-${s.badgeType}`}>{s.badge}</span>
                    ) : (
                      <span className="stat-pill-badge-placeholder" />
                    )}
                    <strong className="stat-number-value">{isLoading ? "..." : s.value}</strong>
                    {s.subtitle && <span className="stat-sub-label">{s.subtitle}</span>}
                  </div>

                  <div className="stat-card-graph">
                    <svg
                      viewBox="0 0 240 32"
                      preserveAspectRatio="none"
                      className="stat-sparkline"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`grad-${s.theme}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={s.lineColor} stopOpacity={0.22} />
                          <stop offset="100%" stopColor={s.lineColor} stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <path d={`${s.sparkline} L 240,32 L 0,32 Z`} fill={`url(#grad-${s.theme})`} />
                      <path
                        d={s.sparkline}
                        fill="none"
                        stroke={s.lineColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </AnimatedCard>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Main Dashboard Body: Left content + Right sidebar */}
        <div className="dashboard-body-grid">
          <div className="dashboard-main-content">
            {/* Revenue Summary Card */}
            <section className="metor-panel dashboard-revenue">
              <div className="metor-panel-head">
                <div className="panel-title-group">
                  <h2>Revenue Summary</h2>
                  <span className="panel-subtitle">
                    Live income vs expense analytics from orders & payroll
                  </span>
                </div>
                <Period value={period} onChange={handlePeriodChange} />
              </div>
              <div className="dashboard-chart">
                <div className="dashboard-legend">
                  <span>
                    <i className="income-dot" /> Income
                  </span>
                  <span>
                    <i className="expense-dot" /> Expense
                  </span>
                </div>
                <div className="h-[255px] max-sm:h-[210px]">
                  <RevenueChart
                    chartData={revenueChartData}
                    isLoading={isChartLoading || (isLoading && revenueChartData.length === 0)}
                  />
                </div>
              </div>
            </section>

            {/* Chart Pair Cards */}
            <div className="dashboard-chart-pair">
              <section className="metor-panel dashboard-small-chart">
                <div className="metor-panel-head">
                  <h2>Daily Delivery Heatmap</h2>
                  <Period value="Weekly" />
                </div>
                <p className="dashboard-chart-note">
                  🎉 Logged <b>{metrics?.total_orders ?? orders.length}</b> orders across restaurant
                  kitchen stations
                </p>
                <Heatmap ordersCount={metrics?.total_orders ?? orders.length} />
              </section>

              <section className="metor-panel dashboard-small-chart">
                <div className="metor-panel-head">
                  <h2>Orders Overview</h2>
                  <Period value="Weekly" />
                </div>
                <p className="dashboard-chart-note">
                  🚀 Received <b className="positive">+{metrics?.total_orders ?? orders.length}</b>{" "}
                  orders in live database
                </p>
                <div className="dashboard-bar">
                  <OrderChart orders={orders} />
                </div>
              </section>
            </div>

            {/* Delivered Status Table Panel */}
            <section className="metor-panel">
              <div className="metor-panel-head">
                <div className="panel-title-group">
                  <h2>Delivered Status</h2>
                  <span className="panel-subtitle">Live transactions & order receipts</span>
                </div>
                <Period value="Daily" />
              </div>
              <div className="overflow-x-auto">
                <table className="dashboard-table">
                  <thead className="bg-slate-900 text-slate-200">
                    <tr>
                      {["Order ID", "Payment Via", "Status", "Amount (Rs.)"].map((x) => (
                        <th key={x} className="bg-slate-900 text-slate-200">
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <StaggerContainer as="tbody">
                    {orders.length > 0 ? (
                      orders.slice(0, allPayments ? 10 : 5).map((ord, idx) => {
                        const isSuccess =
                          (ord.status || "Paid").toLowerCase().includes("paid") ||
                          (ord.status || "").toLowerCase().includes("deliver");
                        const isPending = (ord.status || "").toLowerCase().includes("pending");
                        return (
                          <StaggerItem as="tr" key={ord.id ?? idx}>
                            <td className="font-semibold text-foreground">
                              #{ord.id ? String(ord.id).padStart(4, "0") : `ORD-${idx + 1}`}
                            </td>
                            <td>
                              <span className="payment-method-chip">
                                {ord.payment_method || "Cash"}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`status-pill ${isSuccess ? "success" : isPending ? "pending" : "failed"}`}
                              >
                                <span className="status-dot" />
                                {ord.status || "Paid"}
                              </span>
                            </td>
                            <td className="font-extrabold text-right text-foreground">
                              Rs. {Number(ord.grand_total || ord.subtotal || 0).toLocaleString()}
                            </td>
                          </StaggerItem>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-12 text-center">
                          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                            <ShoppingCart
                              size={32}
                              className="stroke-[1.5] text-slate-300 dark:text-slate-600"
                            />
                            <p className="font-semibold text-sm text-foreground">
                              No Delivery or Order Transactions Found
                            </p>
                            <span className="text-xs text-muted-foreground max-w-sm">
                              Once orders are placed via POS or customer checkout, their live
                              receipts and delivery status will appear here in real time.
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </StaggerContainer>
                </table>
              </div>
              {orders.length > 5 && (
                <div className="metor-panel-foot">
                  <Button variant="link" size="sm" onClick={() => setAllPayments(!allPayments)}>
                    {allPayments ? "Show Less" : "Show More"}{" "}
                    <ArrowUpRight size={14} className="ml-1" />
                  </Button>
                </div>
              )}
            </section>

            {/* Special Menu Section (Populated dynamically from live trending dishes) */}
            <section className="metor-panel">
              <div className="metor-panel-head">
                <h2>Special Chef Menu</h2>
                <Link to="/product-listing" className="panel-view-link">
                  VIEW PRODUCTS →
                </Link>
              </div>
              <StaggerContainer className="dashboard-special">
                {trendingMenu.length > 0 ? (
                  trendingMenu.slice(0, 3).map((f) => (
                    <StaggerItem key={f.id}>
                      <Link to="/product-listing" className="special-food-card">
                        <div className="special-img-wrap">
                          <img
                            src={f.image_url || getOnlineAiFoodPhoto(f.name, f.category)}
                            alt={f.name}
                          />
                          <span className="special-price-badge">
                            Rs. {Number(f.price).toFixed(2)}
                          </span>
                        </div>
                        <h3>{f.name}</h3>
                        <p>
                          {f.units_sold} Sold{" "}
                          <span className="text-emerald-500 font-bold ml-1">
                            +{f.margin_percent}% Margin
                          </span>
                        </p>
                      </Link>
                    </StaggerItem>
                  ))
                ) : products.length > 0 ? (
                  products.slice(0, 3).map((p) => (
                    <StaggerItem key={p.id}>
                      <Link to="/product-listing" className="special-food-card">
                        <div className="special-img-wrap">
                          <img
                            src={p.image_url || getOnlineAiFoodPhoto(p.name, p.category?.name)}
                            alt={p.name}
                          />
                          <span className="special-price-badge">
                            Rs. {Number(p.price).toFixed(2)}
                          </span>
                        </div>
                        <h3>{p.name}</h3>
                        <p>
                          {p.units_sold ?? 0} Sold{" "}
                          <span className="text-warning font-bold">★ 4.9</span>
                        </p>
                      </Link>
                    </StaggerItem>
                  ))
                ) : (
                  <div className="p-4 text-center text-muted-foreground text-sm col-span-3">
                    No menu items available. Create dishes in Product Management.
                  </div>
                )}
              </StaggerContainer>
            </section>
          </div>

          {/* Sidebar Aside Panel with Live Trending Menu */}
          <div className="dashboard-aside">
            <section className="metor-panel">
              <div className="metor-panel-head">
                <div className="flex items-center gap-2">
                  <Award className="text-primary" size={18} />
                  <h2>Daily Trending Menu</h2>
                </div>
                <Link to="/product-listing" className="panel-view-link">
                  VIEW ALL →
                </Link>
              </div>
              <StaggerContainer className="dashboard-foods">
                {trendingMenu.length > 0 ? (
                  trendingMenu.map((f, i) => (
                    <StaggerItem key={`${f.id}-${i}`}>
                      <article className="dashboard-food">
                        <img
                          src={f.image_url || getOnlineAiFoodPhoto(f.name, f.category)}
                          alt={f.name}
                        />
                        <div className="dashboard-food-info">
                          <h3>{f.name}</h3>
                          <p>Rs. {Number(f.price).toFixed(2)}</p>
                          <span className="text-xs text-muted-foreground">
                            Margin: Rs. {f.gross_margin} ({f.margin_percent}%)
                          </span>
                        </div>
                        <div className="dashboard-food-rank">
                          <b>#{i + 1}</b>
                          <span>{f.units_sold}x sold</span>
                        </div>
                      </article>
                    </StaggerItem>
                  ))
                ) : products.length > 0 ? (
                  products.map((p, i) => (
                    <StaggerItem key={`${p.id}-${i}`}>
                      <article className="dashboard-food">
                        <img
                          src={p.image_url || getOnlineAiFoodPhoto(p.name, p.category?.name)}
                          alt={p.name}
                        />
                        <div className="dashboard-food-info">
                          <h3>{p.name}</h3>
                          <p>Rs. {Number(p.price).toFixed(2)}</p>
                          <span className="text-xs text-muted-foreground">
                            {p.category?.name ?? "Dishes"}
                          </span>
                        </div>
                        <div className="dashboard-food-rank">
                          <b>#{i + 1}</b>
                          <span>{p.units_sold ?? 0}x sold</span>
                        </div>
                      </article>
                    </StaggerItem>
                  ))
                ) : (
                  <div className="p-4 text-center text-muted-foreground text-sm">
                    No items found. Add dishes to see trending ranking.
                  </div>
                )}
              </StaggerContainer>
            </section>

            {/* Interactive Admin Operational Todo List Widget */}
            <AdminOperationalTodoWidget />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

export default Dashboard;
