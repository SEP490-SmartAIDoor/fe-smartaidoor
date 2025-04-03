import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { UserDetailResponse, UserResponse } from 'src/app/modules/uikit/pages/table/model/responses/user-response';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { UserService } from 'src/app/core/services/user.service';
import { CommonModule, DatePipe, NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule, SvgHttpLoader, SvgIconRegistryService, SvgLoader } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { SortConfig } from 'src/app/modules/dashboard/models/requests/device-paged-requests.model';

@Component({
  selector: 'app-user-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
  providers: [SvgIconRegistryService, { provide: SvgLoader, useClass: SvgHttpLoader }, DatePipe],
  templateUrl: './user-manager.component.html',
  styleUrls: ['./user-manager.component.scss'],
})
export class UserManagerComponent implements OnInit {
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
  // Thuộc tính cho phân trang đơn hàng
  orderCurrentPage: number = 1;
  orderPageSize: number = 3;
  orderTotalPages: number = 1;
  paginatedOrders: any[] = [];

  // Thuộc tính cho phân trang gói dịch vụ
  subscriptionCurrentPage: number = 1;
  subscriptionPageSize: number = 2;
  subscriptionTotalPages: number = 1;
  paginatedSubscriptions: any[] = [];
  subscriptions: any[] = [];

  constructor(private userService: UserService, private fb: FormBuilder, private datePipe: DatePipe) {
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
    this.filterConfig = {
      personName: '',
      email: '',
      gender: '',
    };
    this.loadPagedUsers();
  }

  loadPagedUsers(): void {
    if (this.users.length > 0) {
      this.isRefreshing = true;
    } else {
      this.loading = true;
    }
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

            if (!this.isRefreshing) {
              toast.success('Tải danh sách người dùng thành công');
            }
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

  onPageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageIndex = Number(value);
    this.loadPagedUsers();
  }

  onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize = Number(value);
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

  // Hiển thị thông tin chi tiết
  viewDetails(userId: string): void {
    this.userService.getUserById(userId).subscribe({
      next: (response) => {
        if (response.success) {
          this.selectedUser = response.data;
          this.showDetailsModal = true;

          // Reset trang về 1 và cập nhật phân trang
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

  // Khi chuyển tab
  setSelectedTab(tab: 'orders' | 'subscriptions'): void {
    this.selectedTab = tab;

    // Cập nhật phân trang cho tab được chọn
    if (tab === 'orders') {
      this.updateOrderPagination();
    } else if (tab === 'subscriptions') {
      this.updateSubscriptionPagination();
    }
  }

  // Đóng tất cả modal
  closeModals(): void {
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.selectedUser = null;
    this.userForm.reset();
  }

  // Submit form edit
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

  // Lấy chi tiết để edit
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
    switch (type.toLowerCase()) {
      case 'NEW':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-600 whitespace-nowrap';
      case 'UPGRADE':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-green-50 text-green-600 whitespace-nowrap';
      case 'DEVICE':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-50 text-purple-600 whitespace-nowrap';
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

  getSortIcon(column: string): string {
    if (this.sortConfig.column !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortConfig.direction === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }

  // Thêm phương thức này vào class của bạn
  hasSubscriptions(): boolean {
    if (!this.selectedUser || !this.selectedUser.orders) {
      return false;
    }

    return this.selectedUser.orders.some((order) => order.subscription);
  }

  // Helper method để tạo mảng số trang (bắt đầu từ 1)
  getPages(totalPages: number): number[] {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  // Cập nhật dữ liệu phân trang đơn hàng
  updateOrderPagination(): void {
    if (!this.selectedUser || !this.selectedUser.orders) {
      this.paginatedOrders = [];
      this.orderTotalPages = 1;
      return;
    }

    this.orderTotalPages = Math.ceil(this.selectedUser.orders.length / this.orderPageSize);
    const startIndex = (this.orderCurrentPage - 1) * this.orderPageSize;
    const endIndex = Math.min(startIndex + this.orderPageSize, this.selectedUser.orders.length);
    this.paginatedOrders = this.selectedUser.orders.slice(startIndex, endIndex);
  }

  // Cập nhật dữ liệu phân trang gói dịch vụ
  updateSubscriptionPagination(): void {
    // Tạo mảng subscriptions từ các đơn hàng của người dùng
    this.subscriptions = [];
    if (this.selectedUser?.orders) {
      this.selectedUser.orders.forEach((order) => {
        if (order.subscription) {
          this.subscriptions.push(order.subscription);
        }
      });
    }

    this.subscriptionTotalPages = Math.ceil(this.subscriptions.length / this.subscriptionPageSize);
    const startIndex = (this.subscriptionCurrentPage - 1) * this.subscriptionPageSize;
    const endIndex = Math.min(startIndex + this.subscriptionPageSize, this.subscriptions.length);
    this.paginatedSubscriptions = this.subscriptions.slice(startIndex, endIndex);
  }

  // Sửa các hàm onPageChange để nhận giá trị truyền vào và chuyển sang số
  onOrderPageChange(page: string | number): void {
    this.orderCurrentPage = Number(page);
    this.updateOrderPagination();
  }

  onSubscriptionPageChange(page: string | number): void {
    this.subscriptionCurrentPage = Number(page);
    this.updateSubscriptionPagination();
  }
}
