import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Gate, GateStatus } from 'src/app/core/models/gate.model';
import { GateService } from 'src/app/core/services/gate.service';

@Component({
  selector: 'app-gate',
  templateUrl: './gate.component.html',
  styleUrl: './gate.component.scss'
})
export class GateComponent implements OnInit {
  // Lists and core data
  gates: Gate[] = [];
  searchTerm: string = '';
  showFilters: boolean = false;
  filterConfig: any = {
    gateName: '',
    gateStatus: ''
  };
  gateStatusLabels: Record<GateStatus, string> = {
    [GateStatus.Active]: 'Hoạt động',
    [GateStatus.Inactive]: 'Không hoạt động',
    [GateStatus.Maintenance]: 'Bảo trì'
  };

  // State management
  isLoading: boolean = false;
  roomId: string = '';
  searchForm!: FormGroup;
  gateId: string = '';

  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];

  // Sorting
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private gateService: GateService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.route.params.subscribe(params => {
      this.gateId = params['gateId'];
    });

    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });
  }

  ngOnInit(): void {
    this.setupSearch();

    this.route.queryParams.subscribe(params => {
      if (params['roomId']) {
        this.roomId = params['roomId'];
        this.loadData();
      }
    });
  }

  setupSearch(): void {
    this.searchForm.get('searchTerm')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe((value) => {
        this.searchTerm = value;
        this.currentPage = 1;
        this.loadData();
      });
  }

  loadData(): void {
    if (!this.roomId) return;

    this.isLoading = true;
    const searchTerm = this.searchTerm;

    this.gateService.getGatesByRoom(
      this.roomId,
      this.currentPage,
      this.pageSize,
      this.sortColumn,
      this.sortDirection,
      searchTerm
    ).subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data;

          // Áp dụng filter theo tên cửa nếu có
          if (this.filterConfig.gateName) {
            filteredData = filteredData.filter(gate =>
              gate.gateName.toLowerCase().includes(this.filterConfig.gateName.toLowerCase())
            );
          }
          // Áp dụng filter theo trạng thái cửa nếu có
          if (this.filterConfig.gateStatus) {
            filteredData = filteredData.filter(gate =>
              gate.gateStatus.toLowerCase() === this.filterConfig.gateStatus.toLowerCase()
            );
          }

          this.gates = filteredData;
          this.totalItems = response.totalCount; // hoặc filteredData.length nếu dữ liệu không có phân trang sau filter
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách cửa');
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách cửa');
        this.isLoading = false;
      }
    });
  }

  onSearch(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 1;
    this.loadData();
  }

  // Hàm toggle ẩn/hiện bộ lọc
  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  // Áp dụng bộ lọc
  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
  }

  // Đặt lại bộ lọc
  resetFilters(): void {
    this.filterConfig = {
      gateName: '',
      gateStatus: ''
    };
    this.loadData();
  }

  // Pagination handlers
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

  // Sorting handlers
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

  getGateStatusLabel(status: GateStatus): string {
    return this.gateStatusLabels[status] || status;
  }

  navigateToAccessLog(gate: Gate): void {
    this.router.navigate(['/my-organization/access-log'], { queryParams: { gateId: gate.gateID } });
  }
}