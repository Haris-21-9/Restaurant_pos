import {
  ShoplyticKpi,
  RevenueChartPoint,
  CategoryShare,
  TopProduct,
  EcommerceOrder,
} from './types';

export const SHOPLYTIC_KPIS: ShoplyticKpi[] = [];

export const REVENUE_TIMEFRAME_DATA: Record<string, RevenueChartPoint[]> = {
  weekly: [],
  monthly: [],
  quarterly: [],
  yearly: [],
};

export const CATEGORY_SALES_SHARE: CategoryShare[] = [];

export const TOP_SELLING_PRODUCTS: TopProduct[] = [];

export const RECENT_ECOMMERCE_ORDERS: EcommerceOrder[] = [];

export const CURRENT_ADMIN_USER = {
  name: 'User',
  role: 'Manager',
  avatar: '',
  unreadNotificationsCount: 0,
};
