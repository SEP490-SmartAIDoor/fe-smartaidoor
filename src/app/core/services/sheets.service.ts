import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BaseResponse } from '../models/base-response.model';
import { SubscriptionRequestDto } from '../models/subscription-request-dto.model';
import { SupportRequestDto } from '../models/support-request-dto.model';

@Injectable({
  providedIn: 'root',
})
export class SheetsService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/sheets`;

  constructor(private http: HttpClient) {}

  approveRequest(requestId: number): Observable<BaseResponse<string>> {
    return this.http.post<BaseResponse<string>>(`${this.apiUrl}/approve/${requestId}`, {});
  }

  rejectRequest(requestId: number, reason: string): Observable<BaseResponse<string>> {
    return this.http.post<BaseResponse<string>>(`${this.apiUrl}/reject/${requestId}`, reason);
  }

  getRequestById(id: number): Observable<BaseResponse<SubscriptionRequestDto>> {
    return this.http.get<BaseResponse<SubscriptionRequestDto>>(`${this.apiUrl}/${id}`);
  }

  getAllRequests(): Observable<BaseResponse<SubscriptionRequestDto[]>> {
    return this.http.get<BaseResponse<SubscriptionRequestDto[]>>(`${this.apiUrl}`);
  }

  getAllSupportRequests(): Observable<BaseResponse<SupportRequestDto[]>> {
    return this.http.get<BaseResponse<SupportRequestDto[]>>(`${this.apiUrl}/support`);
  }

  getSupportAttachment(fileId: string): Observable<{ base64: string }> {
    return this.http.get<{ base64: string }>(`${this.apiUrl}/support/attachment/${fileId}`);
  }
}
