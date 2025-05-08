import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CompanyService } from 'src/app/core/services/company.service';
import { Company } from 'src/app/core/models/company.model';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { toast } from 'ngx-sonner';
import { CompanyModelResponse } from 'src/app/core/models/company-model-response';
import { CompanyAIService } from 'src/app/core/services/company-model.service';
import { Router } from '@angular/router';
import { Guid } from 'guid-typescript';

type ConfirmDialogCallback = () => void;

@Component({
  selector: 'app-company-models',
  templateUrl: './company-models.component.html',
  styleUrls: ['./company-models.component.scss'],
})
export class CompanyModelComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('tabsContainer') tabsContainer!: ElementRef;
  // Company data
  companies: Company[] = [];
  filteredCompanies: Company[] = [];
  selectedCompany: Company | null = null;
  showCompanyDropdown: boolean = false;
  companySearchTerm: string = '';

  // Tab pagination
  tabsPerPage: number = 8; // Adjust based on your UI
  currentTabPage: number = 0;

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

  showUpdateDialog: boolean = false;
  updateForm!: FormGroup;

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
    private router: Router,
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

    // Close dropdown when clicking outside
    document.addEventListener('click', this.handleDocumentClick.bind(this));
  }

  ngAfterViewInit(): void {
    if (this.selectedCompany && this.tabsContainer) {
      setTimeout(() => this.scrollToTab(this.selectedCompany!.id!), 100);
    }
  }

  ngOnDestroy(): void {
    // Clean up event listeners
    document.removeEventListener('click', this.handleDocumentClick.bind(this));
  }

  handleDocumentClick(event: MouseEvent): void {
    if (this.showCompanyDropdown && !(event.target as Element).closest('.company-dropdown')) {
      this.hideCompanyDropdown();
    }
  }

  hideCompanyDropdown(): void {
    this.showCompanyDropdown = false;
  }
  toggleCompanyDropdown(): void {
    this.showCompanyDropdown = !this.showCompanyDropdown;
  }

  // Tab scrolling methods
  scrollTabsLeft(): void {
    if (this.tabsContainer) {
      this.tabsContainer.nativeElement.scrollLeft -= 300;
    }
  }

  scrollTabsRight(): void {
    if (this.tabsContainer) {
      this.tabsContainer.nativeElement.scrollLeft += 300;
    }
  }

  // Scroll to specific tab
  scrollToTab(companyId: Guid): void {
    setTimeout(() => {
      if (this.tabsContainer) {
        const tabElement = document.getElementById(`company-tab-${companyId}`);
        if (tabElement) {
          const containerRect = this.tabsContainer.nativeElement.getBoundingClientRect();
          const tabRect = tabElement.getBoundingClientRect();

          // Calculate position to center the tab
          const scrollPosition = tabElement.offsetLeft - containerRect.width / 2 + tabRect.width / 2;
          this.tabsContainer.nativeElement.scrollLeft = scrollPosition;
        }
      }
    }, 100); // Small delay to ensure DOM is updated
  }

  // Tab pagination methods
  getTabPages(): number[] {
    const pageCount = Math.ceil(this.filteredCompanies.length / this.tabsPerPage);
    return Array(pageCount)
      .fill(0)
      .map((_, i) => i);
  }

  goToTabPage(pageIndex: number): void {
    this.currentTabPage = pageIndex;
    const startIdx = pageIndex * this.tabsPerPage;

    if (this.filteredCompanies[startIdx]) {
      // Scroll to the first tab of this page
      this.scrollToTab(this.filteredCompanies[startIdx].id!);
    }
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

  filterCompanies(): void {
    if (!this.companySearchTerm.trim()) {
      this.filteredCompanies = this.companies;
    } else {
      const searchTerm = this.companySearchTerm.toLowerCase();
      this.filteredCompanies = this.companies.filter((company) =>
        company.companyName.toLowerCase().includes(searchTerm),
      );
    }
    this.currentTabPage = 0; // Reset to first page when filtering
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.companyService.getCompanies().subscribe({
      next: (response) => {
        if (response.success) {
          this.companies = response.data;
          this.filteredCompanies = [...this.companies]; // Initialize filtered list
          if (this.companies.length > 0) {
            this.selectCompany(this.companies[0]);
          }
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

  selectCompany(company: Company): void {
    this.selectedCompany = company;
    this.currentPage = 1; // Reset pagination for models
    this.currentStatusFilter = 'all';
    this.loadModels();

    // Scroll to the selected tab
    this.scrollToTab(company.id!);
  }

  loadModels(): void {
    if (!this.selectedCompany) return;

    this.isLoading = true;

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

  // View model details
  viewModelDetails(model: CompanyModelResponse): void {
    this.selectedModel = model;
    this.showDetailsDialog = true;
  }

  // Close details dialog
  closeDetailsDialog(): void {
    this.showDetailsDialog = false;
    this.selectedModel = null;
  }

  confirmRetryTraining(model: CompanyModelResponse): void {
    this.confirmDialogTitle = 'Thử lại huấn luyện Model AI';
    this.confirmDialogMessage = `Bạn có chắc muốn thử lại huấn luyện cho model "${model.modelName} (${model.version})"?`;
    this.confirmDialogType = 'train';
    this.confirmDialogCallback = (): void => {
      this.isLoading = true;
      this.companyAIService.retryTraining(this.selectedCompany!.id!).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã gửi yêu cầu retry training thành công');
            this.loadModels();
          } else {
            toast.error(response.message || 'Đã có lỗi khi gửi yêu cầu retry training');
          }
          this.isLoading = false;
        },
        error: (err) => {
          toast.error(err.message || 'Lỗi hệ thống khi gửi retry');
          this.isLoading = false;
        },
      });
    };
    this.showConfirmDialog = true;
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
    if (!this.selectedModel || !this.selectedModel.trainingMetrics) {
      return [];
    }

    try {
      const rawMetrics = this.selectedModel.trainingMetrics;

      // Nếu đã là object, không cần parse nữa
      const metrics = typeof rawMetrics === 'string' ? JSON.parse(rawMetrics) : rawMetrics;

      return Object.entries(metrics).map(([key, value]) => {
        const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

        let formattedValue: string | number;
        if (typeof value === 'number') {
          formattedValue = value > 1 ? value.toFixed(0) : (value * 100).toFixed(1) + '%';
        } else {
          formattedValue = String(value);
        }

        return {
          key: formattedKey,
          value: formattedValue,
        };
      });
    } catch (e) {
      console.error('Error parsing trainingMetrics:', e);
      return [
        {
          key: 'Metrics Error',
          value: 'Không thể phân tích dữ liệu',
        },
      ];
    }
  }

  goToContactPage(): void {
    this.router.navigate(['/landing/contact']);
  }

  openUpdateDialog(model: CompanyModelResponse): void {
    this.selectedModel = model;
    this.updateForm = this.fb.group({
      modelName: [model.modelName, [Validators.required]],
      modelVersion: [model.version, [Validators.required]],
    });
    this.showUpdateDialog = true;
  }

  updateModelInfo(): void {
    if (this.updateForm.invalid || !this.selectedModel) return;

    const { modelName, modelVersion } = this.updateForm.value;
    this.isLoading = true;
    this.companyAIService
      .updateModelInfo(this.selectedModel.id, {
        modelName,
        modelVersion,
      })
      .subscribe({
        next: (res) => {
          if (res.success) {
            toast.success('Cập nhật thông tin model thành công');
            this.loadModels();
          } else {
            toast.error(res.message || 'Cập nhật thất bại');
          }
          this.isLoading = false;
          this.showUpdateDialog = false;
        },
        error: (err) => {
          toast.error(err.message || 'Có lỗi xảy ra khi cập nhật model');
          this.isLoading = false;
          this.showUpdateDialog = false;
        },
      });
  }
}
