import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SheetsService } from 'src/app/core/services/sheets.service';
import { SupportRequestDto } from 'src/app/core/models/support-request-dto.model';
import { toast } from 'ngx-sonner';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-support-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './support-manager.component.html',
  styleUrl: './support-manager.component.scss',
})
export class SupportManagerComponent implements OnInit {
  supportRequests: SupportRequestDto[] = [];
  filteredRequests: SupportRequestDto[] = [];
  paginatedRequests: SupportRequestDto[] = [];
  expandedIssueIds: number[] = [];
  isLoading = false;
  expandedRequestId: number | null = null;
  previewImageSrc: string | null = null;
  isApproving: { [key: number]: boolean } = {}; // Theo dõi trạng thái đang duyệt cho mỗi yêu cầu

  // Pagination
  currentPage = 1;
  pageSize = 10;

  // Sorting
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Tìm kiếm
  searchTerm: string = '';
  private _searchTerm: string = '';

  constructor(private sheetsService: SheetsService) {}

  ngOnInit(): void {
    this.loadSupportRequests();
    this.setupSearchWatcher();
  }

  setupSearchWatcher(): void {
    Object.defineProperty(this, 'searchTerm', {
      get: () => this._searchTerm,
      set: (val: string) => {
        this._searchTerm = val;
        this.filterRequests();
      },
    });
  }

  filterRequests(): void {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredRequests = [...this.supportRequests];
    } else {
      const term = this.searchTerm.toLowerCase().trim();
      this.filteredRequests = this.supportRequests.filter(
        (request) =>
          (request.contactName && request.contactName.toLowerCase().includes(term)) ||
          (request.email && request.email.toLowerCase().includes(term)) ||
          (request.organization && request.organization.toLowerCase().includes(term)) ||
          (request.company && request.company.toLowerCase().includes(term)) ||
          (request.issueType && request.issueType.toLowerCase().includes(term)) ||
          (request.systemUsed && request.systemUsed.toLowerCase().includes(term)) ||
          (request.issueDescription && request.issueDescription.toLowerCase().includes(term)),
      );
    }

    this.currentPage = 1;
    this.updatePaginatedRequests();
  }

  loadSupportRequests(): void {
    this.isLoading = true;
    this.sheetsService.getAllSupportRequests().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.supportRequests = res.data;
          this.filteredRequests = [...this.supportRequests];
          this.updatePaginatedRequests();
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Lỗi khi tải danh sách yêu cầu hỗ trợ');
        this.isLoading = false;
      },
    });
  }

  approveRequest(requestId: number): void {
    if (!requestId) return;

    this.isApproving[requestId] = true;
    this.sheetsService.approveSupportRequest(requestId).subscribe({
      next: (res) => {
        if (res.success) {
          toast.success('Yêu cầu hỗ trợ đã được phê duyệt thành công');
          // Cập nhật trạng thái trong danh sách
          this.supportRequests = this.supportRequests.map((req) =>
            req.id === requestId ? { ...req, status: 'Đã duyệt' } : req,
          );
          this.filteredRequests = [...this.supportRequests];
          this.updatePaginatedRequests();
        } else {
          toast.error(res.message || 'Lỗi khi phê duyệt yêu cầu hỗ trợ');
        }
        this.isApproving[requestId] = false;
      },
      error: () => {
        toast.error('Lỗi khi phê duyệt yêu cầu hỗ trợ');
        this.isApproving[requestId] = false;
      },
    });
  }

  toggleRow(id: number | null): void {
    if (id === null) return;
    this.expandedRequestId = this.expandedRequestId === id ? null : id;

    if (this.expandedRequestId !== null) {
      const request = this.paginatedRequests.find((req) => req.id === id);
      if (request && request.attachmentFileId && !request.attachmentBase64) {
        this.loadAttachment(request);
      }
    }
  }

  loadAttachment(request: SupportRequestDto): void {
    if (!request.attachmentFileId) return;

    this.sheetsService.getSupportAttachment(request.attachmentFileId).subscribe({
      next: (res) => {
        request.attachmentBase64 = res.base64;
      },
      error: () => {
        toast.error('Lỗi khi tải file đính kèm');
      },
    });
  }

  openImagePreview(base64: string | undefined): void {
    if (!base64) return;
    this.previewImageSrc = base64;
  }

  closeImagePreview(): void {
    this.previewImageSrc = null;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.previewImageSrc) {
      this.closeImagePreview();
    }
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePaginatedRequests();
  }

  updatePaginatedRequests(): void {
    const sortedRequests = [...this.filteredRequests];
    if (this.sortColumn) {
      sortedRequests.sort((a, b) => {
        const aValue = a[this.sortColumn as keyof SupportRequestDto];
        const bValue = b[this.sortColumn as keyof SupportRequestDto];

        if (aValue === null || aValue === undefined) {
          return this.sortDirection === 'asc' ? -1 : 1;
        }
        if (bValue === null || bValue === undefined) {
          return this.sortDirection === 'asc' ? 1 : -1;
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return this.sortDirection === 'asc' ? aValue.localeCompare(bValue, 'vi') : bValue.localeCompare(aValue, 'vi');
        }

        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return this.sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
        }

        const strA = String(aValue);
        const strB = String(bValue);
        return this.sortDirection === 'asc' ? strA.localeCompare(strB, 'vi') : strB.localeCompare(strA, 'vi');
      });
    }

    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedRequests = sortedRequests.slice(startIndex, endIndex);
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    this.updatePaginatedRequests();
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredRequests.length / this.pageSize);
  }

  isLongText(text: string | null, maxLength: number): boolean {
    if (!text) return false;
    return text.length > maxLength;
  }

  toggleIssueExpand(requestId: number | null): void {
    if (!requestId) return;

    const index = this.expandedIssueIds.indexOf(requestId);
    if (index > -1) {
      this.expandedIssueIds.splice(index, 1);
    } else {
      this.expandedIssueIds.push(requestId);
    }
  }

  isIssueExpanded(requestId: number | null): boolean {
    if (!requestId) return false;
    return this.expandedIssueIds.includes(requestId);
  }
}
