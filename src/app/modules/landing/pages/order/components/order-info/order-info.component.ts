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
          },
          error: (err) => {
            console.error('❌ Lỗi khi tải thông tin tổ chức:', err);
          },
        });
      } else {
        this.loadOrganizations();
      }

      if (params['subscriptionId']) {
        const subscriptionId = Guid.parse(params['subscriptionId']);
        this.subscriptionService.getSubscriptionById(subscriptionId).subscribe({
          next: (subscription) => {
            console.log('✅ Subscription loaded:', subscription);
            if (subscription.data) {
              this.selectedSubscriptions.push(subscription.data);
            } else {
              console.error('❌ Subscription data is missing:', subscription);
            }
          },
          error: (err) => {
            console.error('❌ Lỗi tải Subscription:', err);
          },
        });
      }

      // Load company info if provided via query params.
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

    console.log('📌 Nhận danh sách Subscription từ OrderStepper:', this.selectedSubscriptions);
  }

  loadOrganizations(): void {
    this.isLoading = true;
    this.organizationService.getOrganizations().subscribe({
      next: (response) => {
        console.log('🏢 Organizations loaded:', response.data);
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
        console.log('✅ Companies loaded:', response.data);
        this.filteredCompanies = response.data;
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
    console.log('🏭 Company selected:', selectedComp);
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
    this.filteredCompanies = this.filteredCompanies.filter((company) =>
      company.companyName.toLowerCase().includes(this.companySearchTerm.toLowerCase()),
    );
  }

  toggleDropdown(dropdownId: string): void {
    const dropdown = document.getElementById(dropdownId);
    if (dropdown) {
      dropdown.classList.toggle('hidden');
    }
  }

  showCreateOrgDialog(): void {
    this.createOrganization.emit();
  }
}
