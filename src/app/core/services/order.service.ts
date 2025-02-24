import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseListResponse, BaseResponse } from '../models/base-response.model';
import { OrderResponse } from 'src/app/modules/uikit/pages/table/model/responses/order-response';
import { environment } from 'src/environments/environment';
import { Order, OrderRequest } from '../models/order.model';

@Injectable({
  providedIn: 'root'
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

  getOrders(
    pageNumber: number,
    pageSize: number,
    sortBy: string,
    sortDirection: string,
    searchTerm: string
  ): Observable<BaseListResponse<OrderResponse>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString())
      .set('sortBy', sortBy)
      .set('sortDirection', sortDirection)
      .set('searchTerm', searchTerm);

    return this.http.get<BaseListResponse<OrderResponse>>(`${this.apiUrl}/manager`, { params });
  }

  getOrderDetails(id: string): Observable<BaseResponse<OrderResponse>> {
    return this.http.get<BaseResponse<OrderResponse>>(`${this.apiUrl}/manager/${id}`);
  }
}
