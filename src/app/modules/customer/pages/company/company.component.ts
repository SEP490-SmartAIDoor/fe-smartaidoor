import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from 'src/app/core/services/company.service';
import { CompanyTypeService } from 'src/app/core/services/company-type.service';
import { Company } from 'src/app/core/models/company.model';
import { CompanyType } from 'src/app/core/models/company-type.model';
import { toast } from 'ngx-sonner';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import { Guid } from 'guid-typescript';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { OrderService } from 'src/app/core/services/order.service';
import { Order } from 'src/app/core/models/order.model';
import { Users } from 'src/app/modules/uikit/pages/table/model/users.model';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { Organization } from 'src/app/core/models/organization.model';

@Component({
  selector: 'app-company',
  templateUrl: './company.component.html',
})
export class CompanyComponent implements OnInit {
  companies: Company[] = [];
  filteredCompanies: Company[] = [];
  companyTypes: CompanyType[] = [];
  isLoading: boolean = false;
  error: string = '';
  organizationId: Guid | null = null;
  searchForm: FormGroup;
  showCreateDialog = false;
  showUpdateDialog = false;
  showDeleteDialog = false;
  selectedCompany: Company | null = null;
  selectedCompanyId: Guid | null = null;
  showDetailsDialog = false;
  organizationName = '';
  user!: Users | null;

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];

  // Sorting settings
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Order dialog
  showOrderDialog = false;
  selectedOrder: Order | null = null;

  // Drawer state
  drawerOpen = false;

  constructor(
    private organizationService: OrganizationService,
    private companyService: CompanyService,
    private companyTypeService: CompanyTypeService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private orderService: OrderService,
    private authService: AuthenticationService,
  ) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });
  }

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
    this.setupSearch();
    this.loadCompanyTypes();

    this.route.params.subscribe((params) => {
      const orgId = params['organizationId'];
      if (orgId) {
        this.organizationId = orgId;
      }
    });

    this.loadData();
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage = 1;
        this.loadData();
      });
  }

  loadData(): void {
    this.isLoading = true;
    const searchTerm = this.searchForm.get('searchTerm')?.value || '';
    const orderBy = this.sortColumn ? `${this.sortColumn} ${this.sortDirection}` : '';

    const request$ = this.organizationId
      ? this.companyService.getPagedCompaniesByOrganization(
          this.organizationId,
          this.currentPage,
          this.pageSize,
          searchTerm,
          orderBy,
        )
      : this.companyService.getPagedCompanies(this.currentPage, this.pageSize, searchTerm, orderBy);

    request$.subscribe({
      next: (response) => {
        if (response.success) {
          this.companies = response.data;
          this.filteredCompanies = response.data;
          this.totalItems = response.totalCount;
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

  loadCompanyTypes(): void {
    this.companyTypeService.getCompanyTypes().subscribe({
      next: (response: BaseResponse<CompanyType[]>) => {
        if (response.success) {
          this.companyTypes = response.data;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách loại công ty');
        }
      },
      error: (err) => {
        toast.error(err.message || 'Đã có lỗi xảy ra khi tải danh sách loại công ty');
      },
    });
  }

  getCompanyTypeName(typeId: Guid): string {
    const companyType = this.companyTypes.find((type) => type.id === typeId);
    return companyType ? companyType.typeName : 'Loại không rõ';
  }

  formatLocation(location: any): string {
    if (!location) return 'N/A';
    return `${location.address}, ${location.district}, ${location.city}`;
  }

  // Drawer Management
  selectCompany(company: Company): void {
    this.selectedCompany = company;

    // Load organization name if available
    if (company.organizationID) {
      this.organizationService.getOrganization(company.organizationID).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.organizationName = response.data.organizationName;
          } else {
            this.organizationName = 'Không xác định';
          }
        },
        error: () => {
          this.organizationName = 'Không xác định';
        },
      });
    }

    this.drawerOpen = true;
  }

  closeDrawer(): void {
    this.drawerOpen = false;
    // Reset selected company after animation completes
    setTimeout(() => {
      if (!this.drawerOpen) {
        this.selectedCompany = null;
        this.organizationName = '';
      }
    }, 300);
  }

  // Dialog Management
  openCreateDialog(): void {
    this.showCreateDialog = true;
  }

  handleCreateDialogClosed(result: any): void {
    if (result) {
      this.companyService.createCompany(result).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Công ty đã được tạo thành công');
            this.currentPage = 1; // Reset to first page
            this.sortColumn = 'createdDate'; // Sort by creation date
            this.sortDirection = 'desc'; // Newest first
            this.loadData();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi tạo công ty');
          }
        },
        error: (error) => {
          toast.error(error.message || 'Đã có lỗi xảy ra khi tạo công ty');
          console.error('Create company error:', error);
        },
      });
    }
    this.showCreateDialog = false;
  }

  editCompany(company: Company): void {
    this.selectedCompany = company;
    this.showUpdateDialog = true;
  }

  handleUpdateDialogClosed(result: any): void {
    if (result && this.selectedCompany?.id) {
      this.companyService.updateCompany(this.selectedCompany.id, result).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Công ty đã được cập nhật thành công');

            // Cập nhật ngay lập tức dữ liệu của item được chọn
            const updatedCompanyIndex = this.companies.findIndex((c) => c.id === this.selectedCompany?.id);
            if (updatedCompanyIndex !== -1) {
              // Tạo một bản sao của mảng để trigger change detection
              const updatedCompanies = [...this.companies];
              updatedCompanies[updatedCompanyIndex] = {
                ...updatedCompanies[updatedCompanyIndex],
                ...result,
              };
              this.companies = updatedCompanies;
              this.filteredCompanies = updatedCompanies;
            }

            // Reload chi tiết của company được chọn
            this.updateSelectedCompanyAfterEdit(this.selectedCompany!.id!);
          } else {
            toast.error(response.message || 'Dã có lỗi xảy ra khi cập nhật công ty');
          }
        },
        error: (error) => {
          toast.error(error.message || 'Đã có lỗi xảy ra khi cập nhật công ty');
        },
      });
    }
    this.showUpdateDialog = false;
  }

  updateSelectedCompanyAfterEdit(companyId: Guid): void {
    if (!companyId) return;

    // Gọi API để lấy thông tin công ty mới nhất
    this.companyService.getCompanyById(companyId).subscribe({
      next: (response) => {
        if (response.success) {
          // Cập nhật selectedCompany với toàn bộ dữ liệu mới
          this.selectedCompany = response.data;

          // Cập nhật lại tên tổ chức
          if (this.selectedCompany?.organizationID) {
            this.organizationService.getOrganization(this.selectedCompany.organizationID).subscribe({
              next: (orgResponse: BaseResponse<Organization>) => {
                if (orgResponse.success) {
                  this.organizationName = orgResponse.data.organizationName;
                }
              },
              error: () => {
                this.organizationName = 'Không xác định';
              },
            });
          }

          // Cập nhật lại danh sách companies để đảm bảo tính nhất quán
          const updatedCompanyIndex = this.companies.findIndex((c) => c.id === companyId);
          if (updatedCompanyIndex !== -1) {
            const updatedCompanies = [...this.companies];
            updatedCompanies[updatedCompanyIndex] = response.data;
            this.companies = updatedCompanies;
            this.filteredCompanies = updatedCompanies;
          }
        }
      },
      error: () => {
        toast.error('Không thể cập nhật thông tin công ty');
      },
    });
  }

  confirmDelete(id: Guid): void {
    this.selectedCompanyId = id;
    this.showDeleteDialog = true;
  }

  handleDeleteDialogClosed(confirmed: boolean): void {
    if (confirmed && this.selectedCompanyId) {
      this.companyService.deleteCompany(this.selectedCompanyId).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Công ty đã được xóa khỏi danh sách');
            this.currentPage = 1;
            this.loadData();
            this.closeDrawer(); // Close drawer if open
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi xóa công ty');
          }
        },
        error: (error) => {
          console.error('Delete company error:', error);
          let errorMessage = 'Đã có lỗi xảy ra khi xóa công ty';
          if (typeof error.error === 'string') {
            try {
              const parsed = JSON.parse(error.error);
              if (parsed && parsed.message) {
                errorMessage = parsed.message;
              }
            } catch (e) {
              errorMessage = 'Đã có lỗi xảy ra khi xóa công ty';
            }
          } else if (error.error && error.error.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }
          toast.error(errorMessage);
        },
      });
    }
    this.showDeleteDialog = false;
    this.selectedCompanyId = null;
  }

  handleDetailsDialogClosed(): void {
    this.showDetailsDialog = false;
  }

  // Navigation Methods
  navigateToEmployee(company: Company): void {
    this.router.navigate(['/my-organization/employee'], { queryParams: { companyId: company.id } });
  }

  openOrderDialog(company: Company): void {
    if (company.orders && company.orders.length > 0) {
      // Filter orders to include only those that are active:
      // OrderStatus must be COMPLETED and EndDate must be in the future.
      const activeOrders = company.orders.filter(
        (o) => new Date(o.endDate) > new Date() && o.orderStatus === 'COMPLETED',
      );
      if (activeOrders.length > 0) {
        // For example, select the first active order
        this.selectedOrder = activeOrders[0];
        this.showOrderDialog = true;
      } else {
        toast.info('Không có đơn hàng hoạt động.');
      }
    } else {
      toast.info('Không có đơn hàng.');
    }
  }

  handleOrderDialogClosed(): void {
    this.showOrderDialog = false;
    this.selectedOrder = null;
  }

  navigateToSubscription(company: Company): void {
    this.router.navigate(['/landing/pricing'], {
      queryParams: { companyId: company.id, organizationId: company.organizationID },
    });
  }

  navigateToRoom(company: Company): void {
    this.router.navigate(['/my-organization/room'], { queryParams: { companyId: company.id } });
  }

  navigateToInvoice(companyId: Guid): void {
    this.router.navigate(['/my-organization/invoice', companyId]);
  }

  hasSubscription(company: Company): boolean {
    return !!(company.orders && company.orders.some((o) => o.subscriptions && o.subscriptions.length > 0));
  }

  getSubscriptions(company: Company): any[] {
    if (company.orders && company.orders.length > 0) {
      for (const order of company.orders) {
        if (order.subscriptions && order.subscriptions.length > 0) {
          return order.subscriptions;
        }
      }
    }
    return [];
  }
}
