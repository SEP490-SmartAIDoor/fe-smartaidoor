import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  ApprovalStatus,
  CreateEmployeeScheduleRequest,
  EmployeeSchedule,
  UpdateEmployeeScheduleRequest,
} from '../models/employee-schedule.model';
import { BaseListResponse, BaseResponse } from '../models/base-response.model';

@Injectable({
  providedIn: 'root',
})
export class EmployeeScheduleService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/employee-schedules`;

  constructor(private http: HttpClient) {}

  createBatch(requests: CreateEmployeeScheduleRequest[]): Observable<BaseResponse<EmployeeSchedule[]>> {
    return this.http.post<BaseResponse<EmployeeSchedule[]>>(`${this.apiUrl}/batch`, requests);
  }

  update(scheduleId: string, request: UpdateEmployeeScheduleRequest): Observable<BaseResponse<EmployeeSchedule>> {
    return this.http.put<BaseResponse<EmployeeSchedule>>(`${this.apiUrl}/${scheduleId}`, request);
  }

  delete(scheduleId: string): Observable<BaseResponse<boolean>> {
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${scheduleId}`);
  }

  getById(scheduleId: string, approvalStatus?: ApprovalStatus): Observable<BaseResponse<EmployeeSchedule>> {
    let params = new HttpParams();
    if (approvalStatus !== undefined && approvalStatus !== null) {
      params = params.set('approval-status', approvalStatus);
    }
    const url = `${this.apiUrl}/${scheduleId}/customer`;
    return this.http.get<BaseResponse<EmployeeSchedule>>(url, { params });
  }

  getOvertimeRequests(
    companyId: string,
    pageNumber: number = 1,
    pageSize: number = 10,
    sortBy: string = 'timestamp',
    sortDirection: string = 'desc',
    searchTerm: string = '',
    approvalStatus: string | null = null,
  ): Observable<BaseListResponse<EmployeeSchedule>> {
    let params = new HttpParams()
      .set('page-number', pageNumber.toString())
      .set('page-size', pageSize.toString())
      .set('sort-by', sortBy)
      .set('sort-direction', sortDirection);

    if (searchTerm) {
      params = params.set('search-term', searchTerm);
    }

    if (approvalStatus) {
      params = params.set('approval-status', approvalStatus);
    }

    return this.http.get<BaseListResponse<EmployeeSchedule>>(`${this.apiUrl}/${companyId}/company`, { params });
  }

  approveOvertimeRequest(scheduleId: string, isApproved: boolean, reason?: string): Observable<BaseResponse<boolean>> {
    let params = new HttpParams().set('is-approved', isApproved.toString());

    if (!isApproved && reason) {
      params = params.set('reason', reason);
    }

    return this.http.put<BaseResponse<boolean>>(`${this.apiUrl}/overtime/${scheduleId}/approval`, null, { params });
  }
}
