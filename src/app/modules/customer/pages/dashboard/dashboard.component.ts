import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Guid } from 'guid-typescript';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import { Organization } from 'src/app/core/models/organization.model';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { Users } from 'src/app/modules/uikit/pages/table/model/users.model';

@Component({
  selector: 'app-customer-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  organizations: Organization[] = [];
  filteredOrganizations: Organization[] = [];
  isLoading: boolean = true;
  error: string = '';
  searchForm: FormGroup;
  showCreateDialog = false;
  showDeleteDialog = false;
  selectedOrgId: Guid | null = null;
  showUpdateDialog = false;
  selectedOrganization: Organization | null = null;
  showDetailsDialog = false;
  showMembersDialog: boolean = false;
  user!: Users | null;

  constructor(
    private router: Router,
    private organizationService: OrganizationService,
    private fb: FormBuilder,
    private authService: AuthenticationService,
  ) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });
  }

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
    this.loadOrganizations();
    this.setupSearch();
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term: string) => {
        this.filterOrganizations(term);
      });
  }

  filterOrganizations(searchTerm: string): void {
    if (!searchTerm) {
      this.filteredOrganizations = this.organizations;
      return;
    }

    searchTerm = searchTerm.toLowerCase().trim();
    this.filteredOrganizations = this.organizations.filter(
      (org) =>
        org.organizationName?.toLowerCase().includes(searchTerm) || org.address?.toLowerCase().includes(searchTerm),
    );
  }

  loadOrganizations(): void {
    this.isLoading = true;
    this.error = '';

    this.organizationService.getOrganizations().subscribe({
      next: (response: BaseResponse<Organization[]>) => {
        if (response.success) {
          this.organizations = response.data;
          this.filteredOrganizations = response.data;
        } else {
          this.error = response.message;
          toast.error(this.error);
        }
        this.isLoading = false;
      },
      error: () => {
        this.error = 'Lỗi khi tải danh sách tổ chức';
        toast.error(this.error);
        this.isLoading = false;
      },
    });
  }

  showCompany(org: Organization): void {
    this.router.navigate(['/my-organization/companies', org.id]);
  }

  viewDetails(org: Organization): void {
    this.selectedOrganization = org;
    this.showDetailsDialog = true;
  }

  handleDetailsDialogClosed(): void {
    this.showDetailsDialog = false;
    this.selectedOrganization = null;
  }

  editOrganization(org: Organization): void {
    this.selectedOrganization = org;
    this.showUpdateDialog = true;
  }

  openCreateDialog(): void {
    this.showCreateDialog = true;
  }

  handleCreateDialogClosed(result: Organization | null): void {
    if (!result) {
      this.showCreateDialog = false;
      return;
    }

    this.organizationService.createOrganization(result).subscribe({
      next: () => {
        toast.success('Tổ chức đã được tạo thành công');
        this.loadOrganizations();
      },
      error: (err) => {
        toast.error(err.message);
        console.error('Create organization error:', err);
      },
    });

    this.showCreateDialog = false;
  }

  handleUpdateDialogClosed(result: Organization | null): void {
    // luôn đóng dialog ngay khi nhận callback
    this.showUpdateDialog = false;

    // nếu không có result hoặc chưa có org được chọn thì thôi
    if (!result || !this.selectedOrganization) {
      this.selectedOrganization = null;
      return;
    }

    const id = this.selectedOrganization.id;
    if (!id) {
      toast.error('ID của tổ chức không hợp lệ');
      return;
    }
    result.id = id;

    this.organizationService.updateOrganization(id.toString(), result).subscribe({
      next: () => {
        toast.success('Tổ chức đã được cập nhật thành công');
        this.loadOrganizations();
      },
      error: (err) => {
        toast.error(err.message || 'Cập nhật tổ chức thất bại');
        console.error('Update organization error:', err);
      },
      complete: () => {
        // sau khi xử lý xong, reset selection
        this.selectedOrganization = null;
      },
    });
  }

  confirmDelete(id: Guid): void {
    this.selectedOrgId = id;
    this.showDeleteDialog = true;
  }

  handleDeleteDialogClosed(confirmed: boolean): void {
    if (confirmed && this.selectedOrgId) {
      this.organizationService.deleteOrganization(this.selectedOrgId).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Đã xóa tổ chức này khỏi danh sách');
            this.loadOrganizations();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi xóa tổ chức');
          }
        },
        error: (error) => {
          toast.error(error.message || 'Đã có lỗi xảy ra khi xóa tổ chức');
          console.error('Delete organization error:', error);
        },
      });
    }
    this.showDeleteDialog = false;
    this.selectedOrgId = null;
  }

  manageMember(organization: Organization): void {
    this.selectedOrganization = { ...organization };
    this.showMembersDialog = true;
  }

  handleMembersDialogClosed(): void {
    this.showMembersDialog = false;
    this.selectedOrganization = null;
  }
}
