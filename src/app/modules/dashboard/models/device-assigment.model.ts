export interface DeviceAssignment {
  gateId: string;
  gateName: string;
  roomNumber: string;
  floor: string;
  companyName: string;
  organizationName: string;
  assignedQuantity: number;
  startDate: Date;
  endDate: Date;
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