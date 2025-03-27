import { CustomerDeviceAssignmentResponse } from './device-assigment.model';
import { DeviceStatus } from 'src/app/core/models/device.model';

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

export interface UnassignDeviceFromGateResponse {
  deviceId: string;
  deviceName: string;
  serialNumber: string;
  gateId: string;
  gateName: string;
  unassignedQuantity: number;
  remainingAssignedQuantity: number;
}

