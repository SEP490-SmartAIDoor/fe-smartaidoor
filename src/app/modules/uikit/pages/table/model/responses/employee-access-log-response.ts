export interface EmployeeAccessLogResponse {
    gateID: string;
    employeeFaceID: string;
    employeeID?: string;
    timeSlotID?: string;
    gateName?: string;
    accessGranted: boolean;
    accessType: string;
    timestamp: Date;
  }