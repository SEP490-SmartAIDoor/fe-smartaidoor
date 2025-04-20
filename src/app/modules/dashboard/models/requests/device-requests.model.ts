import { DeviceStatus } from 'src/app/core/models/device.model';

export interface CreateOrUpdateDeviceRequest {
  deviceName: string;
  serialNumber: string;
  manufactureDate: Date;
  manufacturer: string;
  model: string;
  status?: DeviceStatus;
  createdBy?: string;
}

export interface AssignDeviceBatchRequest {
  deviceID: string;
  roomId: string;
  startDate: Date;
  createdBy?: string;
}
