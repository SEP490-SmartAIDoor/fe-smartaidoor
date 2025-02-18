import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Guid } from 'guid-typescript';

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
  @Output() orderConfirmed = new EventEmitter<void>();

  organizations: Organization[] = [];
  filteredCompanies: Company[] = [];
  isLoading = false;
  isLoadingCompanies = false;
  error: string | null = null;
  autoRenew: boolean = false;

  constructor(private organizationService: OrganizationService, private companyService: CompanyService) {}

  ngOnInit(): void {
    this.loadOrganizations();
  }

  loadOrganizations(): void {
    this.isLoading = true;
    this.organizationService.getOrganizations().subscribe({
      next: (response) => {
        console.log('🏢 Organizations loaded:', response.data);
        this.organizations = response.data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('❌ Error loading organizations:', err);
        this.error = 'Không thể tải danh sách tổ chức.';
        this.isLoading = false;
      },
    });
  }

  onOrganizationSelected(selectedOrg: Organization): void {
    console.log('🏢 Selected Organization:', selectedOrg);

    this.selectedOrganization = selectedOrg;
    this.organizationSelected.emit(selectedOrg);

    if (selectedOrg?.id) {
      this.loadCompanies(selectedOrg.id.toString());
    } else {
      console.warn('⚠️ No organization selected');
      this.filteredCompanies = [];
      this.selectedCompany = null;
    }
  }

  loadCompanies(organizationId: string): void {
    console.log('🔍 Fetching companies for organization:', organizationId);

    this.isLoadingCompanies = true;
    this.companyService.getCompanyByOrganizationId(Guid.parse(organizationId)).subscribe({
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

  onCompanySelected(selectedComp: Company): void {
    console.log('✅ Selected Company:', selectedComp);
    this.selectedCompany = selectedComp;
    this.companySelected.emit(selectedComp);
  }

  confirmOrder(): void {
    console.log('🛒 Đơn hàng đã xác nhận:', {
      subscription: this.selectedSubscription,
      organization: this.selectedOrganization,
      company: this.selectedCompany,
      autoRenew: this.autoRenew,
    });
    this.orderConfirmed.emit();
  }
}
