import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AccessLog } from 'src/app/core/models/access-log.model';
import { AccessLogService } from 'src/app/core/services/access-log.service';

@Component({
  selector: 'app-access-log',
  templateUrl: './access-log.component.html',
  styleUrls: ['./access-log.component.scss']
})
export class AccessLogComponent implements OnInit {
  accessLogs: AccessLog[] = [];
  isLoading: boolean = false;
  gateId: string = '';
  searchForm!: FormGroup;
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private accessLogService: AccessLogService,
    private route: ActivatedRoute,
    private fb: FormBuilder
  ) {
    this.initializeForm();
  }

  private initializeForm(): void {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });
  }

  ngOnInit(): void {
    this.setupSearch();

    this.route.queryParams.subscribe(params => {
      if (params['gateId']) {
        this.gateId = params['gateId'];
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
      .subscribe(() => {
        this.currentPage = 1;
        this.loadData();
      });
  }

  loadData(): void {
    if (!this.gateId) return;

    this.isLoading = true;
    const searchTerm = this.searchForm.get('searchTerm')?.value || '';

    this.accessLogService.getGatesByRoom(
      this.gateId,
      this.currentPage,
      this.pageSize,
      this.sortColumn,
      this.sortDirection,
      searchTerm
    ).subscribe({
      next: (response) => {
        if (response.success) {
          this.accessLogs = response.data;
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
}
