import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BaseListResponse, BaseResponse } from '../models/base-response.model';
import { Guid } from 'guid-typescript';
import { OrganizationMember } from '../models/organization-member.model';
import { CreateOrganizationMemberRequest } from '../models/create-organization-member-request.model';
import { UpdateOrganizationMemberRequest } from '../models/update-organization-member-request.model';

@Injectable({
  providedIn: 'root',
})
export class OrganizationMemberService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/organization-members`;

  constructor(private http: HttpClient) {}

  getAllByOrganizationId(organizationId: Guid): Observable<BaseResponse<OrganizationMember[]>> {
    return this.http.get<BaseResponse<OrganizationMember[]>>(`${this.apiUrl}/organization/${organizationId}`);
  }

  getById(id: Guid): Observable<BaseResponse<OrganizationMember>> {
    return this.http.get<BaseResponse<OrganizationMember>>(`${this.apiUrl}/${id}`);
  }

  getPagedByOrganizationId(
    organizationId: Guid,
    searchTerm: string = '',
    orderBy: string = '',
    pageIndex: number = 1,
    pageSize: number = 10
  ): Observable<BaseListResponse<OrganizationMember>> {
    return this.http.get<BaseListResponse<OrganizationMember>>(
      `${this.apiUrl}/organization/${organizationId}/paged?searchTerm=${searchTerm}&orderBy=${orderBy}&pageIndex=${pageIndex}&pageSize=${pageSize}`
    );
  }

  addMember(request: CreateOrganizationMemberRequest): Observable<BaseResponse<OrganizationMember>> {
    return this.http.post<BaseResponse<OrganizationMember>>(this.apiUrl, request);
  }

  updateMember(id: Guid, request: UpdateOrganizationMemberRequest): Observable<BaseResponse<OrganizationMember>> {
    return this.http.put<BaseResponse<OrganizationMember>>(`${this.apiUrl}/${id}`, request);
  }

  removeMember(id: Guid): Observable<BaseResponse<boolean>> {
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${id}`);
  }

  removeMembers(ids: Guid[]): Observable<BaseResponse<boolean>> {
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/bulk`, { body: ids });
  }
}