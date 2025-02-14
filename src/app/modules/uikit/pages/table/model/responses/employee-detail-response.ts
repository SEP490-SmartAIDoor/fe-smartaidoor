import { EmployeeAccessLogResponse } from './employee-access-log-response';
import { EmployeeFaceResponse } from './employee-face-response';
import { EmployeeScheduleResponse } from './employee-schedule-response';

export interface EmployeeDetailResponse {
    id: string;
    companyId: string;
    employeeName: string;
    employeeEmail: string;
    phoneNumber: string;
    status: string;
    position: string;
    employeeFaces: EmployeeFaceResponse[];
    employeeSchedules: EmployeeScheduleResponse[];
    accessLogs: EmployeeAccessLogResponse[];
  }