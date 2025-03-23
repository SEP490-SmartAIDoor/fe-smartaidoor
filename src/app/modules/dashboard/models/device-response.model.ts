/* eslint-disable @typescript-eslint/naming-convention */

import { DeviceAssignment } from './device-assigment.model';

export interface Device {
  deviceID: string;
  deviceName: string;
  serialNumber: string;
  manufacturer: string;
  model: string;
  status: DeviceStatus;
  manufactureDate: Date;
  totalQuantity: number;
  totalAssigned: number;
  companyID?: string;
  companyName?: string;
  organizationID?: string;
  organizationName?: string;
  deviceAssignments?: DeviceAssignment[];
}

export interface CustomerSubscriptionInfo {
  userID: string;
  personName: string;
  email: string;
  phoneNumber: string;
  organizationName: string;
  organizationID: string;
  companyName: string;
  companyID: string;
  totalDevicesLimit: number;
  currentAssignedDevices: number;
}

// Mở rộng model để hiển thị trên UI
export interface CustomerSubscriptionDisplay {
  id: string;
  name: string;
  email: string;
  organization: string;
  company: string;
  devicesLimit: number; // Giới hạn thiết bị của công ty này (từ subscription)
  devicesUsed: number;  // Số thiết bị đã sử dụng của công ty này
  remainingDevices: number; // Số thiết bị còn lại của công ty này
  originalData: CustomerSubscriptionInfo;
}

export interface CustomerDeviceAssignmentResponse {
  gateId: string;
  gateName: string;
  roomNumber: string;
  floor: string;
  location: string;
  assignedQuantity: number;
  startDate: Date | null;
  endDate: Date | null;
}

export interface CustomerDeviceResponse {
  id: string;
  deviceName: string;
  serialNumber: string;
  manufacturer: string;
  model: string;
  status: DeviceStatus;
  manufactureDate: Date;
  totalQuantity: number;
  assignedQuantity: number;
  availableQuantity: number;
  companyId?: string;
  companyName?: string;
  organizationId?: string;
  organizationName?: string;
  gateAssignments: CustomerDeviceAssignmentResponse[];
}

export interface CustomerInfoResponse {
  userId: string;
  personName: string;
  email: string;
  organizationName: string;
  deviceAssignments?: {
    startDate: Date;
    endDate: Date;
    quantity: number;
  }[];
}

export interface DeviceAssignedByAdminResponse {
  deviceId: string;
  deviceName: string;
  serialNumber: string;
  model: string;
  totalQuantity: number;
  totalAssigned: number;
  companyId?: string;
  customerInfo: CustomerInfoResponse;
  installationDates?: InstallationInfo[];
}

export interface InstallationInfo {
  startDate: Date | null;
  gateId: string;
  gateName: string;
}

export interface UnassignDeviceFromCustomerResponse {
  deviceId: string;
  deviceName: string;
  serialNumber: string;
  userID: string;
  customerName: string;
  unassignedQuantity: number;
  remainingAssignedQuantity: number;
}

export interface UnassignDeviceFromGateResponse {
  deviceId: string;
  deviceName: string;
  serialNumber: string;
  gateId: string;
  gateName: string;
  unassignedQuantity: number;
  remainingAssignedQuantity: number;
}

export enum DeviceStatus {
  AVAILABLE = 'AVAILABLE',
  INSTALLED = 'INSTALLED',
  MAINTENANCE = 'MAINTENANCE',
}
