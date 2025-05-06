import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { BaseResponse } from '../models/base-response.model';
import { Organization } from '../models/organization.model';
import { Guid } from 'guid-typescript';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class OrganizationService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/organizations`;

  constructor(private http: HttpClient) {}

  getOrganizations(): Observable<BaseResponse<Organization[]>> {
    return this.http.get<BaseResponse<Organization[]>>(this.apiUrl);
  }

  getOrganization(id: Guid): Observable<BaseResponse<Organization>> {
    return this.http.get<BaseResponse<Organization>>(`${this.apiUrl}/${id}`);
  }

  createOrganization(model: Organization): Observable<void> {
    return this.http.post<BaseResponse<Organization>>(this.apiUrl, model).pipe(
      map((resp) => {
        if (!resp.success) {
          // ném ra business-error, bypass mọi catchError bên dưới
          const msg = resp.errors?.length ? resp.errors.join(', ') : resp.message || 'Tạo tổ chức thất bại';
          throw new Error(msg);
        }
        // resp.success === true => hoàn thành (void)
      }),
      catchError((err) => {
        if (err instanceof HttpErrorResponse) {
          // network / server 500…
          return throwError(() => new Error('Lỗi kết nối, vui lòng thử lại sau.'));
        }
        // Error mình tự throw phía trên thì propagate
        return throwError(() => err);
      }),
    );
  }

  updateOrganization(id: string, model: Organization): Observable<void> {
    return this.http.put<BaseResponse<Organization>>(`${this.apiUrl}/${id}`, model).pipe(
      map((resp) => {
        if (!resp.success) {
          const msg = resp.errors?.length ? resp.errors.join(', ') : resp.message || 'Cập nhật tổ chức thất bại';
          throw new Error(msg);
        }
      }),
      catchError((err) => {
        if (err instanceof HttpErrorResponse) {
          return throwError(() => new Error('Lỗi kết nối, vui lòng thử lại sau.'));
        }
        return throwError(() => err);
      }),
    );
  }
  deleteOrganization(id: Guid): Observable<BaseResponse<Organization>> {
    return this.http.delete<BaseResponse<Organization>>(`${this.apiUrl}/${id}`);
  }

  getOrganizationById(id: Guid): Observable<BaseResponse<Organization>> {
    return this.http.get<BaseResponse<Organization>>(`${this.apiUrl}/${id}`);
  }
}
