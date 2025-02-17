import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { PaymentService } from 'src/app/core/services/payment.service';
import { Order } from 'src/app/core/models/order.model';
import { CustomPaymentRequest } from 'src/app/core/models/payment.model';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
})
export class PaymentComponent implements OnInit {
  @Input() order: Order | null = null;
  @Output() paymentCompleted = new EventEmitter<string>();
  selectedMethod: 'MOMO' | 'VNPAY' | null = null;
  isProcessing = false;

  constructor(private paymentService: PaymentService) {}

  ngOnInit(): void {
    if (!this.order || !this.order.id) {
      console.error('⚠️ Không có đơn hàng hợp lệ.');
      toast.error('❌ Không tìm thấy đơn hàng!');
    }
  }

  selectPaymentMethod(method: 'MOMO' | 'VNPAY'): void {
    this.selectedMethod = method;
  }

  confirmPayment(): void {
    if (!this.selectedMethod || !this.order?.id) {
      toast.error('❌ Vui lòng chọn phương thức thanh toán!');
      return;
    }

    const paymentRequest: CustomPaymentRequest = { orderId: this.order.id };
    this.isProcessing = true;

    const paymentObservable =
      this.selectedMethod === 'MOMO'
        ? this.paymentService.createMomoPayment(paymentRequest)
        : this.paymentService.createVnpayPayment(paymentRequest);

    paymentObservable.subscribe({
      next: (response) => {
        this.isProcessing = false;
        if (response && response.paymentUrl) {
          toast.success('✅ Chuyển hướng đến cổng thanh toán!');
          this.paymentCompleted.emit(response.paymentUrl);
          window.open(response.paymentUrl, '_blank');
        } else {
          toast.error('❌ Không tìm thấy paymentUrl trong response.');
        }
      },
      error: (error) => {
        this.isProcessing = false;
        console.error(`❌ Lỗi khi tạo thanh toán ${this.selectedMethod}:`, error);
        toast.error('❌ Lỗi khi tạo yêu cầu thanh toán, vui lòng thử lại!');
      },
    });
  }
}
