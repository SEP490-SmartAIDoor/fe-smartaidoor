import { DeviceStatus } from 'src/app/core/models/device.model';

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

export interface AssignDeviceBatchRequest {
  deviceID: string;
  startDate: Date;
  quantity: number;
  createdBy?: string;
}
