import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SubscriptionRequestDto } from 'src/app/core/models/subscription-request-dto.model';
import { toast } from 'ngx-sonner';
import { ActivatedRoute, Router } from '@angular/router';
import { SheetsService } from 'src/app/core/services/sheets.service';
import { CommonModule } from '@angular/common';
import { SupportRequestDto } from 'src/app/core/models/support-request-dto.model';

@Component({
  selector: 'app-enterprise-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './enterprise-manager.component.html',
  styleUrls: ['./enterprise-manager.component.scss'],
})
export class EnterpriseManagerComponent implements OnInit {
  loadingRequestIds: Set<number> = new Set();
  allRequests: SubscriptionRequestDto[] = []; // Thêm mảng để lưu toàn bộ dữ liệu gốc
  requests: SubscriptionRequestDto[] = [];
  isLoading: boolean = false;
  searchTerm: string = '';
  totalItems: number = 0;
  currentPage: number = 1;
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25];

  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Quản lý row nào đang mở chi tiết
  expandedRequestId: number | null = null;

  // Thuộc tính cho dialog reject
  showRejectDialog: boolean = false;
  currentRejectRequest: SubscriptionRequestDto | null = null;
  rejectReason: string = '';

  supportRequests: SupportRequestDto[] = [];
  isLoadingSupport: boolean = false;

  constructor(private sheetsService: SheetsService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.loadData();

    this.sheetsService.getAllSupportRequests().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.supportRequests = res.data;
          this.loadSupportAttachments(); // Gọi luôn
        }
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  // Phương thức xử lý khi searchTerm thay đổi
  onSearchChange(): void {
    this.filterRequests();
  }

  // Lọc dữ liệu theo từ khóa tìm kiếm
  filterRequests(): void {
    this.currentPage = 1; // Reset về trang đầu tiên khi tìm kiếm

    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.requests = [...this.allRequests];
    } else {
      const term = this.searchTerm.toLowerCase().trim();
      this.requests = this.allRequests.filter(
        (req) =>
          (req.fullName && req.fullName.toLowerCase().includes(term)) ||
          (req.organizationName && req.organizationName.toLowerCase().includes(term)) ||
          (req.companyName && req.companyName.toLowerCase().includes(term)) ||
          (req.email && req.email.toLowerCase().includes(term)) ||
          (req.phoneNumber && req.phoneNumber.toLowerCase().includes(term)) ||
          (req.note && req.note.toLowerCase().includes(term)),
      );
    }

    // Áp dụng sắp xếp sau khi lọc
    this.applySorting();

    // Cập nhật tổng số item
    this.totalItems = this.requests.length;
  }

  // Áp dụng sắp xếp cho dữ liệu đã lọc
  applySorting(): void {
    if (this.sortColumn) {
      this.requests.sort((a, b) => {
        const aValue = a[this.sortColumn as keyof SubscriptionRequestDto] || '';
        const bValue = b[this.sortColumn as keyof SubscriptionRequestDto] || '';

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          // Sắp xếp theo chuỗi
          const comparison = aValue.localeCompare(bValue, 'vi');
          return this.sortDirection === 'asc' ? comparison : -comparison;
        } else {
          // Sắp xếp theo giá trị khác
          if (aValue < bValue) return this.sortDirection === 'asc' ? -1 : 1;
          if (aValue > bValue) return this.sortDirection === 'asc' ? 1 : -1;
          return 0;
        }
      });
    }
  }

  loadData(): void {
    this.isLoading = true;
    // Gọi API lấy danh sách Subscription Requests
    this.sheetsService.getAllRequests().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.allRequests = response.data; // Lưu trữ tất cả dữ liệu
          this.filterRequests(); // Áp dụng lọc và sắp xếp
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách yêu cầu đăng ký');
          this.allRequests = [];
          this.requests = [];
          this.totalItems = 0;
        }
        this.isLoading = false;
      },
      error: (err) => {
        toast.error(err.message);
        this.isLoading = false;
        this.allRequests = [];
        this.requests = [];
        this.totalItems = 0;
      },
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  // Toggle row để mở/đóng chi tiết bên dưới dòng chính
  toggleRow(requestId: number): void {
    this.expandedRequestId = this.expandedRequestId === requestId ? null : requestId;
  }

  // Gọi API phê duyệt yêu cầu
  approveRequest(requestId: number): void {
    if (!requestId || this.loadingRequestIds.has(requestId)) return; // Ngăn click khi đang loading

    this.loadingRequestIds.add(requestId); // Bắt đầu loading
    this.sheetsService.approveRequest(requestId).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Phê duyệt yêu cầu thành công!');
          const request = this.requests.find((r) => r.id === requestId);
          if (request) {
            request.status = 'Đã duyệt';
          }
        } else {
          toast.error(response.message || 'Lỗi khi phê duyệt yêu cầu');
        }
        this.loadingRequestIds.delete(requestId); // Kết thúc loading
      },
      error: (err) => {
        toast.error(err.message || 'Lỗi khi phê duyệt yêu cầu');
        this.loadingRequestIds.delete(requestId); // Kết thúc loading ngay cả khi lỗi
      },
    });
  }

  // Mở dialog nhập lý do từ chối
  openRejectDialog(request: SubscriptionRequestDto): void {
    this.currentRejectRequest = request;
    this.rejectReason = '';
    this.showRejectDialog = true;
  }

  // Xác nhận từ chối yêu cầu
  confirmReject(): void {
    if (!this.currentRejectRequest || this.loadingRequestIds.has(this.currentRejectRequest.id)) return;
    if (!this.rejectReason.trim()) {
      toast.error('Vui lòng nhập lý do từ chối');
      return;
    }

    const requestId = this.currentRejectRequest.id;
    this.loadingRequestIds.add(requestId); // Bắt đầu loading
    this.sheetsService.rejectRequest(requestId, this.rejectReason).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Từ chối yêu cầu thành công!');
          if (this.currentRejectRequest) {
            this.currentRejectRequest.status = 'Đã từ chối'; // Cập nhật đúng trạng thái
          }
          this.closeRejectDialog();
        } else {
          toast.error(response.message || 'Lỗi khi từ chối yêu cầu');
        }
        this.loadingRequestIds.delete(requestId); // Kết thúc loading
      },
      error: (err) => {
        toast.error(err.message || 'Lỗi khi từ chối yêu cầu');
        this.loadingRequestIds.delete(requestId); // Kết thúc loading ngay cả khi lỗi
      },
    });
  }

  // Đóng dialog từ chối
  closeRejectDialog(): void {
    this.showRejectDialog = false;
    this.currentRejectRequest = null;
    this.rejectReason = '';
  }
  loadSupportRequests(): void {
    this.isLoadingSupport = true;
    this.sheetsService.getAllSupportRequests().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.supportRequests = response.data;
        }
        this.isLoadingSupport = false;
      },
      error: () => {
        toast.error('Lỗi khi tải danh sách yêu cầu hỗ trợ');
        this.isLoadingSupport = false;
      },
    });
  }
  loadSupportAttachments(): void {
    this.supportRequests.forEach((item) => {
      if (item.attachmentFileId) {
        const fileId = item.attachmentFileId;
        this.sheetsService.getSupportAttachment(fileId).subscribe((res) => {
          item.attachmentBase64 = res.base64;
        });
      }
    });
  }

  // Hàm sắp xếp theo cột
  sortBy(column: string): void {
    if (this.sortColumn === column) {
      // Nếu đang sort theo cột này, đổi hướng sort
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Nếu đổi cột sort, mặc định sort tăng dần
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    // Áp dụng sắp xếp
    this.applySorting();
  }
}
