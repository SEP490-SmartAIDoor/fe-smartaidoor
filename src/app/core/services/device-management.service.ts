import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BaseResponse } from '../models/base-response.model';
import { Device } from 'src/app/modules/dashboard/models/device.model';
import {
  AssignDeviceBatchRequest,
  CreateOrUpdateDeviceRequest,
} from 'src/app/modules/dashboard/models/requests/device-requests.model';
import { BasePagedResponse } from '../models/paged-response.model';
import { Gate } from 'src/app/modules/dashboard/models/gate.model';

@Injectable({
  providedIn: 'root',
})
export class DeviceManagementService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/devices`;

  constructor(private http: HttpClient) {}

  getAllDevices(): Observable<BaseResponse<Device[]>> {
    return this.http.get<BaseResponse<Device[]>>(this.apiUrl);
  }

  getDeviceById(id: string): Observable<BaseResponse<Device>> {
    return this.http.get<BaseResponse<Device>>(`${this.apiUrl}/${id}`);
  }

  getAvailableGates(): Observable<BaseResponse<Gate[]>> {
    return this.http.get<BaseResponse<Gate[]>>(`${this.apiUrl}/gate`);
  }

  createDevice(device: CreateOrUpdateDeviceRequest): Observable<BaseResponse<Device>> {
    return this.http.post<BaseResponse<Device>>(this.apiUrl, device);
  }

  updateDevice(id: string, device: CreateOrUpdateDeviceRequest): Observable<BaseResponse<Device>> {
    return this.http.put<BaseResponse<Device>>(`${this.apiUrl}/${id}`, device);
  }

  deleteDevice(id: string): Observable<BaseResponse<boolean>> {
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${id}`);
  }

  assignDevicesToGate(deviceId: string, assignments: AssignDeviceBatchRequest[]): Observable<BaseResponse<Device>> {
    return this.http.post<BaseResponse<Device>>(`${this.apiUrl}/${deviceId}/batch`, assignments);
  }

  getPagedDevices(
    pageIndex: number = 1,
    pageSize: number = 10,
    searchTerm: string = '',
    orderBy: string | null = null,
  ): Observable<BasePagedResponse<Device[]>> {
    const params = new HttpParams()
      .set('pageIndex', pageIndex.toString())
      .set('pageSize', pageSize.toString())
      .set('searchTerm', searchTerm)
      .set('orderBy', orderBy || '');

    return this.http.get<BasePagedResponse<Device[]>>(`${this.apiUrl}/paged`, { params });
  }
}
