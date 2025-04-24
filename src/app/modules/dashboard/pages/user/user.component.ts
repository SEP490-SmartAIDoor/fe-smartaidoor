import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { UserDetailResponse, UserResponse } from 'src/app/modules/uikit/pages/table/model/responses/user-response';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { UserService } from 'src/app/core/services/user.service';
import { CommonModule, DatePipe, DecimalPipe, NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { SortConfig } from '../../models/requests/device-paged-requests.model';
import { OrderResponse } from 'src/app/modules/uikit/pages/table/model/responses/order-response';
import { SubscriptionResponse } from 'src/app/modules/uikit/pages/table/model/responses/subscription-response';
import { FlatpickrDirective, provideFlatpickrDefaults } from 'angularx-flatpickr';
import { Vietnamese } from 'flatpickr/dist/l10n/vn';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AngularSvgIconModule,
    NgClass,
    NgIf,
    ButtonComponent,
    FlatpickrDirective,
  ],
  providers: [
    DatePipe,
    DecimalPipe,
    provideFlatpickrDefaults({
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      convertModelValue: true,
      locale: Vietnamese,
    }),
  ],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss'],
})
export class UserComponent implements OnInit {
  users: UserResponse[] = [];
  selectedTab: 'orders' | 'subscriptions' = 'orders';
  loading = false;
  isRefreshing = false;
  searchTerm = '';
  pageIndex = 1;
  pageSize = 10;
  totalCount = 0;
  totalPages = 0;
  sortBy = 'PersonName';
  sortDirection: 'asc' | 'desc' = 'asc';
  showEditModal = false;
  showDetailsModal = false;
  selectedUser: UserDetailResponse | null = null;
  userForm: FormGroup;
  showFilters = false;
  filterConfig = {
    personName: '',
    email: '',
    gender: '',
  };
  sortConfig: SortConfig = { column: '', direction: 'asc' };

  // Phân trang Orders
  orderCurrentPage: number = 1;
  orderPageSize: number = 3;
  orderTotalPages: number = 1;
  paginatedOrders: OrderResponse[] = [];

  // Phân trang Subscriptions
  subscriptionCurrentPage: number = 1;
  subscriptionPageSize: number = 3;
  subscriptionTotalPages: number = 1;
  paginatedSubscriptions: SubscriptionResponse[] = [];
  subscriptions: SubscriptionResponse[] = [];
  selectedOrder: OrderResponse | null = null;
  showOrderDetailsModal = false;

  constructor(
    private userService: UserService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private decimalPipe: DecimalPipe,
  ) {
    this.userForm = this.fb.group({
      personName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      dateOfBirth: [null],
      gender: ['Nam'],
      phoneNumber: [''],
      address: [''],
    });
  }

  ngOnInit(): void {
    this.loadPagedUsers();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.loadPagedUsers();
  }

  resetFilters(): void {
    this.filterConfig = { personName: '', email: '', gender: '' };
    this.loadPagedUsers();
  }

  loadPagedUsers(): void {
    this.loading = this.users.length === 0;
    this.isRefreshing = this.users.length > 0;

    this.userService
      .getUsers(this.pageIndex, this.pageSize, this.sortBy, this.sortDirection, this.searchTerm)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response: BaseListResponse<UserResponse>) => {
          if (response.success) {
            let processedData = [...response.data];
            if (this.filterConfig.personName) {
              processedData = processedData.filter((user) =>
                user.personName.toLowerCase().includes(this.filterConfig.personName.toLowerCase()),
              );
            }
            if (this.filterConfig.email) {
              processedData = processedData.filter((user) =>
                user.email.toLowerCase().includes(this.filterConfig.email.toLowerCase()),
              );
            }
            if (this.filterConfig.gender) {
              processedData = processedData.filter(
                (user) => user.gender?.toLowerCase() === this.filterConfig.gender.toLowerCase(),
              );
            }
            this.users = processedData;
            this.totalCount = response.totalCount;
            this.totalPages = Math.ceil(this.totalCount / this.pageSize);
          }
        },
        error: (error) => {
          console.error('Error loading users:', error);
          toast.error('Đã xảy ra lỗi khi tải danh sách người dùng');
        },
      });
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.loadPagedUsers();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = Number(newSize);
    this.pageIndex = 1;
    this.loadPagedUsers();
  }

  onSort(column: string): void {
    if (this.sortConfig.column === column) {
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortConfig.column = column;
      this.sortConfig.direction = 'asc';
    }
    this.sortBy = this.sortConfig.column;
    this.sortDirection = this.sortConfig.direction;
    this.pageIndex = 1;
    this.loadPagedUsers();
  }

  // Main pagination handler cho danh sách người dùng
  onMainPageChange(newPage: number): void {
    this.pageIndex = newPage;
    this.loadPagedUsers();
  }

  openEditModal(user: UserDetailResponse): void {
    this.selectedUser = user;
    const normalizedDate = user.dateOfBirth ? this.datePipe.transform(user.dateOfBirth, 'yyyy-MM-dd') : null;
    this.userForm.patchValue({
      personName: user.personName,
      email: user.email,
      dateOfBirth: normalizedDate,
      gender: user.gender || 'Nam',
      phoneNumber: user.phoneNumber,
      address: user.address,
    });
    this.showEditModal = true;
  }

  viewDetails(userId: string): void {
    this.userService.getUserById(userId).subscribe({
      next: (response) => {
        if (response.success) {
          this.selectedUser = response.data;
          this.showDetailsModal = true;
          this.orderCurrentPage = 1;
          this.subscriptionCurrentPage = 1;
          this.updateOrderPagination();
          this.updateSubscriptionPagination();
        } else {
          toast.error('Không thể tải thông tin người dùng');
        }
      },
      error: (error) => {
        console.error('Error loading user details:', error);
        toast.error('Đã xảy ra lỗi khi tải thông tin người dùng');
      },
    });
  }

  setSelectedTab(tab: 'orders' | 'subscriptions'): void {
    this.selectedTab = tab;
    if (tab === 'orders') {
      this.updateOrderPagination();
    } else {
      this.updateSubscriptionPagination();
    }
  }

  closeModals(): void {
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showOrderDetailsModal = false;
    this.selectedUser = null;
    this.selectedOrder = null;
    this.userForm.reset();
  }

  onSubmitEdit(): void {
    if (this.userForm.invalid || !this.selectedUser) return;
    this.loading = true;
    this.userService
      .updateUser(this.selectedUser.id, this.userForm.value)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Cập nhật người dùng thành công');
            this.closeModals();
            this.loadPagedUsers();
          }
        },
        error: (error) => {
          console.error('Error updating user:', error);
          toast.error(error.message);
        },
      });
  }

  fetchUserDetails(userId: string): void {
    this.userService.getUserById(userId).subscribe((response) => {
      if (response.success) {
        this.openEditModal(response.data);
      } else {
        toast.error('Không thể tải thông tin người dùng');
      }
    });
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

  getPaymentStatusClass(status: string): string {
    status = status?.toLowerCase() || '';
    switch (status) {
      case 'pending':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-700 whitespace-nowrap';
      case 'paid':
      case 'success':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700 whitespace-nowrap';
      case 'failed':
      case 'cancelled':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 whitespace-nowrap';
    }
  }

  getPaymentStatusText(status: string): string {
    status = status?.toLowerCase() || '';
    switch (status) {
      case 'pending':
        return 'Chờ thanh toán';
      case 'paid':
        return 'Đã thanh toán';
      case 'success':
        return 'Thành công';
      case 'failed':
        return 'Thất bại';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return status.charAt(0).toUpperCase() + status.slice(1);
    }
  }

  getOrderStatusText(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'Chờ xử lý';
      case 'processing':
        return 'Đang xử lý';
      case 'completed':
        return 'Hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return status;
    }
  }

  getOrderTypeClass(type: string): string {
    type = type?.toLowerCase() || '';
    switch (type) {
      case 'new':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700 whitespace-nowrap';
      case 'renew':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700 whitespace-nowrap';
      case 'upgrade':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-700 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 whitespace-nowrap';
    }
  }

  getOrderTypeText(type: string): string {
    type = type?.toLowerCase() || '';
    switch (type) {
      case 'new':
        return 'Tạo mới';
      case 'renew':
        return 'Gia hạn';
      case 'upgrade':
        return 'Nâng cấp';
      default:
        return type.charAt(0).toUpperCase() + type.slice(1);
    }
  }

  getSortIcon(column: string): string {
    if (this.sortConfig.column !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortConfig.direction === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }

  hasSubscriptions(): boolean {
    return this.subscriptions && this.subscriptions.length > 0;
  }

  // Helper: tạo mảng số trang (bắt đầu từ 1)
  getPages(totalPages: number): number[] {
    totalPages = Math.max(totalPages, 1);
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  updateOrderPagination(): void {
    const orders = this.selectedUser?.orders || [];
    this.orderTotalPages = Math.ceil(orders.length / this.orderPageSize);
    this.orderCurrentPage = Math.max(1, this.orderCurrentPage);
    this.orderCurrentPage = Math.min(this.orderCurrentPage, this.orderTotalPages || 1);

    const startIndex = (this.orderCurrentPage - 1) * this.orderPageSize;
    const endIndex = Math.min(startIndex + this.orderPageSize, orders.length);
    this.paginatedOrders = orders.slice(startIndex, endIndex);
  }

  updateSubscriptionPagination(): void {
    this.subscriptions = [];
    if (this.selectedUser?.orders) {
      this.selectedUser.orders.forEach((order) => {
        if (order.subscription) {
          this.subscriptions.push(order.subscription);
        }
      });
    }

    this.subscriptionTotalPages = Math.ceil(this.subscriptions.length / this.subscriptionPageSize);
    this.subscriptionCurrentPage = Math.max(1, this.subscriptionCurrentPage);
    this.subscriptionCurrentPage = Math.min(this.subscriptionCurrentPage, this.subscriptionTotalPages || 1);
    const startIndex = (this.subscriptionCurrentPage - 1) * this.subscriptionPageSize;
    const endIndex = Math.min(startIndex + this.subscriptionPageSize, this.subscriptions.length);
    this.paginatedSubscriptions = this.subscriptions.slice(startIndex, endIndex);
  }

  onOrderPageChange(newPage: number): void {
    this.orderCurrentPage = Number(newPage);
    this.updateOrderPagination();
  }

  onSubscriptionPageChange(newPage: number): void {
    this.subscriptionCurrentPage = Number(newPage);
    this.updateSubscriptionPagination();
  }

  viewOrderDetails(order: OrderResponse): void {
    this.selectedOrder = order;
    this.showOrderDetailsModal = true;
  }

  formatCurrency(value: number | null | undefined): string {
    if (value === null || value === undefined) return 'N/A';
    return this.decimalPipe.transform(value, '1.0-0') + 'đ';
  }

  closeOrderDetailsModal(): void {
    this.showOrderDetailsModal = false;
    this.selectedOrder = null;
  }
}
