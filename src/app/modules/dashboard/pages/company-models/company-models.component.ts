import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CompanyService } from 'src/app/core/services/company.service';
import { Company } from 'src/app/core/models/company.model';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { toast } from 'ngx-sonner';
import { CompanyModelResponse } from 'src/app/core/models/company-model-response';
import { CompanyAIService } from 'src/app/core/services/company-model.service';
import { DatePipe, NgClass, NgFor, NgIf } from '@angular/common';

type ConfirmDialogCallback = () => void;

@Component({
  selector: 'app-company-models',
  templateUrl: './company-models.component.html',
  styleUrls: ['./company-models.component.scss'],
  standalone: true,
  imports: [FormsModule, NgClass, NgIf, ReactiveFormsModule, DatePipe, NgFor],
})
export class CompanyModelComponent implements OnInit, AfterViewInit {
  @ViewChild('companyTabsContainer') companyTabsContainer!: ElementRef;
  // Company data
  companies: Company[] = [];
  selectedCompany: Company | null = null;
  showCompanyDropdown: boolean = false;
  canScrollLeft: boolean = false;
  canScrollRight: boolean = false;

  // Model data
  models: CompanyModelResponse[] = [];
  filteredModels: CompanyModelResponse[] = [];
  selectedModel: CompanyModelResponse | null = null;

  // UI state
  isLoading: boolean = false;
  showDetailsDialog: boolean = false;
  showConfirmDialog: boolean = false;
  showVersionDialog: boolean = false;
  confirmDialogTitle: string = '';
  confirmDialogMessage: string = '';
  confirmDialogType: 'deploy' | 'train' = 'deploy';
  confirmDialogCallback: ConfirmDialogCallback | null = null;

  // Forms
  searchForm: FormGroup;
  versionForm: FormGroup;

  // Status filters
  statusFilters = [
    { label: 'Tất cả', value: 'all', count: 0 },
    { label: 'Đang huấn luyện', value: 'Training', count: 0 },
    { label: 'Sẵn sàng', value: 'Active', count: 0 },
    { label: 'Lỗi', value: 'Failed', count: 0 },
    { label: 'Đang triển khai', value: 'Deployed', count: 0 },
  ];
  currentStatusFilter: string = 'all';

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25, 50];

  // Sorting settings
  sortColumn: string = 'trainedDate';
  sortDirection: 'asc' | 'desc' = 'desc';

  constructor(
    private companyService: CompanyService,
    private companyAIService: CompanyAIService,
    private fb: FormBuilder,
    private cd: ChangeDetectorRef,
  ) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });

    this.versionForm = this.fb.group({
      modelVersion: ['1.0', [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadCompanies();
  }

  ngAfterViewInit(): void {
    // Kiểm tra nếu có thể scroll sau khi view đã được khởi tạo
    this.checkScrollability();
  }

  // Hàm lắng nghe sự kiện resize của cửa sổ
  @HostListener('window:resize')
  onResize(): void {
    this.checkScrollability();
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage = 1;
        this.filterModels();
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

          // Kiểm tra scrollability sau khi có dữ liệu
          setTimeout(() => {
            this.checkScrollability();
          }, 100);
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách công ty');
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách công ty');
        this.isLoading = false;
      },
    });
  }

  // Kiểm tra khả năng scroll của container tabs
  checkScrollability(): void {
    if (this.companyTabsContainer) {
      const element = this.companyTabsContainer.nativeElement;
      this.canScrollLeft = element.scrollLeft > 0;
      this.canScrollRight = element.scrollLeft < element.scrollWidth - element.clientWidth;
      this.cd.detectChanges();
    }
  }

  // Scroll tabs sang trái hoặc phải
  scrollCompanyTabs(direction: 'left' | 'right'): void {
    if (this.companyTabsContainer) {
      const element = this.companyTabsContainer.nativeElement;
      const scrollAmount = 200; // Số lượng pixel để scroll mỗi lần

      if (direction === 'left') {
        element.scrollLeft -= scrollAmount;
      } else {
        element.scrollLeft += scrollAmount;
      }

      // Cập nhật trạng thái sau khi scroll
      setTimeout(() => {
        this.checkScrollability();
      }, 100);
    }
  }

  toggleCompanyDropdown(): void {
    this.showCompanyDropdown = !this.showCompanyDropdown;
  }

  selectCompany(company: Company): void {
    this.selectedCompany = company;
    this.currentPage = 1;
    this.currentStatusFilter = 'all';
    this.loadModels();

    // Đóng dropdown nếu đang mở
    this.showCompanyDropdown = false;
  }

  loadModels(): void {
    if (!this.selectedCompany) return;

    this.isLoading = true;
    this.cd.markForCheck();

    this.companyAIService.getCompanyModels(this.selectedCompany.id!).subscribe({
      next: (response) => {
        if (response.success) {
          this.models = response.data;
          this.filterModels();
          this.updateStatusCounts();
          this.totalItems = this.models.length;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách models');
        }
        this.isLoading = false;
        this.cd.markForCheck();
      },
      error: (error) => {
        toast.error(error.message || 'Đã có lỗi xảy ra khi tải danh sách models');
        this.isLoading = false;
      },
    });
  }

  filterModels(): void {
    const searchTerm = this.searchForm.get('searchTerm')?.value.toLowerCase() || '';

    // First filter by search term and status
    let filtered = this.models.filter((model) => {
      const matchesSearch =
        (model.modelName?.toLowerCase() || '').includes(searchTerm) ||
        (model.version?.toLowerCase() || '').includes(searchTerm);

      let matchesStatus = true;
      if (this.currentStatusFilter !== 'all') {
        matchesStatus = model.status.toString() === this.currentStatusFilter;
      }

      return matchesSearch && matchesStatus;
    });

    // Apply sorting
    filtered = this.sortModels(filtered);

    // Apply pagination
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.filteredModels = filtered.slice(startIndex, endIndex);
  }

  sortModels(models: CompanyModelResponse[]): CompanyModelResponse[] {
    return models.sort((a, b) => {
      let valueA: any;
      let valueB: any;

      // Handle different column types
      switch (this.sortColumn) {
        case 'trainedDate':
        case 'createdDate':
          valueA = new Date(a[this.sortColumn as keyof CompanyModelResponse] as string).getTime();
          valueB = new Date(b[this.sortColumn as keyof CompanyModelResponse] as string).getTime();
          break;
        case 'status':
        case 'totalFacesCount':
        case 'totalEmployeesCount':
          valueA = Number(a[this.sortColumn as keyof CompanyModelResponse]);
          valueB = Number(b[this.sortColumn as keyof CompanyModelResponse]);
          break;
        default:
          valueA = String(a[this.sortColumn as keyof CompanyModelResponse] || '').toLowerCase();
          valueB = String(b[this.sortColumn as keyof CompanyModelResponse] || '').toLowerCase();
      }

      // Apply sort direction
      if (this.sortDirection === 'asc') {
        return valueA > valueB ? 1 : valueA < valueB ? -1 : 0;
      } else {
        return valueA < valueB ? 1 : valueA > valueB ? -1 : 0;
      }
    });
  }

  // Update the count of models in each status
  updateStatusCounts(): void {
    // Reset counts
    this.statusFilters.forEach((filter) => (filter.count = 0));

    // Count all
    this.statusFilters[0].count = this.models.length;

    // Count by status
    this.models.forEach((model) => {
      const statusFilter = this.statusFilters.find((filter) => filter.value === model.status.toString());
      if (statusFilter) {
        statusFilter.count++;
      }
    });
  }

  filterByStatus(status: string): void {
    this.currentStatusFilter = status;
    this.currentPage = 1;
    this.filterModels();
  }

  viewModelDetails(model: CompanyModelResponse): void {
    try {
      const cloned: CompanyModelResponse = {
        ...model,
        // Đảm bảo trainingMetrics là chuỗi JSON
        trainingMetrics:
          typeof model.trainingMetrics === 'object' ? JSON.stringify(model.trainingMetrics) : model.trainingMetrics,
      };

      this.selectedModel = cloned;
      this.showDetailsDialog = true;
      this.cd.detectChanges(); // bắt buộc cập nhật
    } catch (error) {
      console.error('Error opening model details:', error);
      toast.error('Có lỗi khi mở chi tiết model');
    }
  }

  // Close details dialog
  closeDetailsDialog(): void {
    this.showDetailsDialog = false;
    // Để tránh lỗi ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.selectedModel = null;
      this.cd.markForCheck(); // Thay cho detectChanges
    });
  }

  // Deploy a model
  deployModel(model: CompanyModelResponse): void {
    this.confirmDialogTitle = 'Triển khai Model AI';
    this.confirmDialogMessage = `Bạn có chắc muốn triển khai model "${model.modelName} (${model.version})" lên các thiết bị edge?`;
    this.confirmDialogType = 'deploy';
    this.selectedModel = model;
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.companyAIService.deployModel(this.selectedCompany!.id!, model.id).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã gửi yêu cầu triển khai model thành công');
            this.loadModels();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi triển khai model');
          }
          this.isLoading = false;
        },
        error: (error) => {
          toast.error(error.message || 'Đã có lỗi xảy ra khi triển khai model');
          this.isLoading = false;
        },
      });
    };
    this.showConfirmDialog = true;
  }

  // Start training a new model
  startNewTraining(): void {
    this.showVersionDialog = true;
  }

  confirmTraining(): void {
    if (this.versionForm.invalid) {
      return;
    }

    const modelVersion = this.versionForm.get('modelVersion')?.value;

    this.confirmDialogTitle = 'Huấn luyện Model AI mới';
    this.confirmDialogMessage = `Bạn có chắc muốn bắt đầu huấn luyện model mới với phiên bản "${modelVersion}"?`;
    this.confirmDialogType = 'train';
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.companyAIService.startTraining(this.selectedCompany!.id!, { modelVersion }).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã bắt đầu quá trình huấn luyện model mới');
            this.loadModels();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi bắt đầu huấn luyện model');
          }
          this.isLoading = false;
        },
        error: (error) => {
          toast.error(error.message || 'Đã có lỗi xảy ra khi bắt đầu huấn luyện model');
          this.isLoading = false;
        },
      });
    };

    this.cancelVersionDialog();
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

  // Cancel version dialog
  cancelVersionDialog(): void {
    this.showVersionDialog = false;
  }

  // Pagination methods
  onPageChange(page: number): void {
    this.currentPage = page;
    this.filterModels();
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.filterModels();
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
    this.filterModels();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'Training':
        return 'Đang huấn luyện';
      case 'Active':
        return 'Sẵn sàng';
      case 'Failed':
        return 'Lỗi';
      case 'Deployed':
        return 'Đang triển khai';
      default:
        return 'Không xác định';
    }
  }

  isTrainingAvailable(): boolean {
    return !this.models.some((model) => model.status === 'Training');
  }

  getMetricsArray(): Array<{ key: string; value: string | number }> {
    try {
      const raw = this.selectedModel?.trainingMetrics;

      if (!raw || typeof raw !== 'string') return [];

      const metrics = JSON.parse(raw);

      if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) return [];

      return Object.entries(metrics).map(([key, value]) => {
        const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

        const formattedValue =
          typeof value === 'number'
            ? value > 1 || Number.isInteger(value)
              ? value.toFixed(0)
              : (value * 100).toFixed(1) + '%'
            : String(value ?? '');

        return { key: formattedKey, value: formattedValue };
      });
    } catch (e) {
      console.error('Failed to parse trainingMetrics:', e);
      return [];
    }
  }
}
