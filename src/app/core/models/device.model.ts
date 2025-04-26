/* eslint-disable @typescript-eslint/naming-convention */
import { DeviceAssignment } from 'src/app/modules/dashboard/models/device-assigment.model';
import { CustomerInfoResponse, InstallationInfo } from './userdevice-response';

export interface Device {
  deviceID: string;
  deviceName: string;
  serialNumber: string;
  manufacturer: string;
  model: string;
  code: string;
  status: DeviceStatus;
  manufactureDate: Date;
  companyID?: string;
  companyName?: string;
  organizationID?: string;
  organizationName?: string;
  createdDate?: Date;
  deviceAssignments?: DeviceAssignment[];
  customerInfo?: CustomerInfoResponse;
  installationDates?: InstallationInfo[];
}

export enum DeviceStatus {
  AVAILABLE = 'AVAILABLE',
  INSTALLED = 'INSTALLED',
  MAINTENANCE = 'MAINTENANCE',
  INACTIVE = 'INACTIVE',
  PENDING_REQUEST = 'PENDING_REQUEST',
  PENDING_INSTALLATION = 'PENDING_INSTALLATION',
}
