export interface MonthlyRevenueDto {
  year: number;
  month: number;
  totalRevenue: number;
}

export interface DailyRevenueDto {
  date: Date;
  totalRevenue: number;
  changePercent: number;
}

export interface SubscriptionPurchasePercentageDto {
  subscriptionId: string;
  subscriptionName: string;
  purchaseCount: number;
  purchasePercentage: number;
}

export interface WeeklyRevenueDto {
  weekNumber: number;
  totalRevenue: number;
}

export interface OrderDto {
  orderId: string;
  createdDate: Date;
  totalPrice: number;
  orderStatus: string;
  companyName: string;
}

export interface DashboardOverviewDto {
  monthlyRevenue: MonthlyRevenueDto[];
  dailyRevenue: DailyRevenueDto[];
  activeOrganizations: number;
  totalDevices: number;
  assignedDevices: number;
  totalCompanies: number;
  subscriptionPurchasePercentages: SubscriptionPurchasePercentageDto[];
  weeklyRevenue: WeeklyRevenueDto[];
  recentOrders: OrderDto[];
}
