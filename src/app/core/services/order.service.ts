// order.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseListResponse, BaseResponse } from '../models/base-response.model';
import { OrderResponse } from 'src/app/modules/uikit/pages/table/model/responses/order-response';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/orders`;

  constructor(private http: HttpClient) {}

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
