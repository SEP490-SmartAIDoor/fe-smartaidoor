import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { BaseResponse } from '../models/base-response.model';
import { DashboardOverviewDto } from '../models/dashboard-overview.dto'; // Bạn có thể đổi đường dẫn, tên file DTO tuỳ theo cấu trúc dự án
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/dashboards`;

  constructor(private http: HttpClient) {}

  getDashboardOverview(): Observable<BaseResponse<DashboardOverviewDto>> {
    return this.http.get<BaseResponse<DashboardOverviewDto>>(this.apiUrl);
  }
}
