import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Guid } from 'guid-typescript';
import { CreateOrganizationMemberRequest } from 'src/app/core/models/create-organization-member-request.model';
import { OrganizationMemberRole } from 'src/app/core/models/organization-member-role.enum';
import { OrganizationMember } from 'src/app/core/models/organization-member.model';
import { Organization } from 'src/app/core/models/organization.model';
import { UpdateOrganizationMemberRequest } from 'src/app/core/models/update-organization-member-request.model';
import { OrganizationMemberService } from 'src/app/core/services/organization-member.service';

@Component({
  selector: 'app-organization-members-dialog',
  templateUrl: './organization-members-dialog.component.html',
})
export class OrganizationMembersDialogComponent implements OnInit {
  @Input() organization!: Organization;
  @Output() dialogClosed = new EventEmitter<void>();

  // Enum for template access
  memberRoles = OrganizationMemberRole;

  // Tab management
  activeTab: 'members' | 'add' = 'members';

  // Members list state
  members: OrganizationMember[] = [];
  isLoading: boolean = false;
  error: string | null = null;
  successMessage: string | null = null;

  // Search and pagination
  searchTerm: string = '';
  orderBy: string = 'date_desc';
  currentPage: number = 1;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;

  // Member form state
  addMemberForm!: FormGroup;
  editMemberForm!: FormGroup;
  isSubmitting: boolean = false;

  // Modal state
  showEditDialog: boolean = false;
  showDeleteDialog: boolean = false;
  selectedMember: OrganizationMember | null = null;

  constructor(private memberService: OrganizationMemberService, private formBuilder: FormBuilder) {}

  ngOnInit(): void {
    this.initAddMemberForm();
    this.initEditMemberForm();
    this.loadMembers();
  }

  initAddMemberForm(): void {
    this.addMemberForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      department: [''],
      position: [''],
      memberRole: [null, Validators.required],
      isActive: [true],
    });
  }

  initEditMemberForm(): void {
    this.editMemberForm = this.formBuilder.group({
      department: [''],
      position: [''],
      memberRole: [null, Validators.required],
      isActive: [true],
    });
  }

  loadMembers(): void {
    this.isLoading = true;
    this.error = null;

    this.memberService
      .getPagedByOrganizationId(this.organization.id!, this.searchTerm, this.orderBy, this.currentPage, this.pageSize)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.members = response.data;
            this.totalItems = response.totalCount;
            this.totalPages = response.totalPages;
          } else {
            this.error = response.message || 'Lỗi không xác định khi lấy danh sách thành viên';
          }
          this.isLoading = false;
        },
        error: (err) => {
          this.error = err.message || 'Lỗi không xác định khi lấy danh sách thành viên';
          this.isLoading = false;
          console.error('Error loading members:', err);
        },
      });
  }

  getMemberRoleName(role: OrganizationMemberRole): string {
    switch (role) {
      case OrganizationMemberRole.LocationManager:
        return 'Quản lý địa điểm';
      case OrganizationMemberRole.CompanyManager:
        return 'Quản lý công ty';
      default:
        return 'Không xác định';
    }
  }

  onSearchChange(): void {
    this.currentPage = 1; // Reset về trang đầu tiên khi tìm kiếm
    this.loadMembers();
  }

  onOrderChange(): void {
    this.loadMembers();
  }

  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadMembers();
    }
  }

  getPaginationArray(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;

    if (this.totalPages <= maxVisiblePages) {
      // Hiển thị tất cả các trang nếu tổng số trang <= maxVisiblePages
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Tính toán phạm vi trang để hiển thị
      let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = startPage + maxVisiblePages - 1;

      if (endPage > this.totalPages) {
        endPage = this.totalPages;
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }

    return pages;
  }

  calculateEndItem(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalItems);
  }

  addMember(): void {
    if (this.addMemberForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    this.error = null;
    this.successMessage = null;

    const request: CreateOrganizationMemberRequest = {
      organizationId: this.organization.id!,
      email: this.addMemberForm.value.email,
      position: this.addMemberForm.value.position,
      department: this.addMemberForm.value.department,
      memberRole: this.addMemberForm.value.memberRole,
      isActive: this.addMemberForm.value.isActive,
    };

    this.memberService.addMember(request).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response.success) {
          this.successMessage = 'Thêm người dùng thành công';
          this.addMemberForm.reset({
            email: '',
            department: '',
            position: '',
            memberRole: null,
            isActive: true,
          });
          this.activeTab = 'members';
          this.loadMembers();
        } else {
          this.error = response.message || 'Lỗi khi thêm người dùng';
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.error = err.message || 'Lỗi không xác định khi thêm thành viên';
        console.error('Error adding member:', err);
      },
    });
  }

  editMember(member: OrganizationMember): void {
    this.selectedMember = { ...member };
    this.editMemberForm.setValue({
      department: member.department || '',
      position: member.position || '',
      memberRole: member.memberRole,
      isActive: member.isActive,
    });
    this.showEditDialog = true;
  }

  updateMember(): void {
    if (this.editMemberForm.invalid || !this.selectedMember) {
      return;
    }

    this.isSubmitting = true;
    this.error = null;

    const request: UpdateOrganizationMemberRequest = {
      position: this.editMemberForm.value.position,
      department: this.editMemberForm.value.department,
      memberRole: this.editMemberForm.value.memberRole,
      isActive: this.editMemberForm.value.isActive,
    };

    this.memberService.updateMember(this.selectedMember.id, request).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response.success) {
          this.successMessage = 'Cập nhật thông tin thành viên thành công';
          this.closeEditDialog();
          this.loadMembers();
        } else {
          this.error = response.message || 'Lỗi khi cập nhật thông tin thành viên';
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.error = 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.';
        console.error('Error updating member:', err);
      },
    });
  }

  confirmDeleteMember(member: OrganizationMember): void {
    this.selectedMember = { ...member };
    this.showDeleteDialog = true;
  }

  closeDeleteDialog(confirmed: boolean): void {
    if (confirmed && this.selectedMember) {
      this.deleteMember(this.selectedMember.id);
    } else {
      this.showDeleteDialog = false;
      this.selectedMember = null;
    }
  }

  deleteMember(id: Guid): void {
    this.isSubmitting = true;
    this.error = null;

    this.memberService.removeMember(id).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response.success) {
          this.successMessage = 'Đã xóa thành viên khỏi tổ chức';
          this.showDeleteDialog = false;
          this.selectedMember = null;
          this.loadMembers();
        } else {
          this.error = response.message || 'Lỗi khi xóa thành viên';
          this.showDeleteDialog = false;
          this.selectedMember = null;
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.error = err.message || 'Lỗi không xác định khi xóa thành viên';
        this.showDeleteDialog = false;
        this.selectedMember = null;
        console.error('Error deleting member:', err);
      },
    });
  }

  closeEditDialog(): void {
    this.showEditDialog = false;
    this.selectedMember = null;
    this.editMemberForm.reset();
  }

  closeDialog(): void {
    this.dialogClosed.emit();
  }
}
