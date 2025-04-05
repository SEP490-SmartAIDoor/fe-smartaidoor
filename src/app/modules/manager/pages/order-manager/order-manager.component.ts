import { Component, LOCALE_ID, OnInit } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { OrderService } from 'src/app/core/services/order.service';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule, SvgHttpLoader, SvgIconRegistryService, SvgLoader } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { OrderResponse } from 'src/app/modules/uikit/pages/table/model/responses/order-response';

@Component({
  selector: 'app-order-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, AngularSvgIconModule, ButtonComponent],
  providers: [
    SvgIconRegistryService,
    { provide: SvgLoader, useClass: SvgHttpLoader },
    { provide: LOCALE_ID, useValue: 'vi-VN' },
    DatePipe,
  ],
  templateUrl: './order-manager.component.html',
  styleUrls: ['./order-manager.component.scss'],
})
export class OrderManagerComponent implements OnInit {
  orders: OrderResponse[] = [];
  pageIndex = 1;
  pageSize = 10;
  totalCount = 0;
  totalPages = 0;
  searchTerm = '';
  sortBy = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';
  loading = false;
  isRefreshing = false;
  selectedOrder: OrderResponse | null = null;
  showDetailsModal = false;
  selectedTab: 'orderInfo' | 'subscription' | 'payment' = 'orderInfo';
  showFilters = false;
  filterConfig = {
    code: '',
    orderStatus: '',
  };

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = this.orders.length === 0;
    this.isRefreshing = this.orders.length > 0;

    this.orderService
      .getOrders(this.pageIndex, this.pageSize, this.sortBy, this.sortDirection, this.searchTerm)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response: BaseListResponse<OrderResponse>) => {
          if (response.success) {
            let processedData = [...response.data];
            if (this.filterConfig.code) {
              processedData = processedData.filter((order) =>
                order.code.toLowerCase().includes(this.filterConfig.code.toLowerCase()),
              );
            }
            if (this.filterConfig.orderStatus) {
              processedData = processedData.filter(
                (order) => order.orderStatus.toLowerCase() === this.filterConfig.orderStatus.toLowerCase(),
              );
            }
            this.orders = processedData;
            this.totalCount = response.totalCount;
            this.totalPages = response.totalPages;
          } else {
            toast.error(response.message || 'Không thể tải đơn hàng');
          }
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          toast.error('Có lỗi khi tải đơn hàng');
        },
      });
  }

  onSearch(): void {
    this.pageIndex = 1;
    this.loadOrders();
  }

  onPageChange(newPage: number): void {
    this.pageIndex = newPage;
    this.loadOrders();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = Number(newSize);
    this.pageIndex = 1;
    this.loadOrders();
  }

  onSort(column: string): void {
    if (this.sortBy === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortDirection = 'asc';
    }
    this.loadOrders();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  resetFilters(): void {
    this.filterConfig = { code: '', orderStatus: '' };
    this.loadOrders();
  }

  applyFilters(): void {
    this.loadOrders();
  }

  viewDetails(order: OrderResponse): void {
    this.selectedOrder = order;
    this.selectedTab = 'orderInfo';
    this.showDetailsModal = true;
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedOrder = null;
  }

  getOrderStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-50 text-yellow-600 whitespace-nowrap';
      case 'completed':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-600 whitespace-nowrap';
      case 'cancelled':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-50 text-red-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }

  getOrderTypeText(type: string): string {
    switch (type.toLowerCase()) {
      case 'new':
        return 'Mới';
      case 'renew':
        return 'Gia hạn';
      default:
        return type;
    }
  }

  getOrderTypeClass(type: string): string {
    switch (type.toLowerCase()) {
      case 'new':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-600 whitespace-nowrap';
      case 'renew':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-green-50 text-green-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }
  getSortIcon(column: string): string {
    if (this.sortBy !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortDirection === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }

  // Helper: tạo mảng số trang (bắt đầu từ 1)
  getPages(totalPages: number): number[] {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
}
