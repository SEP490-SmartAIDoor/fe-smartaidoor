import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { EmployeeService } from 'src/app/core/services/employee.service';
import { EmployeeResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-response';
import { EmployeeDetailResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-detail-response';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { EmployeeCreateOrUpdateRequest } from 'src/app/modules/uikit/pages/table/model/requests/employee-create-or-update-request';
import { CompanyService } from 'src/app/core/services/company.service';
import { Guid } from 'guid-typescript';
import { SortConfig } from 'src/app/modules/dashboard/models/requests/device-paged-requests.model';

@Component({
  selector: 'app-employee',
  templateUrl: './employee.component.html',
  styleUrls: ['./employee.component.scss']
})
export class EmployeeComponent implements OnInit {
  employees: EmployeeResponse[] = [];
  pageNumber: number = 1;
  pageSize: number = 10;
  totalCount: number = 0;
  totalPages: number = 0;
  sortBy: string = 'employeeName';
  sortDirection: string = 'asc';
  searchTerm: string = '';
  companyId: string = '';
  loading: boolean = false;
  pageIndex: number = 1;
  isRefreshing: boolean = false;
  showEditModal: boolean = false;
  employeeForm: FormGroup;
  selectedEmployee: EmployeeDetailResponse | null = null;
  showFilters: boolean = false;
  filterConfig = {
    employeeName: '',
    employeeEmail: '',
    phoneNumber: '',
    status: '',
    position: ''
  };
  companyName: string | null = null;
  showDeleteModal: boolean = false;
  employeeToDelete: EmployeeResponse | null = null;
  sortConfig: SortConfig = { column: '', direction: 'asc' };

  constructor(
    private employeeService: EmployeeService,
    private companyService: CompanyService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
  ) {
    this.employeeForm = this.fb.group({
      companyId: ['', Validators.required],
      employeeName: ['', [Validators.required, Validators.maxLength(100)]],
      employeeEmail: ['', [
        Validators.required,
        Validators.email
      ]],
      phoneNumber: ['', [
        Validators.required,
        Validators.pattern(/^0\d{9}$/)
      ]],
      status: ['ACTIVE', Validators.required],
      position: ['OFFICER', Validators.required]
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const compId = params.get('companyId');
      if (compId && compId.trim() !== '') {
        this.companyId = compId;
        this.loadCompanyInfo(this.companyId);
      }
      this.loadEmployees();
    });
  }

  loadCompanyInfo(companyId: string): void {
    this.companyService.getCompanyById(Guid.parse(companyId)).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.companyName = response.data.companyName;
        } else {
          toast.error(response.message || 'Không thể tải thông tin công ty');
        }
      },
      error: (error) => {
        console.error('Error loading company info:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(error.message);
        } else if (error.error && error.error.message) {
          toast.error(error.error.message);
        } else {
          toast.error('Đã xảy ra lỗi khi tải thông tin công ty');
        }
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-600 whitespace-nowrap';
      case 'inactive':
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-50 text-red-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }

  getStatusText(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
        return 'Active';
      case 'inactive':
        return 'Inactive';
      default:
        return status;
    }
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.loadEmployees();
  }

  resetFilters(): void {
    this.filterConfig = {
      employeeName: '',
      employeeEmail: '',
      phoneNumber: '',
      status: '',
      position: ''
    };
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.employeeService.getEmployees(
      this.companyId,
      this.pageNumber,
      this.pageSize,
      this.sortBy,
      this.sortDirection,
      this.searchTerm,
    )
      .pipe(finalize(() => { this.loading = false; }))
      .subscribe({
        next: (response: BaseListResponse<EmployeeResponse>) => {
          if (response.success) {
            let processedData = [...response.data];
            if (this.filterConfig.employeeName) {
              processedData = processedData.filter(e =>
                e.employeeName.toLowerCase().includes(this.filterConfig.employeeName.toLowerCase())
              );
            }
            if (this.filterConfig.employeeEmail) {
              processedData = processedData.filter(e =>
                e.employeeEmail.toLowerCase().includes(this.filterConfig.employeeEmail.toLowerCase())
              );
            }
            if (this.filterConfig.phoneNumber) {
              processedData = processedData.filter(e =>
                e.phoneNumber?.toLowerCase().includes(this.filterConfig.phoneNumber.toLowerCase())
              );
            }
            if (this.filterConfig.status) {
              processedData = processedData.filter(e =>
                e.status?.toLowerCase() === this.filterConfig.status.toLowerCase()
              );
            }
            if (this.filterConfig.position) {
              processedData = processedData.filter(e =>
                e.position?.toLowerCase() === this.filterConfig.position.toLowerCase()
              );
            }
            this.employees = processedData;
            this.totalCount = processedData.length;
            this.totalPages = Math.ceil(this.totalCount / this.pageSize);
          } else {
            console.error('API error:', response.message);
            toast.error(response.message);
          }
        },
        error: (error) => {
          console.error('Error fetching employees:', error);
          if (typeof error === 'object' && error.message) {
            toast.error(error.message);
          } else if (error.error && error.error.message) {
            toast.error(error.error.message);
          } else {
            toast.error('Đã xảy ra lỗi khi tải danh sách nhân viên');
          }
        }
      });
  }

  viewEmployee(employee: EmployeeResponse): void {
    this.router.navigate(['/my-organization/employee-details'], { queryParams: { employeeId: employee.id } });
  }

  onSearch(event: any): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.pageNumber = 1;
    this.loadEmployees();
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
    this.loadEmployees();
  }

  onPageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageIndex = Number(value);
    this.pageNumber = this.pageIndex;
    this.loadEmployees();
  }

  onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize = Number(value);
    this.pageIndex = 1;
    this.pageNumber = 1;
    this.loadEmployees();
  }

  createEmployee(): void {
    this.selectedEmployee = null;
    this.employeeForm.reset();
    if (this.companyId) {
      this.employeeForm.patchValue({ companyId: this.companyId });
    }
    this.employeeForm.patchValue({
      status: 'ACTIVE',
      position: 'OFFICER'
    });
    this.showEditModal = true;
  }

  openEditModal(id: string): void {
    this.employeeService.getEmployeeById(id).subscribe({
      next: (response) => {
        if (response.success) {
          this.selectedEmployee = response.data;
          this.employeeForm.patchValue({
            companyId: response.data.companyId,
            employeeName: response.data.employeeName,
            employeeEmail: response.data.employeeEmail,
            phoneNumber: response.data.phoneNumber,
            status: response.data.status,
            position: response.data.position
          });
          this.showEditModal = true;
        } else {
          toast.error(response.message || 'Không thể tải thông tin nhân viên');
        }
      },
      error: (error) => {
        console.error('Error fetching employee details:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(error.message);
        } else if (error.error && error.error.message) {
          toast.error(error.error.message);
        } else {
          toast.error('Lỗi tải chi tiết nhân viên');
        }
      }
    });
  }

  editEmployee(id: string): void {
    this.openEditModal(id);
  }

  closeModals(): void {
    this.showEditModal = false;
    this.selectedEmployee = null;
    this.employeeForm.reset();
  }

  onSubmitEdit(): void {
    if (this.employeeForm.invalid) return;

    this.loading = true;
    const request: EmployeeCreateOrUpdateRequest = this.employeeForm.value;
    if (this.selectedEmployee) {
      this.employeeService.updateEmployee(this.selectedEmployee.id, request)
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: (response) => {
            if (response.success) {
              toast.success('Cập nhật nhân viên thành công');
              this.closeModals();
              this.loadEmployees();
            } else {
              toast.error(response.message || 'Cập nhật nhân viên thất bại');
            }
          },
          error: (error) => {
            console.error('Error updating employee:', error);
            if (typeof error === 'object' && error.message) {
              toast.error(error.message);
            } else if (error.error && error.error.message) {
              toast.error(error.error.message);
            } else {
              toast.error('Đã xảy ra lỗi khi cập nhật nhân viên');
            }
          },
        });
    } else {
      this.employeeService.createEmployee(request)
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: (response) => {
            if (response.success) {
              toast.success('Tạo nhân viên thành công');
              this.closeModals();
              this.loadEmployees();
            } else {
              toast.error(response.message || 'Tạo nhân viên thất bại');
            }
          },
          error: (error) => {
            console.error('Error creating employee:', error);
            if (typeof error === 'object' && error.message) {
              toast.error(error.message);
            } else if (error.error && error.error.message) {
              toast.error(error.error.message);
            } else {
              toast.error('Đã xảy ra lỗi khi tạo nhân viên');
            }
          },
        });
    }
  }

  openDeleteModal(employee: EmployeeResponse): void {
    this.employeeToDelete = employee;
    this.showDeleteModal = true;
  }

  confirmDeleteEmployee(): void {
    if (!this.employeeToDelete) return;
    this.loading = true;
    this.employeeService.deleteEmployee(this.employeeToDelete.id)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Xóa nhân viên thành công');
            this.loadEmployees();
          } else {
            toast.error(response.message || 'Xóa nhân viên thất bại');
          }
        },
        error: (error) => {
          console.error('Error deleting employee:', error);
          if (typeof error === 'object' && error.message) {
            toast.error(error.message);
          } else if (error.error && error.error.message) {
            toast.error(error.error.message);
          } else {
            toast.error('Đã xảy ra lỗi khi xóa nhân viên');
          }
        }
      });
    this.closeDeleteModal();
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.employeeToDelete = null;
  }

  deleteEmployee(employee: EmployeeResponse): void {
    this.openDeleteModal(employee);
  }

  getSortIcon(column: string): string {
    if (this.sortConfig.column !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortConfig.direction === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }
}