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

@Component({
  selector: 'app-access-log',
  templateUrl: './access-log.component.html',
  styleUrl: './access-log.component.scss'
})
export class AccessLogComponent implements OnInit {
  companies: Company[] = [];
  filteredCompanies: Company[] = [];
  companyTypes: CompanyType[] = [];
  isLoading: boolean = false;
  error: string = '';
  organizationId: Guid | null = null;
  searchForm: FormGroup;
  selectedCompany: Company | null = null;
  selectedCompanyId: Guid | null = null;
  organizationName = '';
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private organizationService: OrganizationService,
    private companyService: CompanyService,
    private companyTypeService: CompanyTypeService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
  ) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });
  }

  ngOnInit(): void {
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
          orderBy
        )
      : this.companyService.getPagedCompanies(
          this.currentPage,
          this.pageSize,
          searchTerm,
          orderBy
        );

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
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách công ty');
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
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách loại công ty');
        }
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách loại công ty');
      },
    });
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.companyService.getCompanies().subscribe({
      next: (response: BaseResponse<Company[]>) => {
        if (response.success) {
          this.companies = response.data;
          this.filteredCompanies = response.data;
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

  loadCompaniesByOrganization(organizationId: Guid): void {
    this.isLoading = true;
    this.companyService.getCompanyByOrganizationId(organizationId).subscribe({
      next: (response: BaseResponse<Company[]>) => {
        if (response.success) {
          this.companies = response.data;
          this.filteredCompanies = response.data;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách công ty theo tổ chức');
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách công ty theo tổ chức');
        this.isLoading = false;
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

  viewAccessLogByCompany(company: Company): void {
    this.router.navigate(['/my-organization/access-log-company'], { queryParams: { companyId: company.id } });
  }
}
