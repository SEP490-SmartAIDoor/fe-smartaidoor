import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { InvoiceResponse } from 'src/app/core/models/invoice-response';
import { InvoiceService } from 'src/app/core/services/invoice.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-invoice',
  templateUrl: './invoice.component.html',
  styleUrls: ['./invoice.component.scss'],
})
export class InvoiceComponent implements OnInit {
  invoices: InvoiceResponse[] = [];
  isLoading: boolean = false;
  companyId: string = '';
  searchForm!: FormGroup;
  searchTermControl: FormControl = new FormControl('');
  searchTerm: string = '';
  companyName: string = '';
  currentPage: number = 1;
  pageSize: number = 10;
  totalItems: number = 0;
  pageSizeOptions: number[] = [5, 10, 25];

  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  selectedInvoice: InvoiceResponse | null = null;

  constructor(
    private invoiceService: InvoiceService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
  ) {
    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });
  }

  ngOnInit(): void {
    this.searchTermControl = this.searchForm.get('searchTerm') as FormControl;
    this.route.params.subscribe((params) => {
      if (params['companyId']) {
        this.companyId = params['companyId'];
        this.loadData();
      }
    });
    this.setupSearch();
  }

  setupSearch(): void {
    this.searchForm.get('searchTerm')?.valueChanges.subscribe((value: string) => {
      this.searchTerm = value;
      this.currentPage = 1;
      this.loadData();
    });
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.loadData();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  loadData(): void {
    if (!this.companyId) return;
    this.isLoading = true;

    this.invoiceService.getInvoicesByCompanyId(this.companyId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          let filtered = response.data;
          if (this.searchTerm) {
            filtered = filtered.filter(
              (inv) =>
                inv.invoiceCode.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                inv.orderCode.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                inv.companyName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                inv.organizationName.toLowerCase().includes(this.searchTerm.toLowerCase()),
            );
          }
          this.invoices = filtered;
          this.totalItems = filtered.length;
          this.companyName = filtered.length > 0 ? filtered[0].companyName : '';
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách hóa đơn');
        }
        this.isLoading = false;
      },
      error: (err) => {
        toast.error(err.message);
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

  onPageSizeChange(newSize: number): void {
    this.pageSize = newSize;
    this.currentPage = 1;
    this.loadData();
  }

  downloadInvoice(invoice: InvoiceResponse): void {
    if (!invoice.orderId) {
      toast.error('Không tìm thấy OrderId để tải hóa đơn.');
      return;
    }

    const loadingId = toast.loading('Đang tải hóa đơn...');

    this.invoiceService.downloadInvoice(invoice.orderId.toString()).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        const fileName = `invoice_${invoice.invoiceCode || invoice.orderId}.pdf`;
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.dismiss(loadingId);
        toast.success('Tải hóa đơn thành công!');
      },
      error: (err) => {
        console.error('Lỗi khi tải hóa đơn:', err);
        toast.dismiss(loadingId);
        toast.error('Không thể tải hóa đơn. Vui lòng thử lại sau.', err);
      },
    });
  }

  openDetails(invoice: InvoiceResponse): void {
    this.selectedInvoice = invoice;
  }

  onDialogClosed(): void {
    this.selectedInvoice = null;
  }

  getPaymentStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      FAILED: 'Thất bại',
      COMPLETED: 'Đã hoàn thành',
      PENDING: 'Đang chờ',
    };
    return statusMap[status] || status;
  }
}
