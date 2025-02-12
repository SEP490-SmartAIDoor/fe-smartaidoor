// payment-callback.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from 'src/app/core/services/payment.service';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import { TransactionResponse } from 'src/app/core/models/transaction.model';
import { ThemeService } from 'src/app/core/services/theme.service';

@Component({
  selector: 'app-payment-callback',
  templateUrl: './payment-callback.component.html',
  styleUrls: ['./payment-callback.component.scss'],
})
export class PaymentCallbackComponent implements OnInit {
  status: string = 'pending';
  message: string = 'Đang xử lý giao dịch...';
  orderId: string = '';
  transactionId: string = '';

  constructor(
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    public router: Router,
    public themeService: ThemeService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const queryString = new URLSearchParams(params).toString();
      this.processPayment(queryString);
    });
  }

  processPayment(queryString: string): void {
    this.paymentService.processPaymentCallback(queryString).subscribe(
      (response: BaseResponse<TransactionResponse>) => {
        if (response.success) {
          this.status = 'success';
          this.message = 'Thanh toán thành công!';
          this.orderId = response.data.orderId;
          this.transactionId = response.data.id;
        } else {
          this.status = 'failed';
          this.message = response.message || 'Giao dịch thất bại!';
        }
      },
      (error) => {
        console.error('Lỗi xác nhận giao dịch:', error);
        this.status = 'failed';
        this.message = 'Lỗi xử lý callback';
      },
    );
  }

  downloadInvoice(): void {
    console.log('Downloading invoice for Order ID:', this.orderId);
    alert('Invoice download feature will be implemented soon.');
  }
}
