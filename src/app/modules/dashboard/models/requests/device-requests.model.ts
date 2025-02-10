import { DeviceStatus } from '../device.model';

export interface CreateOrUpdateDeviceRequest {
  deviceName: string;
  serialNumber: string;
  manufactureDate: Date;
  manufacturer: string;
  model: string;
  price: number;
  status?: DeviceStatus;
  lastMaintenanceDate?: Date;
  quantity: number;
  createdBy?: string;
}

export interface AssignDeviceBatchRequest {
  gateID: string;
  installDate: Date;
  quantity: number;
  createdBy?: string;
}
