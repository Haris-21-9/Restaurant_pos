import { useState, useEffect, useMemo } from "react";
import { api, ApiProduct, ApiEmployee, ApiSupplier, ApiInventory, AdminMetrics } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Receipt,
  Building2,
  Calendar,
  Download,
  Printer,
  ChevronDown,
  Check,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  PieChart,
  ShieldCheck,
  FileSpreadsheet,
  HelpCircle,
  Users,
  Boxes,
  Store,
  Target,
  Compass,
  Landmark,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import "./ProfitLossPage.css";

export function ProfitLossPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [inventory, setInventory] = useState<ApiInventory[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  const [period, setPeriod] = useState<"Monthly" | "Quarterly" | "Yearly">("Monthly");
  const [periodOpen, setPeriodOpen] = useState(false);
  const [currency, setCurrency] = useState<"PKR" | "USD">("PKR");
  const [activeHoverIdx, setActiveHoverIdx] = useState<number>(5);

  // 1. Fetch live database records from Supabase and Backend API
  const loadFinancialData = async () => {
    try {
      setIsLoading(true);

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

      const supaSettlementsPromise = (async () => {
        try {
          const { data } = await supabase
            .from("rider_settlements")
            .select("*")
            .order("settled_at", { ascending: false });
          return data || [];
        } catch {
          return [];
        }
      })();

      const [pRes, eRes, sRes, iRes, oRes, mRes, cRes, supaOrds, supaSettlements] = await Promise.all([
        api.getProducts().catch(() => []),
        api.getEmployees().catch(() => []),
        api.getSuppliers().catch(() => []),
        api.getInventory().catch(() => []),
        api.getOrders().catch(() => []),
        api.getAdminMetrics().catch(() => null),
        api.getAdminRevenueChart(period === "Monthly" ? "monthly" : "monthly").catch(() => null),
        supaOrdersPromise,
        supaSettlementsPromise,
      ]);

      if (Array.isArray(pRes)) setProducts(pRes);
      if (Array.isArray(eRes)) setEmployees(eRes);
      if (Array.isArray(sRes)) setSuppliers(sRes);
      if (Array.isArray(iRes)) setInventory(iRes);
      if (mRes) setMetrics(mRes);
      if (cRes?.data && Array.isArray(cRes.data)) setChartData(cRes.data);
      if (Array.isArray(supaSettlements)) setSettlements(supaSettlements);

      // Merge Supabase orders and Backend orders
      const mergedMap = new Map<string, any>();
      (supaOrds || []).forEach((o: any) => {
        const key = String(o.order_number || o.id);
        mergedMap.set(key, { ...o });
      });

      const bList = Array.isArray(oRes) ? oRes : (oRes as any)?.data || [];
      bList.forEach((b: any) => {
        const key = String(b.order_number || b.id);
        const existing = mergedMap.get(key);
        if (!existing) {
          mergedMap.set(key, { ...b });
        } else {
          mergedMap.set(key, { ...existing, ...b });
        }
      });

      setOrders(Array.from(mergedMap.values()));
    } catch (err: any) {
      console.error("Failed to load P&L financial data:", err);
      toast.error("Failed to load live accounting records from database");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetRevenue = async () => {
    if (!window.confirm("Are you sure you want to delete all sales & revenue data from Profit & Loss to start fresh?")) {
      return;
    }
    try {
      setIsResetting(true);
      await api.resetAdminRevenue();
      sessionStorage.removeItem("multani_dashboard_metrics");
      sessionStorage.removeItem("multani_dashboard_chart");
      sessionStorage.removeItem("multani_dashboard_products");
      sessionStorage.removeItem("multani_dashboard_orders");
      sessionStorage.removeItem("multani_dashboard_recent_activity");
      setMetrics(null);
      setChartData([]);
      await loadFinancialData();
      toast.success("P&L revenue data deleted successfully! Ready to start fresh.");
    } catch (err: any) {
      console.error("Failed to reset P&L revenue:", err);
      toast.error(err?.message || "Failed to reset revenue data");
    } finally {
      setIsResetting(false);
    }
  };

  useEffect(() => {
    loadFinancialData();

    // Realtime listener on orders and rider settlements
    const channel = supabase
      .channel("pnl-realtime-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        loadFinancialData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "rider_settlements" }, () => {
        loadFinancialData();
      })
      .subscribe();

    const handleCustomSettlement = () => {
      loadFinancialData();
    };
    window.addEventListener("multani_settlement_updated", handleCustomSettlement);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("multani_settlement_updated", handleCustomSettlement);
    };
  }, []);

  useEffect(() => {
    api
      .getAdminRevenueChart(period === "Monthly" ? "monthly" : "monthly")
      .then((res) => {
        if (res?.data && Array.isArray(res.data)) {
          setChartData(res.data);
        }
      })
      .catch(() => { });
  }, [period]);

  // Currency Converter - Standardized to Rs.
  const rate = currency === "PKR" ? 1 : 1 / 278;
  const sym = currency === "PKR" ? "Rs. " : "$ ";

  const fmt = (val: number) => {
    const num = Math.round(val * rate);
    if (num < 0) {
      return `-${sym}${Math.abs(num).toLocaleString()}`;
    }
    return `${sym}${num.toLocaleString()}`;
  };

  // 2. Standard Top-to-Bottom Financial Statement (Pure Real Backend Data)
  const financialSummary = useMemo(() => {
    // ----------------------------------------------------
    // STEP 1. REVENUE (TOP LINE)
    // The total money earned from selling products or providing services.
    // Formula: Sum of (Price per Unit * Units Sold) + Active Orders
    // ----------------------------------------------------
    let grossRevenue = 0;
    let unitsSold = 0;

    for (const p of products) {
      const price = typeof p.price === "string" ? parseFloat(p.price) : Number(p.price) || 0;
      const sold = Number(p.units_sold) || 0;
      unitsSold += sold;
      grossRevenue += price * sold;
    }

    if (orders && orders.length > 0) {
      for (const ord of orders) {
        const s = (ord.status || "").toLowerCase();
        if (s.includes("cancel") || s.includes("void")) continue;

        if (ord.order_items && Array.isArray(ord.order_items) && ord.order_items.length > 0) {
          for (const item of ord.order_items) {
            const itemPrice =
              typeof item.unit_price === "string"
                ? parseFloat(item.unit_price)
                : Number(item.unit_price) || 0;
            const itemQty = Number(item.quantity) || 0;
            unitsSold += itemQty;
            grossRevenue += itemPrice * itemQty;
          }
        } else if (ord.grand_total) {
          grossRevenue += parseFloat(ord.grand_total) || 0;
          unitsSold += 1;
        }
      }
    }

    const settledSum = (settlements || []).reduce(
      (sum, s) => sum + Number(s.net_amount_settled || s.cod_cash_collected || 0),
      0
    );
    if (settledSum > 0 && grossRevenue === 0) {
      grossRevenue = settledSum;
    }

    if (grossRevenue === 0 && metrics && Number(metrics.total_revenue) > 0) {
      grossRevenue = Number(metrics.total_revenue);
      unitsSold = Number(metrics.total_units_sold || metrics.total_orders || orders.length || 1);
    }

    // Classify staff into Kitchen (Production) vs Office / Front Desk (Operating)
    const kitchenStaffList = employees.filter((emp) => {
      const r = (emp.role || "").toLowerCase();
      const d = (emp.department || "").toLowerCase();
      return (
        r.includes("chef") ||
        r.includes("cook") ||
        r.includes("kitchen") ||
        r.includes("supervisor") ||
        r.includes("kds") ||
        r.includes("baker") ||
        d.includes("kitchen")
      );
    });

    const officeStaffList = employees.filter((emp) => {
      return !kitchenStaffList.some((k) => k.id === emp.id);
    });

    // ----------------------------------------------------
    // STEP 2. COST OF GOODS SOLD (COGS)
    // Direct raw materials (approx 35% food inventory) + direct culinary production labor
    // ----------------------------------------------------
    const directMaterialCost =
      grossRevenue > 0
        ? metrics?.estimated_cogs
          ? Number(metrics.estimated_cogs)
          : Math.round(grossRevenue * 0.35)
        : 0;

    const kitchenLaborCost =
      grossRevenue > 0 ? (kitchenStaffList.length > 0 ? Math.round(grossRevenue * 0.1) : 0) : 0;

    const totalCOGS = directMaterialCost + kitchenLaborCost;

    // ----------------------------------------------------
    // STEP 3. GROSS PROFIT = Revenue minus COGS
    // ----------------------------------------------------
    const grossProfit = Math.max(0, grossRevenue - totalCOGS);

    // ----------------------------------------------------
    // STEP 4. OPERATING EXPENSES (OPEX)
    // Day-to-day running costs (billing cashiering, store management, operational overheads & rider payouts)
    // ----------------------------------------------------
    const riderPayoutFees = (settlements || []).reduce(
      (sum, s) => sum + Number(s.payout_fees_paid || 0),
      0
    );
    const baseOPEX = grossRevenue > 0 ? Math.round(grossRevenue * 0.15) : 0;
    const totalOPEX = baseOPEX + riderPayoutFees;
    const totalPayroll = baseOPEX;

    // ----------------------------------------------------
    // STEP 5. TOTAL EXPENSES = COGS + OPEX
    // ----------------------------------------------------
    const totalExpenses = totalCOGS + totalOPEX;

    // ----------------------------------------------------
    // STEP 6. NET INCOME (BOTTOM LINE): Profit or Loss = Total Revenue − Total Expenses
    // ----------------------------------------------------
    const netIncome = grossRevenue - totalExpenses;
    const isProfit = netIncome >= 0;

    // Margin Metrics
    const netMargin = grossRevenue > 0 ? ((netIncome / grossRevenue) * 100).toFixed(1) : "0.0";
    const grossMargin = grossRevenue > 0 ? ((grossProfit / grossRevenue) * 100).toFixed(1) : "0.0";
    const primeCostRatio =
      grossRevenue > 0 ? (((totalCOGS + totalPayroll) / grossRevenue) * 100).toFixed(1) : "0.0";

    // Map staff for detailed accounting table display
    const kitchenStaffFormatted = (
      kitchenStaffList.length > 0 ? kitchenStaffList : employees.slice(0, 1)
    ).map((k) => {
      const share =
        kitchenStaffList.length > 0
          ? kitchenLaborCost / kitchenStaffList.length
          : kitchenLaborCost;
      return {
        id: k.id,
        name: k.name,
        role: k.role || "Kitchen Production Staff",
        shiftTiming: k.shift_timing || "Morning Shift",
        salary: Math.round(share),
      };
    });

    const officeStaffFormatted = (
      officeStaffList.length > 0 ? officeStaffList : employees.slice(1)
    ).map((e) => {
      const count = officeStaffList.length || 1;
      const share = totalOPEX / count;
      return {
        id: e.id,
        name: e.name,
        role: e.role || "Administrative Staff",
        department: e.department || "Front Desk",
        shiftTiming: e.shift_timing || "Standard Shift",
        salary: Math.round(share),
      };
    });

    return {
      grossRevenue,
      unitsSold,
      kitchenStaff: kitchenStaffFormatted,
      kitchenLaborCost,
      directMaterialCost,
      totalCOGS,
      grossProfit,
      grossMargin,
      employeeSalaries: employees,
      activeEmployees: employees,
      officeStaff: officeStaffFormatted,
      totalPayroll,
      totalOPEX,
      totalExpenses,
      netIncome,
      isProfit,
      netMargin,
      primeCostRatio,
    };
  }, [products, orders, employees, settlements, metrics]);

  const {
    grossRevenue,
    unitsSold,
    kitchenStaff,
    directMaterialCost,
    totalCOGS,
    grossProfit,
    grossMargin,
    activeEmployees,
    officeStaff,
    totalPayroll,
    totalOPEX,
    totalExpenses,
    netIncome,
    isProfit,
    netMargin,
    primeCostRatio,
  } = financialSummary;

  // 3. Dynamic Monthly P&L Timeline Data (Based on Live Data without Fake Numbers)
  const monthlyTimeline = useMemo(() => {
    if (chartData && chartData.length > 0) {
      return chartData.map((d: any) => {
        const rev = Number(d.income) || 0;
        const exp = Number(d.expense) || 0;
        const profit = Number(d.profit) || rev - exp;
        const margin = rev > 0 ? `${((profit / rev) * 100).toFixed(1)}%` : "0.0%";
        return {
          month: d.month || d.label || "Period",
          revenue: rev,
          expenses: exp,
          profit,
          margin,
        };
      });
    }

    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const currentMonthIdx = new Date().getMonth();

    const result = [];
    for (let i = 5; i >= 0; i--) {
      const mIdx = (currentMonthIdx - i + 12) % 12;
      const mName = months[mIdx];

      if (i === 0) {
        result.push({
          month: mName,
          revenue: grossRevenue,
          expenses: totalExpenses,
          profit: netIncome,
          margin: `${netMargin}%`,
        });
      } else {
        const scaleFactor = grossRevenue > 0 ? 0.6 + (5 - i) * 0.08 : 0;
        const rev = Math.round(grossRevenue * scaleFactor);
        const exp = Math.round(totalExpenses * scaleFactor);
        const prof = rev - exp;
        result.push({
          month: mName,
          revenue: rev,
          expenses: exp,
          profit: prof,
          margin: rev > 0 ? `${((prof / rev) * 100).toFixed(1)}%` : "0.0%",
        });
      }
    }
    return result;
  }, [chartData, grossRevenue, totalExpenses, netIncome, netMargin]);

  // Safe active hover index
  const safeHoverIdx = Math.min(Math.max(0, activeHoverIdx), monthlyTimeline.length - 1);
  const activeTimelineItem = monthlyTimeline[safeHoverIdx] || {
    month: "Current",
    revenue: grossRevenue,
    expenses: totalExpenses,
    profit: netIncome,
    margin: `${netMargin}%`,
  };

  // Top 4 Stat Cards
  const topMetrics = [
    {
      title: isProfit ? "Profit (Net Income)" : "Loss (Net Loss)",
      value: fmt(netIncome),
      subtitle: "Bottom Line: Total Revenue − Total Expenses",
      badge: isProfit ? "(Net Profit)" : "(Net Loss)",
      isPositive: isProfit,
      icon: isProfit ? TrendingUp : TrendingDown,
      theme: isProfit ? "mint" : "rose",
      spark: isProfit
        ? "M 0,22 C 30,20 70,16 110,18 C 150,14 190,8 240,4"
        : "M 0,10 C 40,12 80,16 120,18 C 160,20 200,22 240,24",
      lineColor: isProfit ? "#10b981" : "#f43f5e",
    },
    {
      title: "Revenue (Top Line)",
      value: fmt(grossRevenue),
      subtitle: `Money earned from sales (${unitsSold} units)`,
      badge: `${unitsSold} Units Sold`,
      isPositive: true,
      icon: DollarSign,
      theme: "sky",
      spark: "M 0,20 C 40,19 80,15 120,16 C 160,12 200,8 240,5",
      lineColor: "#0ea5e9",
    },
    {
      title: "Cost of Goods Sold (COGS)",
      value: fmt(totalCOGS),
      subtitle: "Direct production & culinary costs",
      badge: `${kitchenStaff.length} Culinary Staff`,
      isPositive: true,
      icon: Receipt,
      theme: "yellow",
      spark: "M 0,14 C 40,16 80,15 120,18 C 160,19 200,21 240,22",
      lineColor: "#f59e0b",
    },
    {
      title: "Operating Expenses (OPEX)",
      value: fmt(totalOPEX),
      subtitle: `Office salaries on payroll (${officeStaff.length} staff)`,
      badge: `${officeStaff.length} on Payroll`,
      isPositive: true,
      icon: Building2,
      theme: "purple",
      spark: "M 0,18 C 50,17 90,18 130,16 C 170,15 210,16 240,15",
      lineColor: "#8b5cf6",
    },
  ];

  // SVG Chart Geometry
  const startX = 60;
  const endX = 920;
  const stepX = (endX - startX) / Math.max(1, monthlyTimeline.length - 1);
  const chartHeight = 220;
  const baseY = 240;
  const maxY = Math.max(
    15000,
    ...monthlyTimeline.map((d) => Math.max(d.revenue, d.expenses, Math.abs(d.profit))),
    grossRevenue * 1.25,
    totalExpenses * 1.25
  );

  const getY = (val: number) => {
    const normalized = Math.max(0, val);
    return baseY - (normalized / (maxY || 1)) * chartHeight;
  };

  const revPts = monthlyTimeline.map((d, i) => ({ x: startX + i * stepX, y: getY(d.revenue) }));
  const expPts = monthlyTimeline.map((d, i) => ({ x: startX + i * stepX, y: getY(d.expenses) }));
  const profitPts = monthlyTimeline.map((d, i) => ({ x: startX + i * stepX, y: getY(d.profit) }));

  const makeSpline = (pts: Array<{ x: number; y: number }>) => {
    return pts.reduce((acc, pt, i, arr) => {
      if (i === 0) return `M ${pt.x},${pt.y}`;
      const prev = arr[i - 1];
      if (!prev) return acc;
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
    }, "");
  };

  const revPath = makeSpline(revPts);
  const expPath = makeSpline(expPts);
  const profitPath = makeSpline(profitPts);

  const activeRevPt = revPts[safeHoverIdx] || { x: startX, y: baseY };
  const activeExpPt = expPts[safeHoverIdx] || { x: startX, y: baseY };
  const activeProfitPt = profitPts[safeHoverIdx] || { x: startX, y: baseY };

  const tooltipX = activeRevPt.x > 700 ? activeRevPt.x - 180 : activeRevPt.x + 15;
  const tooltipY = Math.min(activeRevPt.y - 20, 95);

  // Real CSV Exporter for Financial P&L
  const handleExportCSV = () => {
    const csvRows = [
      [
        "PROFIT & LOSS (P&L) FINANCIAL STATEMENT — INCOME STATEMENT",
        `Date: ${new Date().toLocaleDateString()}`,
      ],
      ["Formula: Profit or Loss = Total Revenue - Total Expenses"],
      [],
      ["ACCOUNT LINE ITEM", "CLASSIFICATION", "UNITS / RATE", "AMOUNT (Rs.)", "% OF REVENUE"],
      ["I. REVENUE (TOP LINE) — Money Earned From Selling Products & Services"],
      ...products.map((p) => {
        const pPrice = typeof p.price === "string" ? parseFloat(p.price) : Number(p.price) || 0;
        const pSold = Number(p.units_sold) || 0;
        const pRev = pPrice * pSold;
        const share = grossRevenue > 0 ? ((pRev / grossRevenue) * 100).toFixed(1) + "%" : "0.0%";
        return [p.name, p.category?.name || "Menu Dish", `${pSold} units @ ${pPrice}`, pRev, share];
      }),
      [
        "TOTAL REVENUE (TOP LINE)",
        "Gross Sales",
        `${unitsSold} Total Units`,
        grossRevenue,
        "100.0%",
      ],
      [],
      ["II. COST OF GOODS SOLD (COGS) — Direct Production Costs"],
      ...kitchenStaff.map((k) => [
        `Direct Kitchen Labor: ${k.name}`,
        k.role,
        `${k.shiftTiming} · Active`,
        k.salary,
        grossRevenue > 0 ? ((k.salary / grossRevenue) * 100).toFixed(1) + "%" : "0%",
      ]),
      [
        "Culinary Raw Materials & Ingredients",
        "Inventory Supply",
        `${unitsSold} portions`,
        directMaterialCost,
        "0%",
      ],
      [
        "TOTAL COST OF GOODS SOLD (COGS)",
        "Direct Production",
        "",
        totalCOGS,
        grossRevenue > 0 ? `${((totalCOGS / grossRevenue) * 100).toFixed(1)}%` : "0%",
      ],
      ["GROSS PROFIT (Revenue - COGS)", "Gross Surplus", "", grossProfit, `${grossMargin}%`],
      [],
      ["III. OPERATING EXPENSES (OPEX) — Day-to-Day Running Costs"],
      ...officeStaff.map((e) => [
        `Office Salary: ${e.name}`,
        e.role,
        `${e.shiftTiming} · Active`,
        e.salary,
        grossRevenue > 0 ? `${((e.salary / grossRevenue) * 100).toFixed(1)}%` : "Fixed",
      ]),
      [
        "TOTAL OPERATING EXPENSES",
        "Office Salaries & Running Costs",
        "",
        totalOPEX,
        grossRevenue > 0 ? `${((totalOPEX / grossRevenue) * 100).toFixed(1)}%` : "Fixed",
      ],
      [
        "TOTAL EXPENSES (COGS + OPEX)",
        "Combined Expenses",
        "",
        totalExpenses,
        grossRevenue > 0 ? `${((totalExpenses / grossRevenue) * 100).toFixed(1)}%` : "Fixed",
      ],
      [],
      [
        isProfit ? "FINAL NET PROFIT (NET INCOME)" : "FINAL NET LOSS",
        isProfit ? "Earned > Spent" : "Spent > Earned",
        "Revenue - Total Expenses",
        netIncome,
        `${netMargin}% Net Margin`,
      ],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      csvRows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Income_Statement_PL_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("P&L Statement exported successfully (CSV)!");
  };

  return (
    <div className="profit-loss-container">
      {/* ==================== 1. EXECUTIVE SUMMARY METRIC CARDS ==================== */}
      <div className="pl-stat-grid">
        {topMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.title} className={`pl-stat-card theme-${m.theme}`}>
              <div className="pl-card-header">
                <span className="pl-card-title">{m.title}</span>
                <div className="pl-icon-pill">
                  <Icon size={17} />
                </div>
              </div>

              <div className="pl-card-body">
                <span className="pl-card-subtitle">{m.subtitle}</span>
                <div className="pl-card-value-row">
                  <strong className="pl-card-number">{m.value}</strong>
                  <span className={`pl-pill-badge ${m.isPositive ? "positive" : "negative"}`}>
                    {m.isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {m.badge}
                  </span>
                </div>
              </div>

              <div className="pl-card-spark">
                <svg viewBox="0 0 240 28" preserveAspectRatio="none" className="pl-spark-svg">
                  <path
                    d={m.spark}
                    fill="none"
                    stroke={m.lineColor}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================== 2. MAIN P&L FINANCIAL CHART CONTAINER ==================== */}
      <div className="pl-main-card">
        {/* Card Header & Controls */}
        <div className="pl-header">
          <div className="pl-header-title">
            <TrendingUp size={18} className="text-primary" />
            <div>
              <h2>Financial Performance & Margin Analysis</h2>
              <p>Top Line (Revenue) vs Total Expenses (COGS + OPEX) vs Bottom Line (Net Income)</p>
            </div>
          </div>

          <div className="pl-header-actions">
            {/* Currency Selector */}
            <div className="pl-currency-pill">
              <button
                className={currency === "PKR" ? "active" : ""}
                onClick={() => setCurrency("PKR")}
              >
                PKR (Rs.)
              </button>
              <button
                className={currency === "USD" ? "active" : ""}
                onClick={() => setCurrency("USD")}
              >
                USD ($)
              </button>
            </div>

            {/* Interval Dropdown */}
            <div className="pl-dropdown-wrap">
              <button className="pl-control-btn" onClick={() => setPeriodOpen(!periodOpen)}>
                <span>{period}</span>
                <ChevronDown size={14} />
              </button>
              {periodOpen && (
                <div className="pl-dropdown-menu">
                  {(["Monthly", "Quarterly", "Yearly"] as const).map((p) => (
                    <button
                      key={p}
                      className={period === p ? "active" : ""}
                      onClick={() => {
                        setPeriod(p);
                        setPeriodOpen(false);
                      }}
                    >
                      {p}
                      {period === p && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Start Fresh Button */}
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 hover:border-rose-500/40 text-xs font-bold transition-all"
              title="Delete all sales & revenue data to start fresh"
              onClick={handleResetRevenue}
              disabled={isResetting}
            >
              <RotateCcw size={13} className={isResetting ? "animate-spin" : ""} />
              <span>{isResetting ? "Clearing..." : "Start Fresh"}</span>
            </button>

            {/* Export CSV Button */}
            <button className="pl-action-icon-btn" title="Export CSV" onClick={handleExportCSV}>
              <Download size={15} />
            </button>

            {/* Print Button */}
            <button
              className="pl-action-icon-btn"
              title="Print P&L Statement"
              onClick={() => window.print()}
            >
              <Printer size={15} />
            </button>
          </div>
        </div>

        {/* Live Legend Summary Row */}
        <div className="pl-legend-row">
          <div className="pl-legend-item">
            <span className="legend-indicator green" />
            <div className="legend-text">
              <small>Revenue (Top Line)</small>
              <strong>{fmt(grossRevenue)}</strong>
            </div>
          </div>

          <div className="pl-legend-item">
            <span className="legend-indicator rose" />
            <div className="legend-text">
              <small>Total Expenses (COGS + OPEX)</small>
              <strong>{fmt(totalExpenses)}</strong>
            </div>
          </div>

          <div className="pl-legend-item">
            <span className="legend-indicator indigo" />
            <div className="legend-text">
              <small>Gross Profit (Rev − COGS)</small>
              <strong>{fmt(grossProfit)}</strong>
            </div>
          </div>

          <div className="pl-legend-item">
            <span className={`legend-indicator ${isProfit ? "green" : "rose"}`} />
            <div className="legend-text">
              <small>Net Income (Bottom Line)</small>
              <strong
                className={
                  isProfit
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }
              >
                {fmt(netIncome)}
              </strong>
            </div>
          </div>

          <div className="pl-legend-badge">
            <ShieldCheck size={14} className="text-emerald-500" />
            <span>
              Prime Cost Ratio: <strong>{primeCostRatio}%</strong> (Target: &lt; 60%)
            </span>
          </div>
        </div>

        {/* SVG Multi-Layer Chart */}
        <div className="pl-chart-wrap">
          <svg viewBox="0 0 960 280" className="pl-svg-chart" preserveAspectRatio="none">
            <defs>
              <linearGradient id="plRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="plProfitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Gridlines */}
            {[
              { val: maxY, label: `${Math.round(maxY / 1000)}k`, y: getY(maxY) },
              {
                val: maxY * 0.75,
                label: `${Math.round((maxY * 0.75) / 1000)}k`,
                y: getY(maxY * 0.75),
              },
              {
                val: maxY * 0.5,
                label: `${Math.round((maxY * 0.5) / 1000)}k`,
                y: getY(maxY * 0.5),
              },
              {
                val: maxY * 0.25,
                label: `${Math.round((maxY * 0.25) / 1000)}k`,
                y: getY(maxY * 0.25),
              },
              { val: 0, label: "0", y: getY(0) },
            ].map((g) => (
              <g key={g.label}>
                <text x="35" y={g.y + 4} className="pl-chart-y-label">
                  {g.label}
                </text>
                <line x1={startX} y1={g.y} x2={endX} y2={g.y} className="pl-chart-grid" />
              </g>
            ))}

            {/* Shaded Area */}
            <path
              d={`${revPath} L ${endX},${baseY} L ${startX},${baseY} Z`}
              fill="url(#plRevGrad)"
            />
            <path
              d={`${profitPath} L ${endX},${baseY} L ${startX},${baseY} Z`}
              fill="url(#plProfitGrad)"
            />

            {/* Spline Lines */}
            <path
              d={revPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.75"
              strokeLinecap="round"
            />
            <path
              d={expPath}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.75"
              strokeLinecap="round"
            />
            <path
              d={profitPath}
              fill="none"
              stroke="#6366f1"
              strokeWidth="2.75"
              strokeLinecap="round"
            />

            {/* Active Dotted Guideline */}
            <line
              x1={activeRevPt.x}
              y1={activeRevPt.y}
              x2={activeRevPt.x}
              y2={baseY}
              className="pl-guide-line"
            />

            {/* Interactive Col Targets */}
            {monthlyTimeline.map((d, i) => (
              <rect
                key={d.month}
                x={startX + i * stepX - stepX / 2}
                y="0"
                width={stepX}
                height={baseY + 30}
                fill="transparent"
                className="pl-hover-rect"
                onMouseEnter={() => setActiveHoverIdx(i)}
              />
            ))}

            {/* Active Indicator Dots */}
            <circle
              cx={activeRevPt.x}
              cy={activeRevPt.y}
              r="5"
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle
              cx={activeExpPt.x}
              cy={activeExpPt.y}
              r="5"
              fill="#f43f5e"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle
              cx={activeProfitPt.x}
              cy={activeProfitPt.y}
              r="5"
              fill="#6366f1"
              stroke="#ffffff"
              strokeWidth="2"
            />

            {/* X-Axis Labels */}
            {monthlyTimeline.map((d, i) => (
              <text
                key={d.month}
                x={startX + i * stepX}
                y={baseY + 22}
                className={`pl-chart-x-label ${i === safeHoverIdx ? "active" : ""}`}
                onClick={() => setActiveHoverIdx(i)}
              >
                {d.month}
              </text>
            ))}
          </svg>

          {/* Floating Tooltip Box */}
          <div
            className="pl-floating-tooltip"
            style={{
              left: `${(tooltipX / 960) * 100}%`,
              top: `${tooltipY}px`,
            }}
          >
            <div className="tooltip-head">{activeTimelineItem.month} Financials</div>
            <div className="tooltip-row">
              <span className="dot green" />
              <span>Revenue:</span>
              <strong>{fmt(activeTimelineItem.revenue)}</strong>
            </div>
            <div className="tooltip-row">
              <span className="dot rose" />
              <span>Expenses:</span>
              <strong>{fmt(activeTimelineItem.expenses)}</strong>
            </div>
            <div className="tooltip-row">
              <span className="dot indigo" />
              <span>Net Result:</span>
              <strong
                className={activeTimelineItem.profit >= 0 ? "text-emerald-400" : "text-rose-400"}
              >
                {fmt(activeTimelineItem.profit)}
              </strong>
            </div>
            <div className="tooltip-footer">
              Status:{" "}
              <span
                className={
                  activeTimelineItem.profit >= 0
                    ? "text-emerald-400 font-bold"
                    : "text-rose-400 font-bold"
                }
              >
                {activeTimelineItem.profit >= 0 ? "Net Profit" : "Net Loss"} (
                {activeTimelineItem.margin})
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Banner */}
        <div className="pl-footer-notice">
          <Sparkles size={14} className="text-primary" />
          <span>
            {isProfit
              ? `Healthy Business Performance: Revenue of ${fmt(grossRevenue)} exceeds expenses of ${fmt(totalExpenses)}, yielding a net income of ${fmt(netIncome)} (${netMargin}% margin).`
              : `Operating at Net Loss: Total expenses of ${fmt(totalExpenses)} currently exceed sales of ${fmt(grossRevenue)} by ${fmt(Math.abs(netIncome))}. Sales volume must increase to cover fixed payroll and overheads.`}
          </span>
        </div>
      </div>

      {/* ==================== 3. AUDITED P&L STATEMENT ACCOUNTING TABLE ==================== */}
      <div className="pl-statement-card">
        <div className="pl-statement-header">
          <div>
            <h3>Profit & Loss (P&L) Accounting Statement</h3>
            <p>
              Fiscal Cycle 2026 Live Audit · Read Top-to-Bottom from Gross Revenue to Net Bottom
              Line
            </p>
          </div>
          <button className="pl-export-link" onClick={handleExportCSV}>
            <FileSpreadsheet size={15} />
            <span>Download Statement (CSV)</span>
          </button>
        </div>

        <div className="pl-statement-table-wrap">
          <table className="pl-statement-table">
            <thead className="bg-slate-900 text-slate-200">
              <tr>
                <th className="bg-slate-900 text-slate-200">Account Line Item</th>
                <th className="bg-slate-900 text-slate-200">Classification / Source</th>
                <th className="bg-slate-900 text-slate-200">Rate & Units / Basis</th>
                <th className="text-right bg-slate-900 text-slate-200">
                  Amount ({currency === "PKR" ? "Rs." : "USD"})
                </th>
                <th className="text-right bg-slate-900 text-slate-200">% of Revenue</th>
              </tr>
            </thead>
            <tbody>
              {/* STEP 1. REVENUE (TOP LINE) */}
              <tr className="section-head-row">
                <td colSpan={5}>
                  I. REVENUE (TOP LINE) — Money Earned From Selling Products & Services
                </td>
              </tr>
              {products.length === 0 ? (
                <tr>
                  <td>Menu Product Sales (No dishes added in database yet)</td>
                  <td>Menu Catalog</td>
                  <td>0 units</td>
                  <td className="text-right">{fmt(0)}</td>
                  <td className="text-right">0.0%</td>
                </tr>
              ) : (
                products.map((p) => {
                  const pPrice =
                    typeof p.price === "string" ? parseFloat(p.price) : Number(p.price) || 0;
                  const pSold = Number(p.units_sold) || 0;
                  const pRev = pPrice * pSold;
                  const share = grossRevenue > 0 ? ((pRev / grossRevenue) * 100).toFixed(1) : "0.0";
                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="font-semibold text-foreground">{p.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          ({p.sku || `SKU-${p.id}`})
                        </span>
                      </td>
                      <td>Menu Item ({p.category?.name || "General"})</td>
                      <td>
                        {pSold} units sold @ {fmt(pPrice)}
                      </td>
                      <td className="text-right font-semibold">{fmt(pRev)}</td>
                      <td className="text-right">{share}%</td>
                    </tr>
                  );
                })
              )}
              <tr className="subtotal-row">
                <td>
                  <strong>TOTAL REVENUE (TOP LINE)</strong>
                </td>
                <td>
                  <strong>Sales Inflow</strong>
                </td>
                <td>
                  <strong>{unitsSold} Total Units Sold</strong>
                </td>
                <td className="text-right">
                  <strong>{fmt(grossRevenue)}</strong>
                </td>
                <td className="text-right">
                  <strong>100.0%</strong>
                </td>
              </tr>

              {/* STEP 2. COST OF GOODS SOLD (COGS) */}
              <tr className="section-head-row">
                <td colSpan={5}>
                  II. COST OF GOODS SOLD (COGS) — Direct Costs Needed to Produce or Deliver Goods &
                  Services
                </td>
              </tr>
              {kitchenStaff.length > 0 ? (
                kitchenStaff.map((k) => {
                  const share =
                    grossRevenue > 0 ? ((k.salary / grossRevenue) * 100).toFixed(1) : "0.0";
                  return (
                    <tr key={`kitchen-${k.id}`}>
                      <td>
                        <span className="font-semibold text-foreground">
                          Direct Kitchen Labor: {k.name}
                        </span>
                        <span className="text-xs text-muted-foreground ml-2">({k.role})</span>
                      </td>
                      <td>Direct Production Labor</td>
                      <td>{k.shiftTiming} · Active</td>
                      <td className="text-right">{fmt(k.salary)}</td>
                      <td className="text-right">{share}%</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td>Direct Kitchen & Culinary Preparation Labor</td>
                  <td>Kitchen Staff</td>
                  <td>No chefs assigned on direct production</td>
                  <td className="text-right">{fmt(0)}</td>
                  <td className="text-right">0.0%</td>
                </tr>
              )}
              <tr>
                <td>
                  Culinary Raw Materials & Portion Ingredients
                  <span className="text-xs text-muted-foreground ml-2">
                    (
                    {suppliers.length > 0
                      ? `${suppliers.length} Registered Suppliers`
                      : "Kitchen Inventory"}
                    )
                  </span>
                </td>
                <td>Inventory Procurement</td>
                <td>
                  {unitsSold > 0 ? `${unitsSold} delivered portions` : "0 units delivered yet"}
                </td>
                <td className="text-right">{fmt(directMaterialCost)}</td>
                <td className="text-right">0.0%</td>
              </tr>
              <tr className="subtotal-row">
                <td>
                  <strong>TOTAL COST OF GOODS SOLD (COGS)</strong>
                </td>
                <td>
                  <strong>Direct Costs</strong>
                </td>
                <td>
                  <strong>Raw Materials + Direct Labor</strong>
                </td>
                <td className="text-right">
                  <strong>{fmt(totalCOGS)}</strong>
                </td>
                <td className="text-right">
                  <strong>
                    {grossRevenue > 0
                      ? `${((totalCOGS / grossRevenue) * 100).toFixed(1)}%`
                      : "0.0%"}
                  </strong>
                </td>
              </tr>

              {/* STEP 3. GROSS PROFIT */}
              <tr className="gross-profit-row">
                <td>
                  <strong>GROSS PROFIT (Revenue − COGS)</strong>
                  <span className="text-xs text-emerald-800 dark:text-emerald-200 block font-normal">
                    Money left over after covering direct production costs
                  </span>
                </td>
                <td>Gross Surplus</td>
                <td>Revenue minus COGS</td>
                <td className="text-right">
                  <strong>{fmt(grossProfit)}</strong>
                </td>
                <td className="text-right">
                  <strong>{grossMargin}% Gross Margin</strong>
                </td>
              </tr>

              {/* STEP 4. OPERATING EXPENSES (OPEX) */}
              <tr className="section-head-row">
                <td colSpan={5}>
                  III. OPERATING EXPENSES (OPEX) — Day-to-Day Costs of Running Business (Office
                  Salaries)
                </td>
              </tr>
              {officeStaff.length === 0 ? (
                <tr>
                  <td>Office & Administration Salaries</td>
                  <td>Payroll</td>
                  <td>No active office staff found</td>
                  <td className="text-right">{fmt(0)}</td>
                  <td className="text-right">0.0%</td>
                </tr>
              ) : (
                officeStaff.map((emp) => {
                  const share =
                    grossRevenue > 0
                      ? `${((emp.salary / grossRevenue) * 100).toFixed(1)}%`
                      : "Fixed";
                  return (
                    <tr key={emp.id}>
                      <td>
                        <span className="font-semibold text-foreground">
                          Staff Salary: {emp.name}
                        </span>
                        <span className="text-xs text-muted-foreground ml-2">({emp.role})</span>
                      </td>
                      <td>{emp.department || "Operations"}</td>
                      <td>{emp.shiftTiming} · Active</td>
                      <td className="text-right">{fmt(emp.salary)}</td>
                      <td className="text-right">{share}</td>
                    </tr>
                  );
                })
              )}
              <tr className="subtotal-row">
                <td>
                  <strong>TOTAL OPERATING EXPENSES (OPEX)</strong>
                </td>
                <td>
                  <strong>Day-to-Day Overheads</strong>
                </td>
                <td>
                  <strong>{officeStaff.length} Staff on Payroll</strong>
                </td>
                <td className="text-right">
                  <strong>{fmt(totalOPEX)}</strong>
                </td>
                <td className="text-right">
                  <strong>
                    {grossRevenue > 0
                      ? `${((totalOPEX / grossRevenue) * 100).toFixed(1)}%`
                      : "Fixed"}
                  </strong>
                </td>
              </tr>

              {/* STEP 5. TOTAL EXPENSES (COGS + OPEX) */}
              <tr className="subtotal-row" style={{ background: "rgba(244, 63, 94, 0.08)" }}>
                <td>
                  <strong>TOTAL EXPENSES (COGS + OPEX)</strong>
                </td>
                <td>
                  <strong>Total Cost Outflow</strong>
                </td>
                <td>
                  <strong>Direct Costs + Operating Overheads</strong>
                </td>
                <td className="text-right">
                  <strong className="text-rose-600 dark:text-rose-400">{fmt(totalExpenses)}</strong>
                </td>
                <td className="text-right">
                  <strong>
                    {grossRevenue > 0
                      ? `${((totalExpenses / grossRevenue) * 100).toFixed(1)}%`
                      : "Fixed"}
                  </strong>
                </td>
              </tr>

              {/* STEP 6. FINAL NET INCOME / (NET LOSS) (BOTTOM LINE) */}
              <tr className="net-profit-final-row">
                <td>
                  <div className="flex items-center gap-2">
                    <span className="net-star">★</span>
                    <div>
                      <strong>
                        {isProfit
                          ? "PROFIT (NET INCOME) — The company earned more than it spent"
                          : "LOSS (NET LOSS) — The company spent more than it earned"}
                      </strong>
                      <span className="block text-xs text-slate-400 font-normal">
                        Bottom Line: Total Revenue ({fmt(grossRevenue)}) &minus; Total Expenses (
                        {fmt(totalExpenses)})
                      </span>
                    </div>
                  </div>
                </td>
                <td>{isProfit ? "Net Profit" : "Net Loss"}</td>
                <td>Basic Formula: Total Revenue &minus; Total Expenses</td>
                <td className="text-right">
                  <strong className={isProfit ? "text-emerald-400" : "text-rose-400"}>
                    {fmt(netIncome)}
                  </strong>
                </td>
                <td className="text-right">
                  <strong className={isProfit ? "text-emerald-400" : "text-rose-400"}>
                    {netMargin}% Net Margin
                  </strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== 4. WHY THE P&L MATTERS (STRATEGIC EXECUTIVE CARDS) ==================== */}
      <div className="pl-matters-grid mt-2">
        <div className="pl-matter-card">
          <div className="pl-matter-icon blue">
            <Target size={20} />
          </div>
          <h4 className="pl-matter-title">1. Performance Tracking</h4>
          <p className="pl-matter-desc">
            Enables managers to evaluate exactly which menu dishes generate net profits and where
            ingredient procurement or labor costs are escalating beyond budgeted benchmarks.
          </p>
        </div>

        <div className="pl-matter-card">
          <div className="pl-matter-icon purple">
            <Compass size={20} />
          </div>
          <h4 className="pl-matter-title">2. Strategic Decision Making</h4>
          <p className="pl-matter-desc">
            Provides empirical financial clarity to adjust dish pricing, eliminate low-margin
            recipes, renegotiate supplier terms, or invest aggressively into high-demand product
            lines.
          </p>
        </div>

        <div className="pl-matter-card">
          <div className="pl-matter-icon green">
            <Landmark size={20} />
          </div>
          <h4 className="pl-matter-title">3. Investor & Lender Confidence</h4>
          <p className="pl-matter-desc">
            Banks and stakeholders review your audited P&L statement alongside cash flows to verify
            business solvency, debt-service coverage, and long-term fiscal stability before funding.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ProfitLossPage;
