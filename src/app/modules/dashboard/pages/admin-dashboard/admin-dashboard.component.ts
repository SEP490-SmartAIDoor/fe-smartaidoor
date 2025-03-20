import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Chart } from 'chart.js/auto';
import { CounterDirective } from './counter.directive';
import { DashboardService } from 'src/app/core/services/dashboard.service';
import { DailyRevenueDto, DashboardOverviewDto, MonthlyRevenueDto } from 'src/app/core/models/dashboard-overview.dto';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  standalone: true,
  imports: [FormsModule, NgClass, NgIf, ReactiveFormsModule, DatePipe, NgFor, CounterDirective, CommonModule],
})
export class AdminDashboardComponent implements OnInit {
  isDataReady = false;
  isLoading = true;
  revenueView = 'weekly';
  Math = Math;
  private monthlyChart: Chart | null = null;
  private weeklyChart: Chart | null = null;
  distinctYears: string[] = [];
  selectedYear: string = new Date().getFullYear().toString();

  dashboardData: DashboardOverviewDto = {
    monthlyRevenue: [],
    dailyRevenue: [],
    activeOrganizations: 0,
    totalDevices: 0,
    assignedDevices: 0,
    totalCompanies: 0,
    subscriptionPurchasePercentages: [],
    recentOrders: [],
    weeklyRevenue: [],
  };

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    // Gọi API lấy dữ liệu dashboard
    this.dashboardService.getDashboardOverview().subscribe(
      (res) => {
        setTimeout(() => {
          // Giả sử API trả về đúng cấu trúc DashboardOverviewDto
          this.dashboardData = res.data;
          this.isDataReady = true;
          this.distinctYears = [...new Set(this.dashboardData.monthlyRevenue.map((item) => item.year.toString()))];
          if (!this.distinctYears.includes(this.selectedYear)) {
            this.selectedYear = this.distinctYears[0];
          }
          setTimeout(() => {
            this.initSubscriptionChart();
            this.initRevenueMonthChart();
            this.initWeeklyRevenueChart();
          }, 500);
          this.isLoading = false;
        }, 1000);
      },
      (error) => {
        console.error(error);
        this.isLoading = false;
      },
    );
  }
  get latestDailyRevenue(): DailyRevenueDto {
    return this.dashboardData.dailyRevenue.length
      ? this.dashboardData.dailyRevenue[this.dashboardData.dailyRevenue.length - 1]
      : { date: new Date(), totalRevenue: 0, changePercent: 0 };
  }
  get latestMonthlyRevenue(): MonthlyRevenueDto {
    return this.dashboardData.monthlyRevenue && this.dashboardData.monthlyRevenue.length
      ? this.dashboardData.monthlyRevenue[this.dashboardData.monthlyRevenue.length - 1]
      : { month: 0, year: 0, totalRevenue: 0 };
  }
  rootStyles = getComputedStyle(document.documentElement);
  foregroundColor = this.rootStyles.getPropertyValue('--foreground').trim();
  backgroundColor = this.rootStyles.getPropertyValue('--background').trim();
  foreground = `hsl(${this.foregroundColor})`;
  background = `hsl(${this.backgroundColor})`;

  initSubscriptionChart(): void {
    const ctx = document.getElementById('subscriptionChart') as HTMLCanvasElement;
    if (ctx) {
      new Chart(ctx, {
        type: 'pie',
        data: {
          labels: this.dashboardData.subscriptionPurchasePercentages.map((item) => item.subscriptionName),
          datasets: [
            {
              data: this.dashboardData.subscriptionPurchasePercentages.map((item) => item.purchasePercentage),
              backgroundColor: [
                'rgba(80, 114, 242, 0.8)',
                'rgba(241, 97, 126, 0.8)',
                'rgba(255, 197, 0, 0.8)',
                'rgba(105, 219, 124, 0.8)',
                'rgba(159, 128, 244, 0.8)',
              ],
              borderColor: [
                'rgba(80, 114, 242, 1)',
                'rgba(241, 97, 126, 1)',
                'rgba(255, 197, 0, 1)',
                'rgba(105, 219, 124, 1)',
                'rgba(159, 128, 244, 1)',
              ],
              borderWidth: 1,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { padding: 20, usePointStyle: true, pointStyle: 'circle' },
            },
            tooltip: {
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              titleColor: '#333',
              bodyColor: '#666',
              borderColor: '#ddd',
              borderWidth: 1,
              padding: 12,
              displayColors: true,
              usePointStyle: true,
              callbacks: {
                label: function (context): string {
                  const label = context.label || '';
                  const value = context.raw as number;
                  return `${label}: ${value.toFixed(1)}%`;
                },
              },
            },
          },
          cutout: '60%',
          animation: { animateScale: true, animateRotate: true },
        },
      });
    }
  }

  initRevenueMonthChart(): void {
    const ctx = document.getElementById('monthlyRevenueChart') as HTMLCanvasElement;
    if (!ctx) return;

    // Nếu đã có chart cũ, hủy nó (tránh lỗi "Canvas is already in use")
    if (this.monthlyChart) {
      this.monthlyChart.destroy();
    }
    const monthlyData = this.dashboardData.monthlyRevenue.filter((item) => item.year.toString() === this.selectedYear);

    console.log('selectedYear =', this.selectedYear, 'monthlyData =', monthlyData);
    const labels = monthlyData.map((item) => `Tháng ${item.month}`);
    const data = monthlyData.map((item) => item.totalRevenue);
    this.monthlyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `Doanh thu năm ${this.selectedYear}`,
            data,
            fill: true,
            backgroundColor: 'rgba(80, 114, 242, 0.1)',
            borderColor: 'rgb(80, 114, 242)',
            tension: 0.4,
            borderWidth: 2,
            pointBackgroundColor: 'rgb(80, 114, 242)',
            pointBorderColor: '#fff',
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: false,
            grid: { display: true, color: 'rgba(0, 0, 0, 0.05)' },
            ticks: {
              color: this.foreground,
              callback: (value: number | string): string => {
                return new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                  maximumFractionDigits: 0,
                }).format(value as number);
              },
            },
          },
          x: { grid: { display: false }, ticks: { color: this.foreground } },
        },
        plugins: {
          legend: {
            labels: {
              color: this.foreground,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            titleColor: '#333',
            bodyColor: '#666',
            borderColor: '#ddd',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context): string => {
                const value = context.raw as number;
                return new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                  maximumFractionDigits: 0,
                }).format(value);
              },
            },
          },
        },
        animation: { duration: 2000, easing: 'easeOutQuart' },
      },
    });
  }

  initWeeklyRevenueChart(): void {
    const ctx = document.getElementById('weeklyRevenueChart') as HTMLCanvasElement;
    if (!ctx) return;

    if (this.weeklyChart) {
      this.weeklyChart.destroy();
    }

    this.weeklyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.dashboardData.weeklyRevenue.map((item) => `Tuần ${item.weekNumber}`),
        datasets: [
          {
            label: 'Doanh thu theo tuần',
            data: this.dashboardData.weeklyRevenue.map((item) => item.totalRevenue),
            fill: true,
            backgroundColor: 'rgba(255, 99, 132, 0.2)',
            borderColor: 'rgba(255, 99, 132, 1)',
            tension: 0.4,
            borderWidth: 2,
            pointBackgroundColor: 'rgba(255, 99, 132, 1)',
            pointBorderColor: '#fff',
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            grid: { display: true, color: 'rgba(0, 0, 0, 0.05)' },
            ticks: {
              color: this.foreground,
              callback: (value: number | string): string => {
                return new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                  maximumFractionDigits: 0,
                }).format(value as number);
              },
            },
          },
          x: { grid: { display: false }, ticks: { color: this.foreground } },
        },
        plugins: {
          legend: {
            labels: {
              color: this.foreground,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            titleColor: '#333',
            bodyColor: '#666',
            borderColor: '#ddd',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context): string => {
                const value = context.raw as number;
                return new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                  maximumFractionDigits: 0,
                }).format(value);
              },
            },
          },
        },
        animation: { duration: 2000, easing: 'easeOutQuart' },
      },
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value);
  }

  getDailyRevenueChangeClass(percent: number): string {
    return percent >= 0 ? 'text-green-500' : 'text-red-500';
  }

  getDailyRevenueChangeIcon(percent: number): string {
    return percent >= 0 ? '↑' : '↓';
  }

  getLoadingPlaceholder(): string {
    return '––––––';
  }
}
