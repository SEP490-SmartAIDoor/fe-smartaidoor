import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { CompanyService } from 'src/app/core/services/company.service';
import { EmployeeService } from 'src/app/core/services/employee.service';
import { Company } from 'src/app/core/models/company.model';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { toast } from 'ngx-sonner';
import { EmployeeFaceService } from 'src/app/core/services/employee-face.service';
import { EmployeeResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-response';
import { EmployeeFaceResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-face-response';
import { Guid } from 'guid-typescript';

type ConfirmDialogCallback = () => void;

@Component({
  selector: 'app-face-approval',
  templateUrl: './face-approval.component.html',
  styleUrls: ['./face-approval.component.scss'],
})
export class FaceApprovalComponent implements OnInit {
  // Company data
  companies: Company[] = [];
  selectedCompany: Company | null = null;

  // Employee data
  employees: EmployeeResponse[] = [];
  filteredEmployees: EmployeeResponse[] = [];
  selectedEmployee: EmployeeResponse | null = null;

  // UI state
  isLoading: boolean = false;
  showDetailsDialog: boolean = false;
  showConfirmDialog: boolean = false;
  confirmDialogTitle: string = '';
  confirmDialogMessage: string = '';
  confirmDialogType: 'approve' | 'reject' = 'approve';
  confirmDialogCallback: ConfirmDialogCallback | null = null;

  // Search form
  searchForm: FormGroup;

  statusFilters = [
    { label: 'Tất cả', value: 'all', count: 0 },
    { label: 'Chưa đăng ký', value: 'unregistered', count: 0 },
    { label: 'Chờ duyệt', value: 'WaitingApproval', count: 0 },
    { label: 'Đã duyệt', value: 'Active', count: 0 },
    { label: 'Hết hạn', value: 'Inactive', count: 0 },
    { label: 'Từ chối', value: 'Failed', count: 0 },
    { label: 'Đang huấn luyện', value: 'PendingTraining', count: 0 },
  ];
  currentStatusFilter: string = 'all';
  declineReason: string = '';

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25, 50];

  // Sorting settings
  sortColumn: string = 'employeeName';
  sortDirection: 'asc' | 'desc' = 'desc';

  constructor(
    private companyService: CompanyService,
    private employeeService: EmployeeService,
    private employeeFaceService: EmployeeFaceService,
    private router: Router,
    private fb: FormBuilder,
  ) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadCompanies();
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage = 1;
        this.filterEmployees();
      });
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.companyService.getCompanies().subscribe({
      next: (response) => {
        if (response.success) {
          this.companies = response.data;
          if (this.companies.length > 0) {
            this.selectCompany(this.companies[0]);
          }
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách công ty');
        }
        this.isLoading = false;
      },
      error: (err) => {
        toast.error(err.message || 'Đã có lỗi xảy ra khi tải danh sách công ty');
        this.isLoading = false;
      },
    });
  }

  selectCompany(company: Company): void {
    this.selectedCompany = company;
    this.currentPage = 1;
    this.currentStatusFilter = 'all';
    this.loadEmployees();
  }

  loadEmployees(): void {
    if (!this.selectedCompany) return;

    this.isLoading = true;
    const searchTerm = this.searchForm.get('searchTerm')?.value || '';

    // Get employees from the selected company
    this.employeeService
      .getEmployees(
        this.selectedCompany.id!.toString(),
        this.currentPage,
        this.pageSize,
        this.sortColumn,
        this.sortDirection,
        searchTerm,
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.employees = response.data;
            this.totalItems = response.totalCount;
            this.filterEmployees();
            this.updateStatusCounts();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách nhân viên');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Đã có lỗi xảy ra khi tải danh sách nhân viên');
          this.isLoading = false;
        },
      });
  }

  filterEmployees(): void {
    const searchTerm = this.searchForm.get('searchTerm')?.value.toLowerCase() || '';

    this.filteredEmployees = this.employees.filter((employee) => {
      const matchesSearch =
        employee.employeeName.toLowerCase().includes(searchTerm) ||
        employee.employeeEmail.toLowerCase().includes(searchTerm);

      // Nếu không có trạng thái filter, hoặc filter là 'all', thì luôn đúng
      if (this.currentStatusFilter === 'all') {
        return matchesSearch;
      }

      // Xử lý trạng thái chưa đăng ký
      if (this.currentStatusFilter === 'unregistered') {
        return matchesSearch && (!employee.employeeFaces || employee.employeeFaces.length === 0);
      }

      // Nếu nhân viên không có khuôn mặt và filter không phải 'all' hay 'unregistered'
      if (!employee.employeeFaces || employee.employeeFaces.length === 0) {
        return false;
      }

      // Kiểm tra xem có ít nhất một khuôn mặt phù hợp với trạng thái không
      const matchesStatus = employee.employeeFaces.some(
        (face) => face.status.toUpperCase() === this.currentStatusFilter.toUpperCase(),
      );

      return matchesSearch && matchesStatus;
    });
  }

  updateStatusCounts(): void {
    // Reset counts
    this.statusFilters.forEach((filter) => (filter.count = 0));

    // Count all employees
    this.statusFilters[0].count = this.employees.length;

    // Đếm số nhân viên chưa đăng ký
    const unregisteredCount = this.employees.filter(
      (employee) => !employee.employeeFaces || employee.employeeFaces.length === 0,
    ).length;
    this.statusFilters[1].count = unregisteredCount;

    // Count employees with faces in each status
    this.employees.forEach((employee) => {
      if (employee.employeeFaces && employee.employeeFaces.length > 0) {
        const statuses = new Set(employee.employeeFaces.map((face) => face.status));

        statuses.forEach((status) => {
          const statusFilter = this.statusFilters.find((filter) => filter.value === status);
          if (statusFilter) {
            statusFilter.count++;
          }
        });
      }
    });
  }

  filterByStatus(status: string): void {
    this.currentStatusFilter = status;
    this.currentPage = 1;
    this.filterEmployees();
  }

  viewEmployeeDetails(employee: EmployeeResponse): void {
    this.selectedEmployee = employee;
    this.showDetailsDialog = true;
  }

  closeDetailsDialog(): void {
    this.showDetailsDialog = false;
    this.selectedEmployee = null;
  }

  getPendingFaces(employee: EmployeeResponse): EmployeeFaceResponse[] {
    if (!employee.employeeFaces) return [];
    return employee.employeeFaces.filter((face) => face.status.toUpperCase() === 'WAITINGAPPROVAL');
  }

  hasPendingFaces(employee: EmployeeResponse): boolean {
    return this.getPendingFaces(employee).length > 0;
  }

  approveEmployeeFaces(employee: EmployeeResponse): void {
    this.confirmDialogTitle = 'Phê duyệt khuôn mặt';
    this.confirmDialogMessage = `Bạn có chắc muốn phê duyệt tất cả khuôn mặt của nhân viên ${employee.employeeName}?`;
    this.confirmDialogType = 'approve';
    this.declineReason = '';
    this.selectedEmployee = employee;
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.employeeFaceService.approveOrDeclineEmployeeFaces(Guid.parse(employee.id), { status: 'ACTIVE', declineReason: this.declineReason.trim() }).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã phê duyệt khuôn mặt thành công. Vui lòng chờ trong 2 phút để huấn luyện khuôn mặt');
            this.loadEmployees();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi phê duyệt khuôn mặt');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Đã có lỗi xảy ra khi phê duyệt khuôn mặt');
          this.isLoading = false;
        },
      });
    };
    this.showConfirmDialog = true;
  }

  rejectEmployeeFaces(employee: EmployeeResponse): void {
    this.confirmDialogTitle = 'Từ chối khuôn mặt';
    this.confirmDialogMessage = `Bạn có chắc muốn từ chối tất cả khuôn mặt của nhân viên ${employee.employeeName}?`;
    this.confirmDialogType = 'reject';
    this.selectedEmployee = employee;
    this.declineReason = '';    // reset mỗi lần mở dialog
    this.confirmDialogCallback = (): void => {
      if (!this.declineReason.trim()) {
        toast.error('Vui lòng nhập lý do từ chối');
        return;
      }
      this.isLoading = true;
      this.employeeFaceService
        .approveOrDeclineEmployeeFaces(Guid.parse(employee.id), {
          status: 'FAILED',
          declineReason: this.declineReason.trim(),
        })
        .subscribe({
          next: (response) => {
            if (response.success) {
              toast.success('Đã từ chối khuôn mặt thành công');
              this.loadEmployees();
            } else {
              toast.error(response.message || 'Đã có lỗi xảy ra khi từ chối khuôn mặt');
            }
            this.isLoading = false;
          },
          error: (err) => {
            toast.error(err.message || 'Đã có lỗi xảy ra khi từ chối khuôn mặt');
            this.isLoading = false;
          },
        });
    };
    this.showConfirmDialog = true;
  }

  confirmDialogAction(): void {
    if (this.confirmDialogCallback) {
      this.confirmDialogCallback();
    }
    this.showConfirmDialog = false;
  }

  cancelConfirmDialog(): void {
    this.showConfirmDialog = false;
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadEmployees();
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.loadEmployees();
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.loadEmployees();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'WaitingApproval':
        return 'Chờ duyệt';
      case 'Active':
        return 'Đã duyệt';
      case 'Failed':
        return 'Đã từ chối';
      case 'PendingTraining':
        return 'Đang huấn luyện';
      case 'Inactive':
        return 'Hết hạn';
      default:
        return status;
    }
  }

  getLatestFace(employee: EmployeeResponse): EmployeeFaceResponse | null {
    if (!employee.employeeFaces || employee.employeeFaces.length === 0) return null;

    return employee.employeeFaces.reduce((latest, face) => {
      if (!latest) return face;

      const latestDate = latest.createdDate ? new Date(latest.createdDate) : new Date(0);
      const faceDate = new Date(face.createdDate || 0);

      return faceDate > latestDate ? face : latest;
    }, null as unknown as EmployeeFaceResponse);
  }

  getEmployeeStatus(employee: EmployeeResponse): string {
    if (!employee.employeeFaces || employee.employeeFaces.length === 0) {
      return 'Chưa đăng ký';
    }

    // Check if there are any waiting approval faces
    if (employee.employeeFaces.some((face) => face.status.toUpperCase() === 'WAITINGAPPROVAL')) {
      return 'WaitingApproval';
    }

    // Check if there are any active faces
    if (employee.employeeFaces.some((face) => face.status.toUpperCase() === 'ACTIVE')) {
      return 'Active';
    }

    // Check if there are any pending training faces
    if (employee.employeeFaces.some((face) => face.status.toUpperCase() === 'PENDINGTRAINING')) {
      return 'PendingTraining';
    }

    // Check if there are any failed faces
    if (employee.employeeFaces.some((face) => face.status.toUpperCase() === 'FAILED')) {
      return 'Failed';
    }

    // If no specific status, return the status of the latest face
    const latestFace = this.getLatestFace(employee);
    return latestFace ? latestFace.status : 'Unknown';
  }

  getFaceCount(employee: EmployeeResponse, status?: string): number {
    if (!employee.employeeFaces) return 0;

    if (status) {
      return employee.employeeFaces.filter((face) => face.status.toUpperCase() === status.toUpperCase()).length;
    }

    return employee.employeeFaces.length;
  }
}
