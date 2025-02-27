import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Guid } from 'guid-typescript';
import { toast } from 'ngx-sonner';
import { AccessLog } from 'src/app/core/models/access-log.model';
import { AccessLogService } from 'src/app/core/services/access-log.service';
import { SignalRService } from 'src/app/core/services/signalr.service';

@Component({
  selector: 'app-access-log-company',
  templateUrl: './access-log-company.component.html',
  styleUrl: './access-log-company.component.scss'
})
export class AccessLogCompanyComponent implements OnInit {
  accessLogs: AccessLog[] = [];
  isLoading: boolean = false;
  companyId: string = '';
  searchForm!: FormGroup;
  searchTerm: string = '';
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilters: boolean = false;
  filterConfig = {
    employeeName: '',
    employeeEmail: '',
    accessType: '',
    timestamp: ''
  };
  isModalOpen: boolean = false;
  isModalLoading: boolean = false;
  selectedAccessLog?: AccessLog;
  selectedTab: 'accessInfo' | 'employeeInfo' = 'accessInfo';
  today: Date = new Date();

  constructor(
    private accessLogService: AccessLogService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private signalRService: SignalRService
  ) {
    this.initializeForm();
  }

  private initializeForm(): void {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });
  }

  ngOnInit(): void {
    this.signalRService.startConnection();
    this.signalRService.addAccessLogListener((data: any) => {
      if (data.companyId && data.companyId.toString().toLowerCase() === this.companyId.toString().toLowerCase()) {
        console.log('Adding to company view:', data);
        this.accessLogs.unshift(data);
        this.totalItems++;
      }
      console.log(data);
    });
    this.route.queryParams.subscribe(params => {
      if (params['companyId']) {
        this.companyId = params['companyId'];
        this.loadData();
      }
    });
  }

  onSearch(event: any): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.currentPage = 1;
    this.loadData();
  }

  loadData(): void {
    if (!this.companyId) return;
    this.isLoading = true;
    const searchTerm = this.searchTerm;
    this.accessLogService.getGatesByCompany(
      this.companyId,
      this.currentPage,
      this.pageSize,
      this.sortColumn,
      this.sortDirection,
      searchTerm
    ).subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data;

          if (this.filterConfig.employeeName) {
            filteredData = filteredData.filter(log =>
              log.employee?.employeeName.toLowerCase().includes(this.filterConfig.employeeName.toLowerCase())
            );
          }
          if (this.filterConfig.employeeEmail) {
            filteredData = filteredData.filter(log =>
              log.employee?.employeeEmail.toLowerCase().includes(this.filterConfig.employeeEmail.toLowerCase())
            );
          }
          if (this.filterConfig.accessType) {
            filteredData = filteredData.filter(log =>
              log.accessType === this.filterConfig.accessType
            );
          }

          if (this.filterConfig.timestamp) {
            filteredData = filteredData.filter(log => {
              const logDateObj = new Date(log.timestamp);
              // Lấy định dạng YYYY-MM-DD theo giờ địa phương
              const year = logDateObj.getFullYear();
              const month = ('0' + (logDateObj.getMonth() + 1)).slice(-2);
              const day = ('0' + logDateObj.getDate()).slice(-2);
              const formattedLogDate = `${year}-${month}-${day}`;
              return formattedLogDate === this.filterConfig.timestamp;
            });
          }

          this.accessLogs = filteredData;
          this.totalItems = response.totalCount;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách nhật ký truy cập');
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách nhật ký truy cập');
        this.isLoading = false;
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadData();
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.loadData();
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.loadData();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
  }

  resetFilters(): void {
    this.filterConfig = {
      employeeName: '',
      employeeEmail: '',
      accessType: '',
      timestamp: ''
    };
    this.loadData();
  }

  openModal(accessLogId: Guid): void {
    this.isModalOpen = true;
    this.isModalLoading = true;
    this.selectedTab = 'accessInfo';
    this.selectedAccessLog = undefined;
    this.accessLogService.getAccessLogDetail(accessLogId.toString()).subscribe({
      next: (response) => {
        if (response.success) {
          this.selectedAccessLog = response.data;
        } else {
          toast.error(response.message || 'Không lấy được chi tiết nhật ký truy cập');
        }
        this.isModalLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải chi tiết nhật ký truy cập');
        this.isModalLoading = false;
      }
    });
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.selectedAccessLog = undefined;
  }
}

