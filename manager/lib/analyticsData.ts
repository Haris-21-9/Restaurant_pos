import { OrderTicketType, StaffMember } from './types';

export interface HourlySalesPoint {
  hour: string;
  totalSales: number;
  terminal1: number; // Front POS (Dining Room)
  terminal2: number; // Bar & Lounge POS
  terminal3: number; // Takeout & Online POS
  ordersCount: number;
  isPeak?: boolean;
  peakLabel?: string;
}

export interface OrderStatusShare {
  name: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
  avgTime: string;
}

export interface AnalyticsKpi {
  id: string;
  title: string;
  value: string;
  subValue: string;
  change: string;
  isPositive: boolean;
  changeLabel: string;
  sparkline: number[];
  accentColor: 'emerald' | 'amber' | 'sky' | 'indigo';
}

/**
 * Dynamically compute executive KPIs from live floor orders and clocked-in staff
 */
export function computeExecutiveKpis(
  orders: OrderTicketType[] = [],
  staff: StaffMember[] = []
): AnalyticsKpi[] {
  // 1. Total Daily Revenue
  const totalRevenue = orders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
  const revenueFormatted = `Rs. ${Math.round(totalRevenue).toLocaleString('en-US')}`;

  // 2. Average Order Preparation Time (in minutes)
  const ordersWithPrep = orders.filter((o) => typeof o.elapsedMinutes === 'number' && o.elapsedMinutes >= 0);
  const avgPrepMinutes =
    ordersWithPrep.length > 0
      ? (ordersWithPrep.reduce((sum, o) => sum + o.elapsedMinutes, 0) / ordersWithPrep.length).toFixed(1)
      : '0.0';

  // 3. Order Completion Rate
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const completionPercent =
    orders.length > 0
      ? ((completedOrders.length / orders.length) * 100).toFixed(1)
      : '0.0';

  // 4. Total Staff & Active Staff Count (Operational staff, excluding manager accounts)
  const totalStaffCount = staff.length;
  const activeStaffList = staff.filter((s) => s.status === 'active');
  const activeStaffCount = activeStaffList.length;
  const attendancePercent =
    totalStaffCount > 0 ? Math.round((activeStaffCount / totalStaffCount) * 100) : 0;

  return [
    {
      id: 'kpi-revenue',
      title: 'Total Daily Revenue',
      value: revenueFormatted,
      subValue: orders.length > 0 ? `${orders.length} tickets recorded` : '0 tickets recorded',
      change: orders.length > 0 ? 'Live stream' : '0.0%',
      isPositive: true,
      changeLabel: orders.length > 0 ? 'real-time session' : 'no orders',
      sparkline: orders.length > 0 ? [0, totalRevenue * 0.4, totalRevenue * 0.7, totalRevenue] : [0, 0, 0, 0],
      accentColor: 'emerald',
    },
    {
      id: 'kpi-prep-time',
      title: 'Avg Order Prep Time',
      value: `${avgPrepMinutes} min`,
      subValue: 'Target Threshold: < 18 min',
      change: ordersWithPrep.length > 0 ? 'Live average' : '0.0 min',
      isPositive: Number(avgPrepMinutes) <= 18,
      changeLabel: 'operational pace',
      sparkline: ordersWithPrep.length > 0 ? [Number(avgPrepMinutes), Number(avgPrepMinutes)] : [0, 0],
      accentColor: 'sky',
    },
    {
      id: 'kpi-completion-rate',
      title: 'Order Completion Rate',
      value: `${completionPercent}%`,
      subValue: `${completedOrders.length} / ${orders.length} orders fulfilled`,
      change: orders.length > 0 ? 'Live' : '0.0%',
      isPositive: Number(completionPercent) >= 90 || orders.length === 0,
      changeLabel: 'fulfillment rate',
      sparkline: orders.length > 0 ? [0, Number(completionPercent)] : [0, 0],
      accentColor: 'indigo',
    },
    {
      id: 'kpi-active-staff',
      title: 'Total Staff Count',
      value: `${totalStaffCount} Staff`,
      subValue: `${activeStaffCount} active on shift (${totalStaffCount} total registered)`,
      change: `${attendancePercent}%`,
      isPositive: activeStaffCount > 0,
      changeLabel: 'attendance on shift',
      sparkline: [activeStaffCount, totalStaffCount],
      accentColor: 'amber',
    },
  ];
}

/**
 * Operating hours buckets for daily sales trend visualization
 */
const OPERATING_HOURS = [
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
  '09:00 PM',
  '10:00 PM',
];

/**
 * Dynamically group orders into hourly sales buckets
 */
export function computeHourlySalesData(orders: OrderTicketType[] = []): HourlySalesPoint[] {
  // If no orders exist, return clean zero-initialized hours for chart baseline
  if (orders.length === 0) {
    return OPERATING_HOURS.map((hour) => ({
      hour,
      totalSales: 0,
      terminal1: 0,
      terminal2: 0,
      terminal3: 0,
      ordersCount: 0,
      isPeak: false,
    }));
  }

  // Group real orders by created hour
  const hourlyMap: Record<string, { total: number; term1: number; term2: number; term3: number; count: number }> = {};
  OPERATING_HOURS.forEach((h) => {
    hourlyMap[h] = { total: 0, term1: 0, term2: 0, term3: 0, count: 0 };
  });

  orders.forEach((ord) => {
    let hourLabel = '12:00 PM';
    if (ord.createdAt) {
      try {
        const date = new Date(ord.createdAt);
        const hours = date.getHours();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHour = hours % 12 === 0 ? 12 : hours % 12;
        hourLabel = `${formattedHour.toString().padStart(2, '0')}:00 ${ampm}`;
      } catch {
        // fallback to default
      }
    }

    if (!hourlyMap[hourLabel]) {
      hourlyMap[hourLabel] = { total: 0, term1: 0, term2: 0, term3: 0, count: 0 };
    }

    const amount = ord.totalAmount || 0;
    hourlyMap[hourLabel].total += amount;
    hourlyMap[hourLabel].count += 1;

    // Allocate to terminal based on orderType or cashier
    if (ord.orderType === 'Takeout') {
      hourlyMap[hourLabel].term3 += amount;
    } else if (ord.orderType === 'Bar') {
      hourlyMap[hourLabel].term2 += amount;
    } else {
      hourlyMap[hourLabel].term1 += amount;
    }
  });

  // Calculate highest volume hour for peak flag
  let maxSales = 0;
  Object.values(hourlyMap).forEach((val) => {
    if (val.total > maxSales) maxSales = val.total;
  });

  return OPERATING_HOURS.map((hour) => {
    const data = hourlyMap[hour] || { total: 0, term1: 0, term2: 0, term3: 0, count: 0 };
    const isPeak = maxSales > 0 && data.total === maxSales;

    return {
      hour,
      totalSales: Math.round(data.total * 100) / 100,
      terminal1: Math.round(data.term1 * 100) / 100,
      terminal2: Math.round(data.term2 * 100) / 100,
      terminal3: Math.round(data.term3 * 100) / 100,
      ordersCount: data.count,
      isPeak,
      peakLabel: isPeak ? 'Peak Hour' : undefined,
    };
  });
}

/**
 * Dynamically calculate order status distribution from live tickets
 */
export function computeOrderStatusDistribution(orders: OrderTicketType[] = []): OrderStatusShare[] {
  const total = orders.length;
  const completed = orders.filter((o) => o.status === 'completed').length;
  const inPrep = orders.filter((o) => o.status === 'in_prep').length;
  const delayed = orders.filter((o) => o.status === 'delayed' || (o.elapsedMinutes > 20 && o.status !== 'completed')).length;
  const cancelled = orders.filter((o) => o.status === 'cancelled').length;

  const pct = (count: number) => (total > 0 ? Math.round((count / total) * 1000) / 10 : 0);

  // Compute average prep time for in-prep and completed
  const prepOrders = orders.filter((o) => o.status === 'in_prep');
  const avgPrep =
    prepOrders.length > 0
      ? `${(prepOrders.reduce((sum, o) => sum + o.elapsedMinutes, 0) / prepOrders.length).toFixed(1)} min`
      : '0.0 min';

  const completedOrders = orders.filter((o) => o.status === 'completed');
  const avgCompleted =
    completedOrders.length > 0
      ? `${(completedOrders.reduce((sum, o) => sum + o.elapsedMinutes, 0) / completedOrders.length).toFixed(1)} min`
      : '0.0 min';

  return [
    {
      name: 'completed',
      label: 'Completed Orders',
      count: completed,
      percentage: pct(completed),
      color: '#10b981', // emerald-500
      avgTime: avgCompleted,
    },
    {
      name: 'in_prep',
      label: 'In Preparation / KDS',
      count: inPrep,
      percentage: pct(inPrep),
      color: '#38bdf8', // sky-400
      avgTime: avgPrep,
    },
    {
      name: 'delayed',
      label: 'Delayed (> 20 min)',
      count: delayed,
      percentage: pct(delayed),
      color: '#f43f5e', // rose-500
      avgTime: delayed > 0 ? '> 20 min' : '0.0 min',
    },
    {
      name: 'cancelled',
      label: 'Cancelled / Voided',
      count: cancelled,
      percentage: pct(cancelled),
      color: '#64748b', // slate-500
      avgTime: 'N/A',
    },
  ];
}

/**
 * Initial empty constants without any mock/hardcoded numbers
 */
export const EXECUTIVE_KPIS: AnalyticsKpi[] = computeExecutiveKpis([], []);
export const HOURLY_SALES_DATA: HourlySalesPoint[] = computeHourlySalesData([]);
export const ORDER_STATUS_DISTRIBUTION: OrderStatusShare[] = computeOrderStatusDistribution([]);
export const CASHIER_TERMINAL_SUMMARY: Array<{
  id: string;
  name: string;
  cashier: string;
  salesToday: string;
  ordersCount: number;
  status: string;
  avgTicket: string;
}> = [];
