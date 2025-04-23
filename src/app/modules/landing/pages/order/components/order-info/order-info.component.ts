import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Guid } from 'guid-typescript';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

@Component({
  selector: 'app-order-info',
  templateUrl: './order-info.component.html',
  styleUrls: ['./order-info.component.scss'],
})
export class OrderInfoComponent implements OnInit {
  @Input() selectedSubscription: Subscription | null = null;
  @Input() selectedOrganization: Organization | null = null;
  @Input() selectedCompany: Company | null = null;
  @Output() organizationSelected = new EventEmitter<Organization | null>();
  @Output() companySelected = new EventEmitter<Company | null>();
  @Input() selectedSubscriptions: Subscription[] = [];
  @Output() createOrganization = new EventEmitter<void>();

  organizations: Organization[] = [];
  filteredOrganizations: Organization[] = [];
  filteredCompanies: Company[] = [];
  isLoading = false;
  isLoadingCompanies = false;
  error: string | null = null;

  orgSearchTerm = '';
  companySearchTerm = '';
  showDialog: boolean = false;
  hasOrgParam: boolean = false;

  dropdownOpen: { [key: string]: boolean } = {};
  companies: Company[] = [];

  constructor(
    private organizationService: OrganizationService,
    private companyService: CompanyService,
    private router: Router,
    private route: ActivatedRoute,
    private subscriptionService: SubscriptionService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['organizationId']) {
        this.hasOrgParam = true;
        const orgId = Guid.parse(params['organizationId']);
        this.organizationService.getOrganization(orgId).subscribe({
          next: (orgRes) => {
            this.selectedOrganization = orgRes.success
              ? orgRes.data
              : ({ organizationName: 'Chưa cập nhật' } as Organization);
            this.organizationSelected.emit(this.selectedOrganization);

            if (this.selectedOrganization && this.selectedOrganization.id) {
              this.loadCompanies(this.selectedOrganization.id.toString());
            }
          },
          error: (err) => {
            console.error('❌ Lỗi khi tải thông tin tổ chức:', err);
          },
        });
      } else {
        this.loadOrganizations();
      }

      if (params['companyId']) {
        const companyId = Guid.parse(params['companyId']);
        this.companyService.getCompanyById(companyId).subscribe({
          next: (compRes) => {
            this.selectedCompany = compRes.success ? compRes.data : ({ companyName: 'Chưa cập nhật' } as Company);
            this.companySelected.emit(this.selectedCompany);
          },
          error: (err) => {
            console.error('❌ Lỗi khi tải thông tin công ty:', err);
          },
        });
      }
    });
  }

  // Định dạng giá tiền theo định dạng Việt Nam
  formatPrice(price: number | undefined): string {
    if (!price) return '0 đ';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(price)
      .replace('₫', ' đ'); // Thay thế ₫ thành "đ"
  }

  loadOrganizations(): void {
    this.isLoading = true;
    this.organizationService.getOrganizations().subscribe({
      next: (response) => {
        this.organizations = response.data;
        this.filteredOrganizations = [...this.organizations];
        this.isLoading = false;
      },
      error: (err) => {
        console.error('❌ Error loading organizations:', err);
        this.error = 'Không thể tải danh sách tổ chức.';
        this.isLoading = false;
      },
    });
  }

  onOrganizationSelected(selectedOrg: Organization | null): void {
    console.log('🏢 Selected Organization:', selectedOrg);
    this.selectedOrganization = selectedOrg;
    this.organizationSelected.emit(selectedOrg);
    this.toggleDropdown('org-dropdown'); // Close dropdown after selection
    if (selectedOrg?.id) {
      this.loadCompanies(selectedOrg.id.toString());
    } else {
      this.filteredCompanies = [];
      this.selectedCompany = null;
    }
  }

  loadCompanies(organizationId: string): void {
    console.log('🔍 Fetching companies for organization:', organizationId);
    this.isLoadingCompanies = true;
    this.companyService.getCompaniesWithExpiringOrders(Guid.parse(organizationId)).subscribe({
      next: (response) => {
        this.companies = response.data;
        this.filteredCompanies = [...this.companies];
        this.isLoadingCompanies = false;
      },
      error: (err) => {
        console.error('❌ Error fetching companies:', err);
        this.error = 'Không thể tải danh sách công ty.';
        this.isLoadingCompanies = false;
      },
    });
  }

  onCompanySelected(selectedComp: Company | null): void {
    this.selectedCompany = selectedComp;
    this.companySelected.emit(selectedComp);
    this.toggleDropdown('company-dropdown');
  }

  filterOrganizations(): void {
    this.filteredOrganizations = this.organizations.filter((org) =>
      org.organizationName.toLowerCase().includes(this.orgSearchTerm.toLowerCase()),
    );
  }

  filterCompanies(): void {
    if (!this.companySearchTerm.trim()) {
      this.filteredCompanies = [...this.companies];
      return;
    }

    this.filteredCompanies = this.companies.filter((company) =>
      company.companyName.toLowerCase().includes(this.companySearchTerm.toLowerCase()),
    );
  }

  toggleDropdown(dropdownId: string): void {
    this.dropdownOpen[dropdownId] = !this.dropdownOpen[dropdownId];

    const dropdown = document.getElementById(dropdownId);
    if (dropdown) {
      if (this.dropdownOpen[dropdownId]) {
        dropdown.classList.remove('hidden');
      } else {
        dropdown.classList.add('hidden');
      }
    }
  }

  showCreateOrgDialog(): void {
    this.createOrganization.emit();
  }
  redirectToCreateCompany(): void {
    if (this.selectedOrganization && this.selectedOrganization.id) {
      this.router.navigate(['/my-organization/companies', this.selectedOrganization.id]);
    }
  }
}
