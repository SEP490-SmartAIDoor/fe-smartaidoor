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

  constructor(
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
        this.loadCompaniesByOrganization(orgId);
      } else {
        this.loadCompanies();
      }
    });
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term: string) => {
        this.filterCompanies(term);
      });
  }

  filterCompanies(searchTerm: string): void {
    if (!searchTerm) {
      this.filteredCompanies = this.companies;
      return;
    }

    searchTerm = searchTerm.toLowerCase().trim();
    this.filteredCompanies = this.companies.filter((company) => company.companyName.toLowerCase().includes(searchTerm));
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

  openCreateDialog(): void {
    this.showCreateDialog = true;
  }

  handleCreateDialogClosed(result: any): void {
    if (result) {
      this.companyService.createCompany(result).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Công ty đã được tạo thành công');
            if (this.organizationId) {
              this.loadCompaniesByOrganization(this.organizationId);
            } else {
              this.loadCompanies();
            }
          } else {
            toast.error(response.message || 'Dã có lỗi xảy ra khi tạo công ty');
          }
        },
        error: (error) => {
          toast.error('Dã có lỗi xảy ra khi tạo công ty');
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
            if (this.organizationId) {
              this.loadCompaniesByOrganization(this.organizationId);
            } else {
              this.loadCompanies();
            }
          } else {
            toast.error(response.message || 'Dã có lỗi xảy ra khi cập nhật công ty');
          }
        },
        error: () => {
          toast.error('Dã có lỗi xảy ra khi cập nhật công ty');
        },
      });
    }
    this.showUpdateDialog = false;
    this.selectedCompany = null;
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
            if (this.organizationId) {
              this.loadCompaniesByOrganization(this.organizationId);
            } else {
              this.loadCompanies();
            }
          } else {
            toast.error(response.message || 'Dã có lỗi xảy ra khi xóa công ty');
          }
        },
        error: () => {
          toast.error('Dã có lỗi xảy ra khi xóa công ty');
        },
      });
    }
    this.showDeleteDialog = false;
    this.selectedCompanyId = null;
  }

  showCompanyDetails(company: Company): void {
    // TODO: Implement show details functionality
    console.log('Show company details:', company);
  }

  navigateToEmployee(company: Company): void {
    this.router.navigate(['/my-organization/employee'], { queryParams: { companyId: company.id } });
  }
}
