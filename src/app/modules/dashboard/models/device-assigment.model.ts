export interface DeviceAssignment {
  gateId: string;
  gateName: string;
  roomNumber: string;
  floor: string;
  companyName: string;
  organizationName: string;
  startDate: Date;
  locationId?: string;
  city?: string;
  district?: string;
  endDate: Date;
  deviceId?: string;
  deviceName?: string;
  model?: string;
  location?: string;
  address?: string;
  roomName?: string;
}

export interface CustomerDeviceAssignmentResponse {
  gateId: string;
  gateName: string;
  roomNumber: string;
  floor: string;
  location: string;
  startDate: Date | null;
  endDate: Date | null;
}