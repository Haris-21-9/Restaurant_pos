export interface ShoplyticKpi {
  id: string;
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  comparisonText: string;
  sparkline: number[];
  color: string;
}

export interface RevenueChartPoint {
  label: string;
  revenue: number;
  orders: number;
  target: number;
}

export interface CategoryShare {
  name: string;
  percentage: number;
  amount: string;
  color: string;
}

export interface TopProduct {
  id: string;
  rank: number;
  name: string;
  category: string;
  image: string;
  salesCount: number;
  revenue: string;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  rating: number;
}

export interface EcommerceOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerAvatar: string;
  productName: string;
  productImage: string;
  date: string;
  amount: string;
  paymentMethod: string;
  status: 'completed' | 'processing' | 'shipped' | 'cancelled';
}
