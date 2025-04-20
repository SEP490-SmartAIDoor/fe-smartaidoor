import { Component, EventEmitter, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { PaymentService } from 'src/app/core/services/payment.service';
import { Order } from 'src/app/core/models/order.model';
import { CustomPaymentRequest } from 'src/app/core/models/payment.model';
import { toast } from 'ngx-sonner';
import { finalize } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { OrderService } from 'src/app/core/services/order.service';
import { UserService } from 'src/app/core/services/user.service';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
})
export class PaymentComponent implements OnInit {
  @Input() order: Order | null = null;
  @Output() paymentCompleted = new EventEmitter<string>();
  selectedMethod: 'MOMO' | 'VNPAY' | null = null;
  isProcessing = false;
  isLoading = false;
  retryCount = 0;
  maxRetries = 3;

  @ViewChild('loadingSpinner') loadingSpinner!: TemplateRef<any>;
  @ViewChild('errorAlert') errorAlert!: TemplateRef<any>;
  @ViewChild('successNotification') successNotification!: TemplateRef<any>;

  errorMessage: string = '';
  successMessage: string = '';
  lastPaymentRequest: CustomPaymentRequest | null = null;

  constructor(
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    private orderService: OrderService,
    private userService: UserService,
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.route.paramMap.subscribe((paramMap) => {
      const routeOrderId = paramMap.get('orderId');
      if (routeOrderId) {
        this.loadOrderById(routeOrderId);
      }
    });

    if (this.order?.id) {
      console.log('✅ Order nhận từ Input:', this.order);
      this.isLoading = false;
    }
  }

  loadOrderById(orderId: string): void {
    this.isProcessing = true;
    this.orderService.getOrderById(orderId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.order = res.data;
          this.order.subscriptions = res.data.subscriptions ?? [];
          if (!this.order.organizationName) this.order.organizationName = 'Chưa cập nhật';
          if (!this.order.companyName) this.order.companyName = 'Chưa cập nhật';
          this.successMessage = 'Đã tải thông tin đơn hàng thành công!';

          if (res.data.userID) {
            this.userService.getUserById(res.data.userID.toString()).subscribe({
              next: (userRes) => {
                console.log('✅ Người đại diện:', userRes.data);
                if (this.order) {
                  this.order.user = {
                    ...userRes.data,
                    id: Guid.parse(userRes.data.id),
                  };
                }
              },
              error: (err) => {
                console.error('❌ Lỗi khi lấy thông tin người đại diện:', err);
              },
            });
          }
        } else {
          this.errorMessage = 'Không tìm thấy đơn hàng!';
          toast.error(this.errorMessage);
        }
        this.isProcessing = false;
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Lỗi khi tải thông tin đơn hàng.';
        console.error(err);
        toast.error(this.errorMessage);
        this.isProcessing = false;
        this.isLoading = false;
      },
    });
  }

  selectPaymentMethod(method: 'MOMO' | 'VNPAY'): void {
    this.selectedMethod = method;
    this.errorMessage = '';
    this.retryCount = 0;
  }

  confirmPayment(): void {
    if (!this.selectedMethod || !this.order?.id) {
      toast.error('❌ Vui lòng chọn phương thức thanh toán!');
      this.errorMessage = 'Vui lòng chọn phương thức thanh toán để tiếp tục.';
      return;
    }

    const paymentRequest: CustomPaymentRequest = { orderId: this.order.id };
    this.lastPaymentRequest = paymentRequest;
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
            this.retryCount = 0;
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
      return;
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

  // Định dạng giá tiền theo định dạng Việt Nam
  formatPrice(price: number | undefined): string {
    if (!price) return '0 đ';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(price)
      .replace('₫', ' đ');
  }

  // Xác định đơn vị thời gian (tháng hoặc năm) dựa trên durationMonths
  getDurationText(): string {
    if (!this.order?.subscriptions || this.order.subscriptions.length === 0) {
      return '';
    }

    // Lấy durationMonths lớn nhất từ các subscription
    const maxDurationMonths = Math.max(...this.order.subscriptions.map((sub) => sub.durationMonths || 1));

    // Nếu durationMonths ≥ 12, hiển thị theo năm, ngược lại theo tháng
    if (maxDurationMonths >= 12) {
      const years = Math.floor(maxDurationMonths / 12);
      return `${years} năm`;
    }
    return `${maxDurationMonths} tháng`;
  }
}
