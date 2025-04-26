import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BaseResponse } from '../models/base-response.model';
import { BasePagedResponse } from '../models/paged-response.model';
import { Gate } from 'src/app/modules/dashboard/models/gate.model';
import { DevicePagedRequest } from 'src/app/modules/dashboard/models/requests/device-paged-requests.model';
import { Device } from '../models/device.model';
import {
  AssignDeviceBatchRequest,
  CreateOrUpdateDeviceRequest,
} from 'src/app/modules/dashboard/models/requests/device-requests.model';
import { DeviceAssignedByAdminResponse, UnassignDeviceFromCustomerResponse } from '../models/userdevice-response';
import { AssignDeviceToCustomerRequest, UnassignDeviceFromCustomerRequest } from '../models/userdevice-request';
import { CustomerSubscriptionInfo } from '../models/subscription-response';
import {
  CustomerDeviceResponse,
  UnassignDeviceFromGateResponse,
} from 'src/app/modules/dashboard/models/device-response.model';
import { UnassignDeviceFromGateRequest } from '../models/gatedevice-request';

@Injectable({
  providedIn: 'root',
})
export class DeviceManagementService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/devices`;

  constructor(private http: HttpClient) {}

  // Admin endpoints
  getAllDevices(): Observable<BaseResponse<Device[]>> {
    return this.http.get<BaseResponse<Device[]>>(this.apiUrl);
  }

  getDeviceById(id: string): Observable<BaseResponse<Device>> {
    return this.http.get<BaseResponse<Device>>(`${this.apiUrl}/${id}`);
  }

  createBatchDevices(devices: CreateOrUpdateDeviceRequest[]): Observable<BaseResponse<Device[]>> {
    return this.http.post<BaseResponse<Device[]>>(`${this.apiUrl}/batch`, devices);
  }

  updateDevice(id: string, device: CreateOrUpdateDeviceRequest): Observable<BaseResponse<Device>> {
    return this.http.put<BaseResponse<Device>>(`${this.apiUrl}/${id}`, device);
  }

  deleteDevice(id: string): Observable<BaseResponse<boolean>> {
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${id}`);
  }

  getPagedDevices(params: DevicePagedRequest): Observable<BasePagedResponse<Device[]>> {
    let httpParams = new HttpParams()
      .set('pageIndex', params.pageIndex.toString())
      .set('pageSize', params.pageSize.toString());

    if (params.searchTerm) {
      httpParams = httpParams.set('searchTerm', params.searchTerm);
    }

    if (params.sortColumn) {
      httpParams = httpParams.set('orderBy', params.sortColumn);
    }

    return this.http.get<BasePagedResponse<Device[]>>(`${this.apiUrl}/paged`, { params: httpParams });
  }

  // Admin device assignment endpoints
  getDevicesAssignedToCustomer(): Observable<BaseResponse<DeviceAssignedByAdminResponse[]>> {
    return this.http.get<BaseResponse<DeviceAssignedByAdminResponse[]>>(`${this.apiUrl}/assignment/customer`);
  }

  assignDevicesToCustomer(requests: AssignDeviceToCustomerRequest[]): Observable<BaseResponse<Device>> {
    return this.http.post<BaseResponse<Device>>(`${this.apiUrl}/batch/customer`, requests);
  }

  unassignDeviceFromCustomer(
    request: UnassignDeviceFromCustomerRequest,
  ): Observable<BaseResponse<UnassignDeviceFromCustomerResponse>> {
    return this.http.post<BaseResponse<UnassignDeviceFromCustomerResponse>>(
      `${this.apiUrl}/assignment/customer`,
      request,
    );
  }

  getCustomersWithActiveSubscription(): Observable<BaseResponse<CustomerSubscriptionInfo[]>> {
    return this.http.get<BaseResponse<CustomerSubscriptionInfo[]>>(`${this.apiUrl}/customers`);
  }

  confirmDeviceInstallation(id: string): Observable<BaseResponse<Device>> {
    return this.http.put<BaseResponse<Device>>(`${this.apiUrl}/${id}/confirm-installation`, {});
  }

  moveDeviceToMaintenance(id: string): Observable<BaseResponse<Device>> {
    return this.http.put<BaseResponse<Device>>(`${this.apiUrl}/${id}/maintenance`, {});
  }

  restoreDeviceFromMaintenance(id: string): Observable<BaseResponse<Device>> {
    return this.http.put<BaseResponse<Device>>(`${this.apiUrl}/${id}/restore-maintenance`, {});
  }

  // Customer endpoints
  getCustomerDevices(): Observable<BaseResponse<CustomerDeviceResponse[]>> {
    return this.http.get<BaseResponse<CustomerDeviceResponse[]>>(`${this.apiUrl}/customer`);
  }

  getAvailableGates(): Observable<BaseResponse<Gate[]>> {
    return this.http.get<BaseResponse<Gate[]>>(`${this.apiUrl}/gate`);
  }

  assignDeviceBatchToGate(gateId: string, requests: AssignDeviceBatchRequest[]): Observable<BaseResponse<Device[]>> {
    return this.http.post<BaseResponse<Device[]>>(`${this.apiUrl}/${gateId}/batch/gate`, requests);
  }

  unassignDeviceFromGate(
    request: UnassignDeviceFromGateRequest,
  ): Observable<BaseResponse<UnassignDeviceFromGateResponse>> {
    return this.http.post<BaseResponse<UnassignDeviceFromGateResponse>>(`${this.apiUrl}/assignment/gate`, request);
  }
}
