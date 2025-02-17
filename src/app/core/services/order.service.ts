import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Order, OrderRequest } from '../models/order.model';
import { BaseResponse } from '../models/base-response.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/orders`;

  constructor(private http: HttpClient) {}

  /** 🛒 Tạo đơn hàng */
  createOrder(order: OrderRequest): Observable<BaseResponse<any>> {
    return this.http.post<BaseResponse<any>>(this.apiUrl, order);
  }

  /** 🔍 Lấy đơn hàng theo ID */
  getOrderById(orderId: string): Observable<BaseResponse<Order>> {
    return this.http.get<BaseResponse<Order>>(`${this.apiUrl}/${orderId}`);
  }

  /** 📋 Lấy danh sách đơn hàng của người dùng */
  getOrdersByUserId(userId: string): Observable<BaseResponse<Order[]>> {
    return this.http.get<BaseResponse<Order[]>>(`${this.apiUrl}/user/${userId}`);
  }

  /** 📄 Lấy danh sách đơn hàng có phân trang */
  getPagedOrders(
    pageIndex: number,
    pageSize: number,
    searchTerm: string = '',
    orderBy: string = '',
  ): Observable<BaseResponse<Order[]>> {
    return this.http.get<BaseResponse<Order[]>>(
      `${this.apiUrl}/paged?pageIndex=${pageIndex}&pageSize=${pageSize}&searchTerm=${searchTerm}&orderBy=${orderBy}`,
    );
  }
}
