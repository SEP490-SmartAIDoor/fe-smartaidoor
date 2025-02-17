import { Component, OnInit } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { OrderService } from 'src/app/core/services/order.service';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { OrderResponse } from 'src/app/modules/uikit/pages/table/model/responses/order-response';
import { CommonModule, DatePipe, NgClass, NgIf } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule, SvgHttpLoader, SvgIconRegistryService, SvgLoader } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-order-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
  providers: [SvgIconRegistryService, { provide: SvgLoader, useClass: SvgHttpLoader }, DatePipe],
  templateUrl: './order-manager.component.html',
  styleUrls: ['./order-manager.component.scss']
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

  // Các biến filter bổ sung (nếu cần)
  showFilters = false;
  filterConfig = {
    code: '',
    orderStatus: ''
  };

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    // Hiển thị trạng thái loading
    if (this.orders.length > 0) {
      this.isRefreshing = true;
    } else {
      this.loading = true;
    }

    this.orderService
      .getOrders(this.pageIndex, this.pageSize, this.sortBy, this.sortDirection, this.searchTerm)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        })
      )
      .subscribe({
        next: (response: BaseListResponse<OrderResponse>) => {
          if (response.success) {
            // Nếu cần lọc thêm theo các trường filter bên client:
            let processedData = [...response.data];
            if (this.filterConfig.code) {
              processedData = processedData.filter(order =>
                order.code.toLowerCase().includes(this.filterConfig.code.toLowerCase())
              );
            }
            if (this.filterConfig.orderStatus) {
              processedData = processedData.filter(order =>
                order.orderStatus.toLowerCase() === this.filterConfig.orderStatus.toLowerCase()
              );
            }
            this.orders = processedData;
            this.totalCount = response.totalCount;
            this.totalPages = response.totalPages;
            toast.success('Đã tải đơn hàng thành công');
          } else {
            toast.error(response.message || 'Không thể tải đơn hàng');
          }
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          toast.error('Có lỗi khi tải đơn hàng');
        }
      });
  }

  onSearch(): void {
    this.pageIndex = 1;
    this.loadOrders();
  }

  onPageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageIndex = Number(value);
    this.loadOrders();
  }

  onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize = Number(value);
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
    // Nếu cần tải thêm chi tiết thì gọi API getOrderDetails, ở đây chỉ gán order vào selectedOrder
    this.selectedOrder = order;
  }

  // Các hàm hỗ trợ hiển thị style và text cho trạng thái, loại đơn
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
        return 'New';
      case 'upgrade':
        return 'Upgrade';
      case 'device':
        return 'Device';
      default:
        return type;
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
}
