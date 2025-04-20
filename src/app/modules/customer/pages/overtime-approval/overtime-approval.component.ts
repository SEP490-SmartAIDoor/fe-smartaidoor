import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { CompanyService } from 'src/app/core/services/company.service';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { toast } from 'ngx-sonner';
import { Company } from 'src/app/core/models/company.model';
import { ApprovalStatus, EmployeeSchedule, ScheduleType } from 'src/app/core/models/employee-schedule.model';
import { EmployeeScheduleService } from 'src/app/core/services/employee-schedule.service';

type ConfirmDialogCallback = () => void;

@Component({
  selector: 'app-overtime-approval',
  templateUrl: './overtime-approval.component.html',
  styleUrl: './overtime-approval.component.scss',
})
export class OvertimeApprovalComponent implements OnInit {
  // Company data
  companies: Company[] = [];
  selectedCompany: Company | null = null;

  // OT Request data
  overtimeRequests: EmployeeSchedule[] = [];
  filteredRequests: EmployeeSchedule[] = [];
  selectedRequest: EmployeeSchedule | null = null;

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
    { label: 'Chờ duyệt', value: ApprovalStatus.PENDING, count: 0 },
    { label: 'Đã duyệt', value: ApprovalStatus.APPROVED, count: 0 },
    { label: 'Đã từ chối', value: ApprovalStatus.REJECTED, count: 0 },
  ];
  currentStatusFilter: string = 'all';
  declineReason: string = '';

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25, 50];

  // Sorting settings
  sortColumn: string = 'timestamp';
  sortDirection: 'asc' | 'desc' = 'desc';

  constructor(
    private companyService: CompanyService,
    private employeeScheduleService: EmployeeScheduleService,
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
        this.filterRequests();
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
    this.loadOvertimeRequests();
  }

  loadOvertimeRequests(): void {
    if (!this.selectedCompany) return;

    this.isLoading = true;
    this.employeeScheduleService
      .getOvertimeRequests(
        this.selectedCompany.id!.toString(),
        this.currentPage,
        this.pageSize,
        this.sortColumn,
        this.sortDirection,
        this.searchForm.get('searchTerm')?.value || '',
        this.currentStatusFilter !== 'all' ? this.currentStatusFilter : null,
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.overtimeRequests = response.data.filter((req) => req.scheduleType === ScheduleType.OVERTIME);
            this.totalItems = response.totalCount;
            this.filterRequests();
            this.updateStatusCounts();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách yêu cầu làm thêm giờ');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Đã có lỗi xảy ra khi tải danh sách yêu cầu làm thêm giờ');
          this.isLoading = false;
        },
      });
  }

  filterRequests(): void {
    const searchTerm = this.searchForm.get('searchTerm')?.value.toLowerCase() || '';

    this.filteredRequests = this.overtimeRequests.filter((request) => {
      // Tìm kiếm theo tiêu đề, địa điểm hoặc các thông tin khác
      const matchesSearch =
        request.title.toLowerCase().includes(searchTerm) ||
        (request.locationAddress && request.locationAddress.toLowerCase().includes(searchTerm));

      // Lọc theo trạng thái
      if (this.currentStatusFilter === 'all') {
        return matchesSearch;
      }

      return matchesSearch && request.approvalStatus === this.currentStatusFilter;
    });
  }

  updateStatusCounts(): void {
    // Reset counts
    this.statusFilters.forEach((filter) => (filter.count = 0));

    // Đếm tổng số yêu cầu
    this.statusFilters[0].count = this.overtimeRequests.length;

    // Đếm số lượng theo từng trạng thái
    this.overtimeRequests.forEach((request) => {
      const statusFilter = this.statusFilters.find((filter) => filter.value === request.approvalStatus);
      if (statusFilter) {
        statusFilter.count++;
      }
    });
  }

  filterByStatus(status: string): void {
    this.currentStatusFilter = status;
    this.currentPage = 1;
    this.loadOvertimeRequests();
  }

  viewRequestDetails(request: EmployeeSchedule): void {
    this.selectedRequest = request;
    this.showDetailsDialog = true;
  }

  closeDetailsDialog(): void {
    this.showDetailsDialog = false;
    this.selectedRequest = null;
  }

  approveOvertimeRequest(request: EmployeeSchedule): void {
    this.confirmDialogTitle = 'Phê duyệt yêu cầu làm thêm giờ';
    this.confirmDialogMessage = `Bạn có chắc muốn phê duyệt yêu cầu làm thêm giờ này?`;
    this.confirmDialogType = 'approve';
    this.declineReason = '';
    this.selectedRequest = request;
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.employeeScheduleService.approveOvertimeRequest(request.scheduleID, true).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã phê duyệt yêu cầu làm thêm giờ thành công');
            this.loadOvertimeRequests();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi phê duyệt yêu cầu làm thêm giờ');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Đã có lỗi xảy ra khi phê duyệt yêu cầu làm thêm giờ');
          this.isLoading = false;
        },
      });
    };
    this.showConfirmDialog = true;
  }

  rejectOvertimeRequest(request: EmployeeSchedule): void {
    this.confirmDialogTitle = 'Từ chối yêu cầu làm thêm giờ';
    this.confirmDialogMessage = `Bạn có chắc muốn từ chối yêu cầu làm thêm giờ này?`;
    this.confirmDialogType = 'reject';
    this.selectedRequest = request;
    this.declineReason = '';
    this.confirmDialogCallback = (): void => {
      if (!this.declineReason.trim()) {
        toast.error('Vui lòng nhập lý do từ chối');
        return;
      }
      this.isLoading = true;
      this.employeeScheduleService.approveOvertimeRequest(request.scheduleID, false, this.declineReason).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã từ chối yêu cầu làm thêm giờ thành công');
            this.loadOvertimeRequests();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi từ chối yêu cầu làm thêm giờ');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Đã có lỗi xảy ra khi từ chối yêu cầu làm thêm giờ');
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
    this.loadOvertimeRequests();
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.loadOvertimeRequests();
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
    this.loadOvertimeRequests();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case ApprovalStatus.PENDING:
        return 'Chờ duyệt';
      case ApprovalStatus.APPROVED:
        return 'Đã duyệt';
      case ApprovalStatus.REJECTED:
        return 'Đã từ chối';
      default:
        return status;
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case ApprovalStatus.PENDING:
        return 'bg-yellow-100 text-yellow-800';
      case ApprovalStatus.APPROVED:
        return 'bg-green-100 text-green-800';
      case ApprovalStatus.REJECTED:
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  // Định dạng thời gian từ chuỗi "HH:mm:ss"
  formatTime(timeString: string): string {
    const timeParts = timeString.split(':');
    return `${timeParts[0]}:${timeParts[1]}`;
  }

  // Tính toán thời gian làm thêm
  getOvertimeDuration(startTime: string, endTime: string): string {
    const start = new Date(`1970-01-01T${startTime}Z`);
    const end = new Date(`1970-01-01T${endTime}Z`);
    const durationMs = end.getTime() - start.getTime();
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
  }
}
