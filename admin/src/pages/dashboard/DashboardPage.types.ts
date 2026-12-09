export interface StatItem {
  name: string;
  value: string;
  iconName: string;
}

export interface ChartPeriodProps {
  value?: string;
  onChange?: (v: string) => void;
}

export interface RevenueChartProps {
  period?: string;
}
