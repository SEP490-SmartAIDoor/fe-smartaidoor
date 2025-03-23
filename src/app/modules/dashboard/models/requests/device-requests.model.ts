import { DeviceStatus } from '../device-response.model';

export interface CreateOrUpdateDeviceRequest {
  deviceName: string;
  serialNumber: string;
  manufactureDate: Date;
  manufacturer: string;
  model: string;
  status?: DeviceStatus;
  quantity: number;
  createdBy?: string;
}

export interface AssignMultipleDevicesToGateRequest {
  deviceId: string;
  assignments: AssignDeviceBatchRequest[];
}

export interface AssignDeviceBatchRequest {
  deviceID: string;
  startDate: Date;
  quantity: number;
  createdBy?: string;
}

export interface AssignDeviceToCustomerRequest {
  deviceId: string;
  customerId: string;
  companyId: string;
  quantity: number;
}

export interface UnassignDeviceFromCustomerRequest {
  userID: string;
  deviceId: string;
  quantity: number;
}

export interface UnassignDeviceFromGateRequest {
  deviceId: string;
  gateId: string;
  quantity: number;
}