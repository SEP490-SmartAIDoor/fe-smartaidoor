import { Component } from '@angular/core';
import { PaymentService } from 'src/app/core/services/payment.service';
import { CustomPaymentRequest } from 'src/app/core/models/payment.model';

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
  styleUrls: [],
})
export class PaymentComponent {
  orderId: string = '';

  constructor(private paymentService: PaymentService) {}

  payWithMomo(): void {
    if (!this.orderId.trim()) {
      alert('Vui lòng nhập Order ID');
      return;
    }

    const paymentRequest: CustomPaymentRequest = { orderId: this.orderId };

    this.paymentService.createMomoPayment(paymentRequest).subscribe(
      (response) => {
        console.log('Full API Response:', response);
        console.log('Payment URL (Extracted):', response.paymentUrl);
        if (response && response.paymentUrl) {
          window.open(response.paymentUrl, '_blank');
        } else {
          console.error('Không tìm thấy paymentUrl trong response.');
        }
      },
      (error) => {
        console.error('Lỗi khi tạo thanh toán MoMo:', error);
      },
    );
  }

  payWithVnpay(): void {
    if (!this.orderId.trim()) {
      alert('Vui lòng nhập Order ID');
      return;
    }

    const paymentRequest: CustomPaymentRequest = { orderId: this.orderId };

    this.paymentService.createVnpayPayment(paymentRequest).subscribe(
      (response) => {
        console.log('Full API Response:', response);
        console.log('Payment URL (Extracted):', response.paymentUrl);
        if (response && response.paymentUrl) {
          window.open(response.paymentUrl, '_blank');
        } else {
          console.error('Không tìm thấy paymentUrl trong response.');
        }
      },
      (error) => {
        console.error('Lỗi khi tạo thanh toán VnPay:', error);
      },
    );
  }
}
