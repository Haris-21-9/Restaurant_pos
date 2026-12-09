import { SalesMetric, RevenueDataPoint, MarketLocation, RecentSaleTransaction } from './types';

export const CORE_SALES_METRICS: SalesMetric[] = [];

export const REVENUE_TREND_DATA: Record<string, RevenueDataPoint[]> = {
  '7d': [],
  '30d': [],
  '90d': [],
  '1y': [],
};

export const MARKET_LOCATIONS: MarketLocation[] = [];

export const RECENT_SALES_DEALS: RecentSaleTransaction[] = [];

export const USER_PROFILE = {
  name: 'Operational User',
  email: 'user@operations.local',
  role: 'Manager',
  avatar: '',
  unreadNotifications: 0,
};
