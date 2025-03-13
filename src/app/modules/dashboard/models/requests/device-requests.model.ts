import { DeviceStatus } from '../device.model';

export interface CreateOrUpdateDeviceRequest {
  deviceName: string;
  serialNumber: string;
  manufactureDate: Date;
  manufacturer: string;
  model: string;
  price: number;
  status?: DeviceStatus;
  quantity: number;
  createdBy?: string;
}

export interface AssignDeviceBatchRequest {
  gateID: string;
  startDate: Date;
  endDate: Date;
  quantity: number;
  createdBy?: string;
}
