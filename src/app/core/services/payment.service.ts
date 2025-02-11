import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TransactionResponse } from '../models/transaction.model';
import { BaseResponse } from '../models/base-response.model';
import { CustomPaymentRequest } from '../models/payment.model'; // Import your custom type

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/payments`;

  constructor(private http: HttpClient) {}

  createMomoPayment(paymentRequest: CustomPaymentRequest): void {
    this.http.post(`${this.apiUrl}/momo`, paymentRequest, { responseType: 'text' }).subscribe(
      (redirectUrl) => {
        window.location.href = redirectUrl;
      },
      (error) => {
        console.error('Lỗi tạo thanh toán MoMo:', error);
      },
    );
  }

  createVnpayPayment(paymentRequest: CustomPaymentRequest): void {
    this.http.post(`${this.apiUrl}/vnpay`, paymentRequest, { responseType: 'text' }).subscribe(
      (redirectUrl) => {
        window.location.href = redirectUrl;
      },
      (error) => {
        console.error('Lỗi tạo thanh toán VnPay:', error);
      },
    );
  }

  processPaymentCallback(queryParams: string): Observable<BaseResponse<TransactionResponse>> {
    return this.http.get<BaseResponse<TransactionResponse>>(`${this.apiUrl}/callback?${queryParams}`);
  }
}
