import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import saveAs from 'file-saver';
import * as XLSX from 'xlsx';
import { Guid } from 'guid-typescript';
import { toast } from 'ngx-sonner';
import { AccessLog } from 'src/app/core/models/access-log.model';
import { AccessLogService } from 'src/app/core/services/access-log.service';
import { GateService } from 'src/app/core/services/gate.service';
import { SignalRService } from 'src/app/core/services/signalr.service';

interface DayGroup {
  date: Date;
  label: string;
  logs: AccessLog[];
}

type RangeType = 'TUAN' | 'THANG';

@Component({
  selector: 'app-access-log',
  templateUrl: './access-log.component.html',
  styleUrls: ['./access-log.component.scss']
})
export class AccessLogComponent implements OnInit {
  accessLogs: AccessLog[] = [];
  groupedLogs: DayGroup[] = [];
  isLoading: boolean = false;
  gateId: string = '';
  gateName: string = '';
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
  currentRange: RangeType = 'TUAN';

  constructor(
    private accessLogService: AccessLogService,
    private gateService: GateService,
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
      if (data.gateID && data.gateID.toString().toLowerCase() === this.gateId.toString().toLowerCase()) {
        console.log('Adding to gate view:', data);
        this.accessLogs.unshift(data);
        this.totalItems++;
        this.groupAccessLogsByDate();
      }
    });
    this.route.queryParams.subscribe(params => {
      if (params['gateId']) {
        this.gateId = params['gateId'];
        this.loadData();
      }
    });
    this.gateService.getGateById(Guid.parse(this.gateId)).subscribe({
      next: (resp) => {
        if (resp.success) {
          this.gateName = resp.data.gateName;
        }
      },
    });
  }

  changeRange(range: RangeType): void {
    if (this.currentRange !== range) {
      this.currentRange = range;
      this.currentPage = 1;
      this.loadData();
    }
  }

  onSearch(event: any): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.currentPage = 1;
    this.loadData();
  }

  getAllLogsCount(): number {
    return this.groupedLogs.reduce((total, group) => total + group.logs.length, 0);
  }

  loadData(): void {
    if (!this.gateId) return;
    this.isLoading = true;
    const endDate = new Date();
    let startDate = new Date();
    if (this.currentRange === 'TUAN') {
      startDate.setDate(startDate.getDate() - 7);
    } else {
      startDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    }
    const searchTerm = this.searchTerm;
    this.accessLogService.getAccessLogByGate(
      this.gateId,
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

          // Filter by date range based on selected range (week or month)
          filteredData = filteredData.filter(log => {
            const logDate = new Date(log.timestamp);
            return logDate >= startDate && logDate <= endDate;
          });

          this.accessLogs = filteredData;
          this.totalItems = response.totalCount;
          this.groupAccessLogsByDate();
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

  groupAccessLogsByDate(): void {
    // Reset groups
    this.groupedLogs = [];

    if (!this.accessLogs.length) return;

    // Sort logs by date (newest first)
    const sortedLogs = [...this.accessLogs].sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // Group by date
    const groups: { [key: string]: AccessLog[] } = {};

    sortedLogs.forEach(log => {
      const date = new Date(log.timestamp);
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }

      groups[dateKey].push(log);
    });

    // Create day groups with formatted labels
    const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    Object.keys(groups).forEach(dateKey => {
      const [year, month, day] = dateKey.split('-').map(Number);
      const date = new Date(year, month, day);
      let label = '';

      // Format the date nicely
      const dayFormatted = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
      const weekday = weekdays[date.getDay()];

      // Today, Yesterday, 2 days ago, or weekday + date
      if (date.getTime() === today.getTime()) {
        label = `HÔM NAY - ${dayFormatted}`;
      } else if (date.getTime() === yesterday.getTime()) {
        label = `HÔM QUA - ${dayFormatted}`;
      } else if (date.getTime() === twoDaysAgo.getTime()) {
        label = `2 NGÀY TRƯỚC - ${dayFormatted}`;
      } else {
        const daysAgo = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        if (daysAgo > 2 && daysAgo <= 7) {
          label = `${daysAgo} NGÀY TRƯỚC - ${dayFormatted}`;
        } else {
          label = `${weekday} ${dayFormatted}`;
        }
      }

      this.groupedLogs.push({
        date,
        label,
        logs: groups[dateKey]
      });
    });

    // Sort groups by date (newest first)
    this.groupedLogs.sort((a, b) => b.date.getTime() - a.date.getTime());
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

  exportToExcelFancy(): void {
    const aoa: any[][] = [];
    const merges: XLSX.Range[] = [];
    let currentRow = 0;

    for (const dayGroup of this.groupedLogs) {
      aoa[currentRow] = [dayGroup.label, null, null, null, null];
      merges.push({
        s: { r: currentRow, c: 0 },
        e: { r: currentRow, c: 4 }
      });
      currentRow++;
      aoa[currentRow] = ['Họ và Tên', 'Email', 'Ngày', 'Giờ', 'Loại truy cập'];
      currentRow++;

      for (const log of dayGroup.logs) {
        const dateObj = new Date(log.timestamp);
        const dateStr = this.formatDateDDMMYYYY(dateObj);
        const timeStr = this.formatTimeHHMM(dateObj);

        aoa[currentRow] = [
          log.employee?.employeeName || '',
          log.employee?.employeeEmail || '',
          dateStr,
          timeStr,
          log.accessType
        ];
        currentRow++;
      }
    }
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(aoa);

    worksheet['!merges'] = merges;

    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 25 },
      { wch: 12 },
      { wch: 10 },
      { wch: 15 }
    ];

    const workbook: XLSX.WorkBook = {
      SheetNames: ['AccessLogs'],
      Sheets: {
        'AccessLogs': worksheet
      }
    };
    const fileName = `AccessLogs_${this.gateName}`;
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, fileName);
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const EXCEL_TYPE =
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
    const EXCEL_EXTENSION = '.xlsx';
    const data: Blob = new Blob([buffer], { type: EXCEL_TYPE });
    saveAs(
      data,
      fileName + '_' + new Date().getTime() + EXCEL_EXTENSION
    );
  }

  private formatDateDDMMYYYY(date: Date): string {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  private formatTimeHHMM(date: Date): string {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}