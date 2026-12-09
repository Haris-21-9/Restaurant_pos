export interface SalesMetric {
  id: string;
  title: string;
  value: string;
  rawValue: number;
  changePercent: number;
  isPositive: boolean;
  comparisonPeriod: string;
  sparklineData: number[];
  category: 'revenue' | 'retention' | 'conversion' | 'aov';
}

export interface RevenueDataPoint {
  period: string; // e.g. "Mon", "Jan", "Q1"
  dateLabel: string;
  grossSales: number;
  netProfit: number;
  dealsCount: number;
}

export interface MarketLocation {
  id: string;
  country: string;
  region: string;
  code: string;
  revenue: number;
  revenueFormatted: string;
  sharePercent: number;
  growthPercent: number;
}

export type TransactionStatus = 'completed' | 'pending' | 'processing' | 'refunded';

export interface RecentSaleTransaction {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  companyName: string;
  avatar: string;
  productName: string;
  category: string;
  amount: number;
  amountFormatted: string;
  date: string;
  paymentMethod: string;
  status: TransactionStatus;
}

export type TimeRange = '7d' | '30d' | '90d' | '1y';
