import { Component, EventEmitter, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { PaymentService } from 'src/app/core/services/payment.service';
import { Order } from 'src/app/core/models/order.model';
import { CustomPaymentRequest } from 'src/app/core/models/payment.model';
import { toast } from 'ngx-sonner';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
})
export class PaymentComponent implements OnInit {
  @Input() order: Order | null = null;
  @Output() paymentCompleted = new EventEmitter<string>();
  selectedMethod: 'MOMO' | 'VNPAY' | null = null;
  isProcessing = false;
  retryCount = 0;
  maxRetries = 3;

  @ViewChild('loadingSpinner') loadingSpinner!: TemplateRef<any>;
  @ViewChild('errorAlert') errorAlert!: TemplateRef<any>;
  @ViewChild('successNotification') successNotification!: TemplateRef<any>;

  errorMessage: string = '';
  successMessage: string = '';
  lastPaymentRequest: CustomPaymentRequest | null = null;

  constructor(private paymentService: PaymentService) {}

  ngOnInit(): void {
    if (!this.order || !this.order.id) {
      console.error('⚠️ Không có đơn hàng hợp lệ.');
      toast.error('❌ Không tìm thấy đơn hàng!');
      this.errorMessage = 'Không tìm thấy thông tin đơn hàng. Vui lòng kiểm tra lại.';
    }
    console.log('✅ Order nhận được:', this.order);
    console.log('✅ Người đại diện:', this.order?.user?.personName);
  }

  selectPaymentMethod(method: 'MOMO' | 'VNPAY'): void {
    this.selectedMethod = method;
    this.errorMessage = ''; // Clear any previous errors when method changes
    this.retryCount = 0; // Reset retry count when method changes
  }

  confirmPayment(): void {
    if (!this.selectedMethod || !this.order?.id) {
      toast.error('❌ Vui lòng chọn phương thức thanh toán!');
      this.errorMessage = 'Vui lòng chọn phương thức thanh toán để tiếp tục.';
      return;
    }

    const paymentRequest: CustomPaymentRequest = { orderId: this.order.id };
    this.lastPaymentRequest = paymentRequest; // Store for retry purposes
    this.processPayment(paymentRequest);
  }

  private processPayment(paymentRequest: CustomPaymentRequest): void {
    this.isProcessing = true;
    this.errorMessage = '';

    const paymentObservable =
      this.selectedMethod === 'MOMO'
        ? this.paymentService.createMomoPayment(paymentRequest)
        : this.paymentService.createVnpayPayment(paymentRequest);

    paymentObservable
      .pipe(
        finalize(() => {
          this.isProcessing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response && response.paymentUrl) {
            this.successMessage = 'Đã tạo yêu cầu thanh toán thành công!';
            toast.success('✅ Chuyển hướng đến cổng thanh toán!');
            this.paymentCompleted.emit(response.paymentUrl);
            window.open(response.paymentUrl, '_blank');
            this.retryCount = 0; // Reset retry count on success
          } else {
            this.handlePaymentError('Không tìm thấy đường dẫn thanh toán trong phản hồi.');
          }
        },
        error: (error) => {
          this.handlePaymentError(error);
        },
      });
  }

  private handlePaymentError(error: any): void {
    const errorMessage = error?.error?.message || error?.message || 'Đã xảy ra lỗi trong quá trình thanh toán.';
    console.error(`❌ Lỗi khi tạo thanh toán ${this.selectedMethod}:`, error);
    this.errorMessage = errorMessage;
    toast.error(`❌ ${errorMessage}`);
  }

  retryOperation(): void {
    if (this.isProcessing) {
      return; // Prevent multiple concurrent requests
    }

    if (this.retryCount >= this.maxRetries) {
      toast.error('❌ Đã vượt quá số lần thử lại cho phép. Vui lòng thử lại sau.');
      this.errorMessage =
        'Đã vượt quá số lần thử lại cho phép. Vui lòng thử lại sau hoặc chọn phương thức thanh toán khác.';
      return;
    }

    if (!this.lastPaymentRequest || !this.selectedMethod) {
      toast.error('❌ Không thể thực hiện lại thanh toán. Vui lòng thử lại từ đầu.');
      return;
    }

    this.retryCount++;
    toast.info(`🔄 Đang thử lại lần ${this.retryCount}...`);
    this.processPayment(this.lastPaymentRequest);
  }
}
