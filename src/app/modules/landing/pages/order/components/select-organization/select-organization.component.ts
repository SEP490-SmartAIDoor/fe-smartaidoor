import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { Organization } from 'src/app/core/models/organization.model';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-select-organization',
  templateUrl: './select-organization.component.html',
})
export class SelectOrganizationComponent implements OnInit {
  @Input() subscription: any; // Nhận subscription từ bước trước
  @Output() organizationSelected = new EventEmitter<Organization>();

  organizations: Organization[] = [];
  filteredOrganizations: Organization[] = [];
  selectedOrganization: Organization | null = null;
  isLoading = false;
  error: string | null = null;
  showDetailsDialog = false;
  selectedSubscription!: Guid;

  constructor(private organizationService: OrganizationService) {}

  ngOnInit(): void {
    this.loadOrganizations();
  }

  loadOrganizations(): void {
    this.isLoading = true;
    this.error = null;

    this.organizationService.getOrganizations().subscribe({
      next: (response) => {
        this.organizations = response.data;
        this.filteredOrganizations = response.data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Lỗi tải danh sách tổ chức.';
        console.error(err);
        this.isLoading = false;
      },
    });
  }

  selectOrganization(organization: Organization): void {
    this.selectedOrganization = organization;
    this.organizationSelected.emit(organization);
  }

  viewDetails(org: Organization, event: Event): void {
    event.stopPropagation();
    this.selectedOrganization = { ...org };
    this.showDetailsDialog = true;
    console.log('Opening Organization Details:', this.selectedOrganization);
  }
  handleDetailsDialogClosed(): void {
    console.log('Closing Organization Details Dialog');
    this.showDetailsDialog = false;
    this.selectedOrganization = null;
  }
}
