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
  employeeWithFaces: Array<{
    employee: EmployeeResponse;
    face: EmployeeFaceResponse;
  }> = [];
  filteredEmployeeWithFaces: Array<{
    employee: EmployeeResponse;
    face: EmployeeFaceResponse;
  }> = [];
  selectedEmployee: EmployeeResponse | null = null;
  selectedFace: EmployeeFaceResponse | null = null;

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
    { label: 'Chờ duyệt', value: 'WaitingApproval', count: 0 },
    { label: 'Đã duyệt', value: 'Active', count: 0 },
    { label: 'Hết hạn', value: 'Inactive', count: 0 },
    { label: 'Từ chối', value: 'Failed', count: 0 },
    { label: 'Đang huấn luyện', value: 'PendingTraining', count: 0 },
  ];
  currentStatusFilter: string = 'all';

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25, 50];

  // Sorting settings
  sortColumn: string = 'createdDate';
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

  // Process employee and face data
  processEmployees(employees: EmployeeResponse[]): void {
    this.employees = employees;
    this.employeeWithFaces = [];

    // Extract employee faces and combine with employee data
    employees.forEach((employee) => {
      if (employee.employeeFaces && employee.employeeFaces.length > 0) {
        employee.employeeFaces.forEach((face) => {
          this.employeeWithFaces.push({
            employee: employee,
            face: face,
          });
        });
      }
    });

    this.filterEmployees();
    this.updateStatusCounts();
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
            this.processEmployees(response.data);
            this.totalItems = response.totalCount;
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

    this.filteredEmployeeWithFaces = this.employeeWithFaces.filter((item) => {
      const matchesSearch =
        item.employee.employeeName.toLowerCase().includes(searchTerm) ||
        item.employee.employeeEmail.toLowerCase().includes(searchTerm);

      let matchesStatus = true;
      if (this.currentStatusFilter !== 'all') {
        matchesStatus = item.face.status.toUpperCase() === this.currentStatusFilter.toUpperCase();
      }

      return matchesSearch && matchesStatus;
    });
  }

  // Update the count of employees in each status
  updateStatusCounts(): void {
    // Reset counts
    this.statusFilters.forEach((filter) => (filter.count = 0));

    // Count all
    this.statusFilters[0].count = this.employeeWithFaces.length;

    // Count by status
    this.employeeWithFaces.forEach((item) => {
      const statusFilter = this.statusFilters.find((filter) => filter.value === item.face.status);
      if (statusFilter) {
        statusFilter.count++;
      }
    });
  }

  filterByStatus(status: string): void {
    this.currentStatusFilter = status;
    this.currentPage = 1;

    this.filterEmployees();
  }

  // View face details
  viewFaceDetails(item: { employee: EmployeeResponse; face: EmployeeFaceResponse }): void {
    this.selectedEmployee = item.employee;
    this.selectedFace = item.face;
    this.showDetailsDialog = true;
  }

  // Close details dialog
  closeDetailsDialog(): void {
    this.showDetailsDialog = false;
    this.selectedEmployee = null;
    this.selectedFace = null;
  }

  // Approve a face
  approveFace(item: { employee: EmployeeResponse; face: EmployeeFaceResponse }): void {
    this.confirmDialogTitle = 'Phê duyệt khuôn mặt';
    this.confirmDialogMessage = `Bạn có chắc muốn phê duyệt khuôn mặt của nhân viên ${item.employee.employeeName}?`;
    this.confirmDialogType = 'approve';
    this.selectedEmployee = item.employee;
    this.selectedFace = item.face;
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.employeeFaceService.approveOrDeclineEmployeeFaces(item.face.employeeID, { status: 'ACTIVE' }).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã phê duyệt khuôn mặt thành công');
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

  // Reject a face
  rejectFace(item: { employee: EmployeeResponse; face: EmployeeFaceResponse }): void {
    this.confirmDialogTitle = 'Từ chối khuôn mặt';
    this.confirmDialogMessage = `Bạn có chắc muốn từ chối khuôn mặt của nhân viên ${item.employee.employeeName}?`;
    this.confirmDialogType = 'reject';
    this.selectedEmployee = item.employee;
    this.selectedFace = item.face;
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.employeeFaceService.approveOrDeclineEmployeeFaces(item.face.employeeID, { status: 'FAILED' }).subscribe({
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

  // Confirm dialog action
  confirmDialogAction(): void {
    if (this.confirmDialogCallback) {
      this.confirmDialogCallback();
    }
    this.showConfirmDialog = false;
  }

  // Cancel confirm dialog
  cancelConfirmDialog(): void {
    this.showConfirmDialog = false;
  }

  // Pagination methods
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

  // Sorting methods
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

  // Get status label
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
}
