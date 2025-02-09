/* eslint-disable @typescript-eslint/naming-convention */
import { DeviceAssignment } from './device-assigment.model';

export interface Device {
  deviceID: string;
  deviceName: string;
  serialNumber: string;
  manufacturer: string;
  model: string;
  status: DeviceStatus;
  price: number;
  manufactureDate: Date;
  lastMaintenanceDate?: Date;
  totalQuantity: number;
  totalAssigned: number;
  deviceAssignments?: DeviceAssignment[];
}

export enum DeviceStatus {
  AVAILABLE = 'AVAILABLE',
  INSTALLED = 'INSTALLED',
  MAINTENANCE = 'MAINTENANCE',
}
