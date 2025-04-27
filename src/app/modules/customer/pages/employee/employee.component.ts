import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { EmployeeService } from 'src/app/core/services/employee.service';
import { EmployeeResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-response';
import {
  EmployeeDetailResponse,
  EmployeePosition,
  EmployeePositionMap,
  EmployeeStatus,
  EmployeeStatusMap,
} from 'src/app/modules/uikit/pages/table/model/responses/employee-detail-response';
import { BaseListResponse, BaseResponse } from 'src/app/core/models/base-response.model';
import { EmployeeCreateOrUpdateRequest } from 'src/app/modules/uikit/pages/table/model/requests/employee-create-or-update-request';
import { CompanyService } from 'src/app/core/services/company.service';
import { Guid } from 'guid-typescript';
import { SortConfig } from 'src/app/modules/dashboard/models/requests/device-paged-requests.model';
import {
  EmployeeImportResponse,
  EmployeeImportResult,
} from 'src/app/modules/uikit/pages/table/model/responses/employee-import-response';
import saveAs from 'file-saver';
import { animate, keyframes, query, stagger, state, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-employee',
  templateUrl: './employee.component.html',
  styleUrls: ['./employee.component.scss'],
  animations: [
    // Animation cho header
    trigger('fadeInDown', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-20px)' }),
        animate('0.5s ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),

    trigger('buttonPulse', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.9)' }),
        animate('0.3s ease-out', style({ opacity: 1, transform: 'scale(1)' })),
      ]),
      state('pulse', style({ transform: 'scale(1)' })),
      transition('* => pulse', [
        animate(
          '0.3s',
          keyframes([
            style({ transform: 'scale(1)', offset: 0 }),
            style({ transform: 'scale(1.05)', offset: 0.5 }),
            style({ transform: 'scale(1)', offset: 1 }),
          ]),
        ),
      ]),
    ]),

    trigger('tableAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('0.5s ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),

    trigger('rowAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-10px)' }),
        animate('0.3s ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),

    trigger('expandCollapse', [
      state('void', style({ height: '0', opacity: 0, overflow: 'hidden' })),
      state('*', style({ height: '*', opacity: 1 })),
      transition('void <=> *', animate('0.3s ease-in-out')),
    ]),

    trigger('modalAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95)' }),
        animate('0.3s ease-out', style({ opacity: 1, transform: 'scale(1)' })),
      ]),
      transition(':leave', [animate('0.2s ease-in', style({ opacity: 0, transform: 'scale(0.95)' }))]),
    ]),

    trigger('listAnimation', [
      transition('* => *', [
        query(
          ':enter',
          [
            style({ opacity: 0, transform: 'translateY(10px)' }),
            stagger('50ms', [animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))]),
          ],
          { optional: true },
        ),
      ]),
    ]),

    trigger('hoverAnimation', [
      state(
        'normal',
        style({
          transform: 'translateY(0)',
          boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
        }),
      ),
      state(
        'hovered',
        style({
          transform: 'translateY(-3px)',
          boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
        }),
      ),
      transition('normal <=> hovered', animate('0.2s')),
    ]),
  ],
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
    position: '',
  };
  companyName: string | null = null;
  showDeleteModal: boolean = false;
  employeeToDelete: EmployeeResponse | null = null;
  sortConfig: SortConfig = { column: '', direction: 'asc' };
  showImportModal: boolean = false;
  selectedFile: File | null = null;
  isImporting: boolean = false;
  importResults: BaseResponse<EmployeeImportResponse> | null = null;
  importError: string = '';
  importTab: 'all' | 'success' | 'failure' = 'all';
  maxEmployee: number = 0;
  EmployeeStatus = EmployeeStatus;
  EmployeePosition = EmployeePosition;
  EmployeeStatusMap = EmployeeStatusMap;
  EmployeePositionMap = EmployeePositionMap;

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
      employeeEmail: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^\+?\d{7,15}$/)]],
      status: ['ACTIVE', Validators.required],
      position: ['OFFICER', Validators.required],
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const compId = params.get('companyId');
      if (compId && compId.trim() !== '') {
        this.companyId = compId;
        this.loadCompanyInfo(this.companyId);
      }
      this.loadEmployees();
    });
  }

  getFilteredResults(): EmployeeImportResult[] {
    if (!this.importResults || !this.importResults.data) {
      return [];
    }

    let results: EmployeeImportResult[] = [];

    switch (this.importTab) {
      case 'success':
        results = this.importResults.data.results.filter((r) => r.success);
        break;
      case 'failure':
        results = this.importResults.data.results.filter((r) => !r.success);
        break;
      default:
        results = [...this.importResults.data.results];
        break;
    }

    return results.sort((a, b) => {
      if (this.importTab === 'all' && a.success !== b.success) {
        return a.success ? -1 : 1;
      }

      return a.employeeName.localeCompare(b.employeeName);
    });
  }

  openImportModal(): void {
    this.showImportModal = true;
    this.selectedFile = null;
    this.importResults = null;
    this.importError = '';
  }

  closeImportModal(): void {
    this.showImportModal = false;
  }

  onFileSelected(event: any): void {
    this.selectedFile = event.target.files[0] as File;
    this.importResults = null;
    this.importError = '';
  }

  downloadTemplate(): void {
    this.employeeService.downloadEmployeeTemplate().subscribe(
      (blob: Blob) => {
        saveAs(blob, 'Employee_Import_Template.xlsx');
      },
      (error) => {
        console.error('Error downloading template:', error);
        toast.error('Không thể tải xuống template');
      },
    );
  }

  importEmployees(): void {
    if (!this.selectedFile) {
      this.importError = 'Vui lòng chọn file Excel để import';
      return;
    }

    if (!this.companyId) {
      this.importError = 'Không tìm thấy ID công ty';
      return;
    }

    this.isImporting = true;
    this.importError = '';

    this.employeeService
      .importEmployeesFromExcel(this.companyId, this.selectedFile)
      .pipe(
        finalize(() => {
          this.isImporting = false;
        }),
      )
      .subscribe({
        next: (response) => {
          this.importResults = response;
          if (response.success) {
            toast.success(`Đã nhập ${response.data.successCount} nhân viên thành công`);
            if (response.data.failureCount > 0) {
              toast.warning(`${response.data.failureCount} nhân viên không thể nhập do lỗi`);
            }

            this.loadEmployees();
          } else {
            toast.error(response.message);
          }
        },
        error: (error) => {
          console.error('Error importing employees:', error);
          this.importError = error.error?.message || error.message || 'Lỗi khi import nhân viên';
          toast.error(this.importError);
        },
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
        toast.error('Đã xảy ra lỗi khi tải thông tin công ty');
      },
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case EmployeeStatus.ACTIVE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-600 whitespace-nowrap';
      case EmployeeStatus.INACTIVE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-50 text-red-600 whitespace-nowrap';
      case EmployeeStatus.SUSPENDED:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-50 text-yellow-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }

  getStatusText(status: string): string {
    if (status in EmployeeStatusMap) {
      return EmployeeStatusMap[status as EmployeeStatus];
    }
    return status;
  }

  getPositionText(position: string): string {
    if (position in EmployeePositionMap) {
      return EmployeePositionMap[position as EmployeePosition];
    }
    return position;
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
      position: '',
    };
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.employeeService
      .getEmployees(this.companyId, this.pageNumber, this.pageSize, this.sortBy, this.sortDirection, this.searchTerm)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response: BaseListResponse<EmployeeResponse>) => {
          if (response.success) {
            let processedData = [...response.data];
            if (this.filterConfig.employeeName) {
              processedData = processedData.filter((e) =>
                e.employeeName.toLowerCase().includes(this.filterConfig.employeeName.toLowerCase()),
              );
            }
            if (this.filterConfig.employeeEmail) {
              processedData = processedData.filter((e) =>
                e.employeeEmail.toLowerCase().includes(this.filterConfig.employeeEmail.toLowerCase()),
              );
            }
            if (this.filterConfig.phoneNumber) {
              processedData = processedData.filter((e) =>
                e.phoneNumber?.toLowerCase().includes(this.filterConfig.phoneNumber.toLowerCase()),
              );
            }
            if (this.filterConfig.status) {
              processedData = processedData.filter(
                (e) => e.status?.toLowerCase() === this.filterConfig.status.toLowerCase(),
              );
            }
            if (this.filterConfig.position) {
              processedData = processedData.filter(
                (e) => e.position?.toLowerCase() === this.filterConfig.position.toLowerCase(),
              );
            }
            this.employees = processedData;
            this.totalCount = processedData.length;
            this.maxEmployee = response.data[0]?.maxEmployee || 0;
            this.totalPages = Math.ceil(this.totalCount / this.pageSize);
          } else {
            console.error('API error:', response.message);
            toast.error(response.message);
          }
        },
        error: (err) => {
          console.error('Error fetching employees:', err);
          toast.error(err.message);
        },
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
      status: EmployeeStatus.ACTIVE,
      position: EmployeePosition.OFFICER,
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
            position: response.data.position,
          });
          this.showEditModal = true;
        } else {
          toast.error(response.message);
        }
      },
      error: (error) => {
        console.error('Error fetching employee details:', error);
        toast.error(error.message || 'Lỗi tải chi tiết employee');
      },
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
      this.employeeService
        .updateEmployee(this.selectedEmployee.id, request)
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: (response) => {
            if (response.success) {
              toast.success('Cập nhật employee thành công');
              this.closeModals();
              this.loadEmployees();
            } else {
              toast.error(response.message);
            }
          },
          error: (error) => {
            console.error('Error updating employee:', error);
            toast.error(error.message || 'Đã xảy ra lỗi khi cập nhật employee');
          },
        });
    } else {
      this.employeeService
        .createEmployee(request)
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: (response) => {
            if (response.success) {
              toast.success('Tạo employee thành công');
              this.closeModals();
              this.loadEmployees();
            } else {
              toast.error(response.message);
            }
          },
          error: (error) => {
            console.error('Error creating employee:', error);
            toast.error(error.message || 'Đã xảy ra lỗi khi tạo employee');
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
    this.employeeService.deleteEmployee(this.employeeToDelete.id).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(response.message);
          this.loadEmployees();
        } else {
          toast.error(response.message);
        }
      },
      error: (err) => {
        console.error('Error deleting employee:', err);
        toast.error(err.message);
      },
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

  goBackToCompanyList(): void {
    this.router.navigate(['/my-organization/companies']);
  }
}
