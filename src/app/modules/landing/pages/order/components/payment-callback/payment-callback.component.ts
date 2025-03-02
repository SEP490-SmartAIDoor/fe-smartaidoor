import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from 'src/app/core/services/payment.service';
import { OrderService } from 'src/app/core/services/order.service';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import { TransactionResponse } from 'src/app/core/models/transaction.model';
import { Order } from 'src/app/core/models/order.model';
import { toast } from 'ngx-sonner'; // ✅ Thông báo toast
import { InvoiceService } from 'src/app/core/services/invoice.service';

@Component({
  selector: 'app-payment-callback',
  templateUrl: './payment-callback.component.html',
  styleUrls: ['./payment-callback.component.scss'],
})
export class PaymentCallbackComponent implements OnInit {
  status: string = 'pending';
  message: string = 'Đang xử lý giao dịch...';
  transaction: TransactionResponse | null = null;
  order: Order | null = null;
  selectedPaymentMethod: 'VNPAY' | 'MOMO' | null = null; // 🆕 Cho phép chọn lại phương thức thanh toán

  constructor(
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    private orderService: OrderService,
    private router: Router,
    private invoiceService: InvoiceService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const queryString = new URLSearchParams(params).toString();
      this.processPayment(queryString);
    });
  }

  /**
   * Xử lý callback thanh toán từ query parameters
   */
  processPayment(queryString: string): void {
    this.paymentService.processPaymentCallback(queryString).subscribe(
      (response: BaseResponse<TransactionResponse>) => {
        console.log('🛠 API Response:', response); // 🟢 Debug toàn bộ dữ liệu từ API

        if (response.success && response.data) {
          this.transaction = response.data;

          // 🛠 Kiểm tra nếu transaction có orderId
          if (this.transaction.orderId) {
            console.log('✅ Lấy được Order ID:', this.transaction.orderId);
            this.fetchOrder(this.transaction.orderId); // 🔥 Gọi API lấy thông tin đơn hàng
          } else {
            console.warn('⚠️ Không tìm thấy Order ID trong transaction');
          }

          // ✅ Cập nhật trạng thái giao dịch
          this.status = this.transaction.status ?? 'FAILED';
          this.message = response.message || 'Giao dịch thất bại!';
          console.log('🔍 Trạng thái giao dịch:', this.status);
        } else {
          this.status = 'FAILED';
          this.message = response.message || 'Giao dịch thất bại!';
          this.transaction = response.data ?? null;
        }
      },
      (error) => {
        console.error('❌ Lỗi xác nhận giao dịch:', error);
        this.status = 'FAILED';
        this.message = 'Giao dịch thất bại!';
      },
    );
  }

  /**
   * Lấy thông tin đơn hàng từ API
   */
  fetchOrder(orderId: string): void {
    this.orderService.getOrderById(orderId).subscribe(
      (response: BaseResponse<Order>) => {
        if (response.success) {
          this.order = response.data;
        } else {
          console.warn('Không tìm thấy đơn hàng:', response.message);
        }
      },
      (error) => {
        console.error('Lỗi lấy thông tin đơn hàng:', error);
      },
    );
  }

  /**
   * Xử lý tải hóa đơn
   */
  downloadInvoice(): void {
    if (!this.transaction?.orderId) {
      toast.error('Không tìm thấy đơn hàng để tải hóa đơn.');
      return;
    }

    // Hiển thị loading toast
    const loadingId = toast.loading('Đang tải hóa đơn...');

    this.invoiceService.downloadInvoice(this.transaction.orderId).subscribe({
      next: (blob: Blob) => {
        // Tạo URL cho blob
        const url = window.URL.createObjectURL(blob);

        // Tạo thẻ a tạm thời để tải file
        const link = document.createElement('a');
        link.href = url;

        // Tên file: invoice_mã-đơn-hàng.pdf hoặc sử dụng mã hóa đơn nếu có
        const fileName = `invoice_${this.order?.code || this.transaction?.orderId}.pdf`;
        link.download = fileName;

        // Thêm vào document, click, và xóa
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Giải phóng URL
        window.URL.revokeObjectURL(url);

        // Cập nhật toast
        toast.dismiss(loadingId);
        toast.success('Tải hóa đơn thành công!');
      },
      error: (error) => {
        console.error('Lỗi khi tải hóa đơn:', error);
        toast.dismiss(loadingId);
        toast.error('Không thể tải hóa đơn. Vui lòng thử lại sau.');
      },
    });
  }

  /**
   * Chọn phương thức thanh toán để retry
   */
  selectPaymentMethod(method: 'VNPAY' | 'MOMO'): void {
    this.selectedPaymentMethod = method;
    toast.info(`Bạn đã chọn ${method} để thanh toán lại.`);
  }

  /**
   * Xử lý Thanh toán lại
   */
  retryPayment(): void {
    const orderId = this.transaction?.orderId;
    const paymentMethod = this.selectedPaymentMethod;

    if (!orderId || !paymentMethod) {
      toast.error('Vui lòng chọn phương thức thanh toán trước khi tiếp tục!');
      return;
    }

    this.paymentService.retryPayment(orderId, paymentMethod).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          toast.success('Tạo thanh toán lại thành công!');
          window.open(response.data, '_blank'); // ✅ Mở trang thanh toán mới
        } else {
          toast.error(response.message || 'Lỗi khi tạo thanh toán lại.');
        }
      },
      error: (error) => {
        console.error('Lỗi khi thanh toán lại:', error);
        toast.error('Lỗi không thể thực hiện thanh toán lại.');
      },
    });
  }
}
