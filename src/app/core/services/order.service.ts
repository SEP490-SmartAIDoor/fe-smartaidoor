import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Order } from '../models/order.model';
import { BaseResponse } from '../models/base-response.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/payments/orders`;

  constructor(private http: HttpClient) {}

  createOrder(order: Order): Observable<BaseResponse<Order>> {
    return this.http.post<BaseResponse<Order>>(this.apiUrl, order);
  }

  getOrderById(orderId: string): Observable<BaseResponse<Order>> {
    return this.http.get<BaseResponse<Order>>(`${this.apiUrl}/${orderId}`);
  }
}
