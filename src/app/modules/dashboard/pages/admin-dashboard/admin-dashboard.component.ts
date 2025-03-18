import { CommonModule, DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Chart } from 'chart.js/auto';
import { CounterDirective } from './counter.directive';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  standalone: true,
  imports: [FormsModule, NgClass, NgIf, ReactiveFormsModule, DatePipe, NgFor, CounterDirective, CommonModule],
})
export class AdminDashboardComponent implements OnInit {
  isDataReady = false;
  revenueView = 'weekly';

  dashboardData = {
    dailyRevenueDay: [
      { date: '2025-03-15', totalRevenue: 310000 },
      { date: '2025-03-16', totalRevenue: 315000 },
      { date: '2025-03-17', totalRevenue: 320100 },
      { date: '2025-03-18', totalRevenue: 325000 },
      { date: '2025-03-19', totalRevenue: 330000 },
      { date: '2025-03-20', totalRevenue: 335000 },
      { date: '2025-03-21', totalRevenue: 340000 },
    ],
    weeklyRevenue: [
      { week: 'Tuần 1', totalRevenue: 250000 },
      { week: 'Tuần 2', totalRevenue: 270000 },
      { week: 'Tuần 3', totalRevenue: 300000 },
      { week: 'Tuần 4', totalRevenue: 320000 },
    ],
    monthlyRevenue: [
      { year: 2025, month: 1, totalRevenue: 280000 },
      { year: 2025, month: 2, totalRevenue: 305000 },
      { year: 2025, month: 3, totalRevenue: 320100 },
    ],
    dailyRevenue: [
      { date: '2025-03-15T00:00:00', totalRevenue: 310000, changePercent: -2.1 },
      { date: '2025-03-16T00:00:00', totalRevenue: 315000, changePercent: 1.6 },
      { date: '2025-03-17T00:00:00', totalRevenue: 320100, changePercent: 1.6 },
    ],
    activeOrganizations: 1,
    totalDevices: 54,
    assignedDevices: 42,
    totalCompanies: 4,
    subscriptionPurchasePercentages: [
      {
        subscriptionId: '59bc8aad-948c-47c6-871a-aba7c00f27cd',
        subscriptionName: 'Son12345',
        purchaseCount: 1,
        purchasePercentage: 33.33,
      },
      {
        subscriptionId: '997e4d1f-77d9-4f8f-aefe-a4b5c543fd89',
        subscriptionName: 'Son123',
        purchaseCount: 2,
        purchasePercentage: 66.66,
      },
    ],
  };

  dateRange = '01/03/2025 - 17/03/2025';

  themeOptions = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'violet', label: 'Violet' },
    { value: 'blue', label: 'Blue' },
  ];

  selectedTheme = 'light';

  Math = Math;

  isLoading = true;

  ngOnInit(): void {
    setTimeout(() => {
      this.isLoading = false;
      this.isDataReady = true;

      setTimeout(() => {
        this.initSubscriptionChart();
        this.initRevenueMonthChart();
        this.initWeeklyRevenueChart();
        this.initRevenueChart();
      }, 500);
    }, 1000);
  }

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
          plugins: {
            legend: {
              position: 'right',
              labels: {
                padding: 20,
                usePointStyle: true,
                pointStyle: 'circle',
              },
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
          animation: {
            animateScale: true,
            animateRotate: true,
          },
        },
      });
    }
  }

  initRevenueMonthChart(): void {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement;

    if (ctx) {
      new Chart(ctx, {
        type: 'line',
        data: {
          labels: this.dashboardData.monthlyRevenue.map((item) => `Tháng ${item.month}`),
          datasets: [
            {
              label: 'Doanh thu hàng tháng',
              data: this.dashboardData.monthlyRevenue.map((item) => item.totalRevenue),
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
          scales: {
            y: {
              beginAtZero: false,
              grid: {
                display: true,
                color: 'rgba(0, 0, 0, 0.05)',
              },
              ticks: {
                callback: function (value): string {
                  return new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND',
                    maximumFractionDigits: 0,
                  }).format(value as number);
                },
              },
            },
            x: {
              grid: {
                display: false,
              },
            },
          },
          plugins: {
            tooltip: {
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              titleColor: '#333',
              bodyColor: '#666',
              borderColor: '#ddd',
              borderWidth: 1,
              padding: 12,
              callbacks: {
                label: function (context): string {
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
          animation: {
            duration: 2000,
            easing: 'easeOutQuart',
          },
        },
      });
    }
  }

  toggleRevenueView(view: string): void {
    this.revenueView = view;
    this.initRevenueChart();
  }

  initWeeklyRevenueChart(): void {
    const ctx = document.getElementById('weeklyRevenueChart') as HTMLCanvasElement;

    if (ctx) {
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: this.dashboardData.weeklyRevenue.map((item) => item.week),
          datasets: [
            {
              label: 'Doanh thu theo tuần',
              data: this.dashboardData.weeklyRevenue.map((item) => item.totalRevenue),
              backgroundColor: 'rgba(80, 114, 242, 0.7)', // Màu cho các cột
              borderColor: 'rgba(80, 114, 242, 1)',
              borderWidth: 1,
            },
          ],
        },
        options: {
          responsive: true,
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function (value): string {
                  return new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND',
                    maximumFractionDigits: 0,
                  }).format(value as number);
                },
              },
            },
            x: {
              grid: {
                display: false,
              },
            },
          },
          plugins: {
            tooltip: {
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              titleColor: '#333',
              bodyColor: '#666',
              borderColor: '#ddd',
              borderWidth: 1,
              padding: 12,
              callbacks: {
                label: function (context): string {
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
          animation: {
            duration: 2000,
            easing: 'easeOutQuart',
          },
        },
      });
    }
  }
  initRevenueChart(): void {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement;

    if (ctx) {
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels:
            this.revenueView === 'daily'
              ? this.dashboardData.dailyRevenue.map((item) => item.date)
              : this.dashboardData.weeklyRevenue.map((item) => item.week),
          datasets: [
            {
              label: this.revenueView === 'daily' ? 'Doanh thu theo ngày' : 'Doanh thu theo tuần',
              data:
                this.revenueView === 'daily'
                  ? this.dashboardData.dailyRevenue.map((item) => item.totalRevenue)
                  : this.dashboardData.weeklyRevenue.map((item) => item.totalRevenue),
              backgroundColor: 'rgba(80, 114, 242, 0.7)', // Màu cho các cột
              borderColor: 'rgba(80, 114, 242, 1)',
              borderWidth: 1,
            },
          ],
        },
        options: {
          responsive: true,
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function (value): string {
                  return new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND',
                    maximumFractionDigits: 0,
                  }).format(value as number);
                },
              },
            },
            x: {
              grid: {
                display: false,
              },
            },
          },
          plugins: {
            tooltip: {
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              titleColor: '#333',
              bodyColor: '#666',
              borderColor: '#ddd',
              borderWidth: 1,
              padding: 12,
              callbacks: {
                label: function (context): string {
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
          animation: {
            duration: 2000,
            easing: 'easeOutQuart',
          },
        },
      });
    }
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

  changeTheme(theme: string): void {
    this.selectedTheme = theme;
  }

  getLoadingPlaceholder(): string {
    return '––––––';
  }
}
