import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import * as _ from 'lodash';
import { toast } from 'ngx-sonner';
import { UserDetailResponse, UserResponse } from 'src/app/modules/uikit/pages/table/model/responses/user-response';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { UserService } from 'src/app/core/services/user.service';
import { CommonModule, NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss'],
})
export class UserComponent implements OnInit, OnDestroy {
  users: UserResponse[] = [];
  selectedTab: 'orders' | 'subscriptions' = 'orders';
  loading: boolean = false;
  isRefreshing: boolean = false;
  searchTerm: string = '';
  pageIndex: number = 1;
  pageSize: number = 10;
  totalCount: number = 0;
  totalPages: number = 0;
  sortBy: string = 'PersonName';
  sortDirection: string = 'asc';
  debouncedSearch: any;
  showEditModal: boolean = false;
  showDetailsModal: boolean = false;
  selectedUser: UserDetailResponse | null = null;
  userForm: FormGroup;
  showFilters = false;
  filterConfig = {
    personName: '',
    email: '',
    gender: ''
  };
  showDeleteModal: boolean = false;
  userToDelete: UserResponse | null = null;

  constructor(private userService: UserService, private fb: FormBuilder) {
    this.debouncedSearch = _.debounce(() => {
      this.pageIndex = 1;
      this.loadPagedUsers();
    }, 500);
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

  ngOnDestroy(): void {
    if (this.debouncedSearch) {
      this.debouncedSearch.cancel();
    }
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
      gender: ''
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
            // Tạo một bản sao của dữ liệu nhận về để áp dụng filter client-side
            let processedData = [...response.data];
            // Lọc theo personName nếu có giá trị
            if (this.filterConfig.personName) {
              processedData = processedData.filter(user =>
                user.personName.toLowerCase().includes(this.filterConfig.personName.toLowerCase())
              );
            }
            // Lọc theo email nếu có giá trị
            if (this.filterConfig.email) {
              processedData = processedData.filter(user =>
                user.email.toLowerCase().includes(this.filterConfig.email.toLowerCase())
              );
            }
            // Lọc theo giới tính nếu có giá trị
            if (this.filterConfig.gender) {
              processedData = processedData.filter(user =>
                user.gender?.toLowerCase() === this.filterConfig.gender.toLowerCase()
              );
            }
            // Gán dữ liệu đã được xử lý vào biến hiển thị và cập nhật tổng số, tổng trang
            this.users = processedData;
            this.totalCount = processedData.length;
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
    this.debouncedSearch();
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
    if (this.sortBy === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortDirection = 'asc';
    }
    this.loadPagedUsers();
  }

  openEditModal(user: UserDetailResponse): void {
    this.selectedUser = user;
    this.userForm.patchValue(user);
    this.showEditModal = true;
  }

  viewDetails(userId: string): void {
    this.userService.getUserById(userId).subscribe({
      next: (response) => {
        if (response.success) {
          this.selectedUser = response.data;
          this.showDetailsModal = true;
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

  closeModals(): void {
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.selectedUser = null;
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
          toast.error('Đã xảy ra lỗi khi cập nhật người dùng');
        },
      });
  }

  deleteUser(user: UserResponse): void {
    this.userToDelete = user;
    this.showDeleteModal = true;
  }

  confirmDeleteUser(): void {
    if (!this.userToDelete) return;
    this.userService.deleteUser(this.userToDelete.id).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Xóa người dùng thành công');
          this.loadPagedUsers();
        } else {
          toast.error(response.message);
        }
      },
      error: (error) => {
        console.error('Error deleting user:', error);
        toast.error('Đã xảy ra lỗi khi xóa người dùng');
      },
    });
    this.closeDeleteModal();
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.userToDelete = null;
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
}
